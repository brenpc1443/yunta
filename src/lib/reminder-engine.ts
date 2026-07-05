/**
 * Motor automático de mensajes (el corazón de Yunta).
 *
 * Recorre TODOS los negocios (sin sesión, es un job de sistema) y, por cada
 * cadencia (cliente × producto) vencida, decide QUÉ intención enviar según el
 * segmento del cliente y el ritmo del producto (ver [[yunta-motor-mensajes]]):
 *
 *  - FIEL + REORDER (gas) vencido → RECORDATORIO (se envía).
 *  - FIEL + FRECUENTE (agua)      → CROSS_SELL, pero solo por ventana gratis de
 *                                    24h (webhook, Fase 4) → por ahora se salta.
 *  - EN_RIESGO                    → RECUPERACION (win-back): NO se envía solo,
 *                                    espera aprobación del dueño (Fase 3).
 *  - NUEVO                        → ONBOARDING (se envía).
 *
 * - No lleva cron interno: lo dispara un scheduler externo (`POST /api/cron/avisos`
 *   o el botón de dev).
 * - Idempotente: `sendAvisoParaCliente` no reenvía dos veces el mismo día; al
 *   enviar con éxito se limpia la cadencia del producto (un empujón por ciclo).
 * - `dryRun`: reporta a quién se enviaría **sin** llamar a WhatsApp ni escribir.
 */

import { prisma } from "@/lib/prisma";
import { tenantDb, type TenantDb } from "@/lib/tenant-db";
import { addDays, diffInDays, resolveCycleDays, startOfDay } from "@/lib/cadence";
import { clasificarSegmento } from "@/lib/segments";
import { clasificarRitmo } from "@/lib/product-rhythm";
import { elegirIntencion } from "@/lib/message-policy";
import { nivelValor, type NivelValor } from "@/lib/monetary";
import { getCategoryPolicy } from "@/lib/category-policy";
import { sendAvisoParaCliente } from "@/features/aviso-config/api/send";

export type CronSummary = {
  dryRun: boolean;
  businesses: number; // negocios con al menos una cadencia vencida
  due: number; // cadencias (cliente × producto) vencidas encontradas
  sent: number; // mensajes enviados de verdad
  simulated: number; // mensajes que se habrían enviado (dry-run)
  skipped: number; // saltados (agua sin ventana, tope, sin teléfono, config, fallo)
  pendingApproval: number; // win-back en riesgo: esperan aprobación del dueño (Fase 3)
  ranAt: string;
};

// Backstop anti-ráfaga: no repetir marketing al mismo cliente en menos de estos
// días. La política ECONÓMICA de frecuencia (presupuesto por mensaje) se afina en
// la Fase 4, ya con el cobro por mensaje y el ruteo de categoría.
const MIN_DIAS_ENTRE_MARKETING = 14;

export async function runReminderCron(
  opts: { dryRun?: boolean } = {}
): Promise<CronSummary> {
  const dryRun = opts.dryRun ?? false;
  const summary: CronSummary = {
    dryRun,
    businesses: 0,
    due: 0,
    sent: 0,
    simulated: 0,
    skipped: 0,
    pendingApproval: 0,
    ranAt: new Date().toISOString(),
  };

  const hoy = startOfDay(new Date());
  // "Vencida" = nextReminderAt anterior a mañana a medianoche (vence hoy o ya
  // venció). Los null quedan fuera (Prisma `lt` excluye nulls).
  const endOfToday = addDays(hoy, 1);

  const businesses = await prisma.business.findMany({
    select: { id: true, name: true, ownerName: true, imageUrl: true },
  });

  for (const business of businesses) {
    const db = tenantDb(business.id);

    const dueCadences = await db.productCadence.findMany({
      where: { nextReminderAt: { lt: endOfToday } },
      orderBy: { nextReminderAt: "asc" },
      select: {
        id: true,
        avgCycleDays: true,
        lastPurchaseAt: true,
        customerId: true,
        productId: true,
        product: { select: { defaultCycleDays: true, category: true } },
        customer: { select: { name: true } },
      },
    });
    if (dueCadences.length === 0) continue;

    summary.businesses += 1;
    summary.due += dueCadences.length;

    // M de RFM: valor monetario por cliente (suma de sus compras) en el negocio.
    // Se usa para PRIORIZAR el envío (si hay tope, primero los que más compran) y
    // para rankear los win-back. No cambia el segmento conductual.
    const totales = await db.sale.groupBy({
      by: ["customerId"],
      _sum: { amount: true },
    });
    const totalPorCliente = new Map<string, number>(
      totales.map((t) => [t.customerId, t._sum.amount ?? 0])
    );
    const cohorte = totales.map((t) => t._sum.amount ?? 0);
    const valorDe = (customerId: string) => totalPorCliente.get(customerId) ?? 0;

    // Prioridad por valor (desc). `sort` es estable → dentro del mismo valor
    // conserva el orden por `nextReminderAt` asc (los más vencidos primero).
    const priorizadas = [...dueCadences].sort(
      (a, b) => valorDe(b.customerId) - valorDe(a.customerId)
    );

    for (const pc of priorizadas) {
      // Segmento POR PRODUCTO: se cuentan las compras de ESTE producto, no el
      // total del cliente. Un cliente que compra mucho gas pero probó el agua
      // una vez es NUEVO para el agua, no FIEL. La cadencia también es por
      // producto, así que el segmento debe usar la misma granularidad.
      const numCompras = await db.sale.count({
        where: { customerId: pc.customerId, productId: pc.productId },
      });
      const cadencia = resolveCycleDays(
        pc.avgCycleDays,
        pc.product?.defaultCycleDays ?? null
      );
      // Fase C: umbrales por categoría (gas ≠ agua). Si la categoría no define
      // ritmo, se deriva de la cadencia (comportamiento actual).
      const policy = getCategoryPolicy(pc.product?.category);
      const segmento = clasificarSegmento({
        numCompras,
        avgCycleDays: pc.avgCycleDays,
        lastPurchaseAt: pc.lastPurchaseAt,
        hoy,
        riesgoFactor: policy.riesgoFactor,
      });
      const ritmo = policy.ritmo ?? clasificarRitmo(cadencia);
      const decision = elegirIntencion({ segmento, ritmo, vencido: true });

      // Win-back: no se envía solo; se crea una alerta para el dueño (campana) y
      // él decide ofrecer el descuento. Un solo aviso por lapso: se limpia la
      // cadencia (se re-agenda si el cliente vuelve a comprar y a fugarse).
      if (decision.requiereAprobacionDueno) {
        summary.pendingApproval += 1;
        if (!dryRun) {
          await crearNotificacionWinback(db, {
            businessId: business.id,
            customerId: pc.customerId,
            name: pc.customer.name,
            cadencia,
            lastPurchaseAt: pc.lastPurchaseAt,
            hoy,
            nivel: nivelValor(valorDe(pc.customerId), cohorte),
          });
          await clearCadence(db, pc.id);
        }
        continue;
      }

      // Cross-sell (agua): solo por ventana gratis de 24h, que aún no existe
      // (webhook, Fase 4). Se salta y se limpia (se re-agenda en la próxima compra).
      if (decision.soloSiVentanaGratis || !decision.enviar) {
        summary.skipped += 1;
        if (!dryRun) await clearCadence(db, pc.id);
        continue;
      }

      // Backstop anti-ráfaga (marketing): no repetir en menos de N días.
      if (!dryRun && (await recienMarketing(db, pc.customerId, hoy))) {
        summary.skipped += 1;
        await clearCadence(db, pc.id);
        continue;
      }

      const res = await sendAvisoParaCliente({ business, db }, pc.customerId, {
        dryRun,
        intent: decision.intencion,
      });
      if (!res.ok) {
        summary.skipped += 1;
        continue;
      }
      if (res.simulated) summary.simulated += 1;
      else summary.sent += 1;
      if (!dryRun) await clearCadence(db, pc.id);
    }
  }

  return summary;
}

/** Saca esta cadencia de producto de la cola (un empujón por ciclo). Se re-agenda al comprar. */
async function clearCadence(db: TenantDb, cadenceId: string): Promise<void> {
  await db.productCadence.update({
    where: { id: cadenceId },
    data: { nextReminderAt: null },
  });
}

/**
 * Crea una alerta win-back para el dueño (idempotente: no duplica si ya hay una
 * PENDING para ese cliente). El texto NO delata el rastreo hacia el cliente: es
 * para el dueño, en su panel.
 */
async function crearNotificacionWinback(
  db: TenantDb,
  info: {
    businessId: string;
    customerId: string;
    name: string | null;
    cadencia: number | null;
    lastPurchaseAt: Date | null;
    hoy: Date;
    nivel: NivelValor;
  }
): Promise<void> {
  const yaExiste = await db.notification.findFirst({
    where: { customerId: info.customerId, type: "WIN_BACK", status: "PENDING" },
    select: { id: true },
  });
  if (yaExiste) return;

  const nombre = info.name?.trim() || "Un cliente";
  const dias = info.lastPurchaseAt ? diffInDays(info.lastPurchaseAt, info.hoy) : null;
  const ritmoTxt = info.cadencia ? `cada ~${info.cadencia} días` : "seguido";
  const diasTxt = dias != null ? ` y lleva ${dias} días sin pedir` : "";
  // M de RFM: si es de los que más gastan, se lo decimos al dueño para que
  // priorice rescatarlo (el título lo marca; el cuerpo lo explica).
  const esTop = info.nivel === "ALTO";
  const valorTxt = esTop ? " Es de tus clientes que más te compran." : "";
  const tituloValor = esTop ? " (cliente top)" : "";

  await db.notification.create({
    data: {
      type: "WIN_BACK",
      status: "PENDING",
      title: `${nombre}${tituloValor} dejó de comprar como suele`,
      body: `${nombre} suele comprar ${ritmoTxt}${diasTxt}.${valorTxt} ¿Le ofreces un descuento para traerlo de vuelta?`,
      businessId: info.businessId,
      customerId: info.customerId,
    },
  });
}

/** ¿Se le envió un marketing hace poco? (backstop anti-ráfaga). */
async function recienMarketing(
  db: TenantDb,
  customerId: string,
  hoy: Date
): Promise<boolean> {
  const desde = new Date(hoy);
  desde.setDate(desde.getDate() - MIN_DIAS_ENTRE_MARKETING);
  const reciente = await db.reminder.findFirst({
    where: {
      customerId,
      whatsappCategory: "MARKETING",
      status: "SENT",
      sentAt: { gte: desde },
    },
    select: { id: true },
  });
  return reciente != null;
}
