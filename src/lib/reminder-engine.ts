/**
 * Motor automático de avisos (el corazón de Yunta).
 *
 * Recorre TODOS los negocios (sin sesión, es un job de sistema) y, por cada
 * cliente cuya cadencia venció hoy, envía su aviso configurado por WhatsApp.
 *
 * - No lleva cron interno: lo dispara un scheduler externo llamando a
 *   `POST /api/cron/avisos` (o el botón "Correr motor ahora" en dev).
 * - Idempotente: `sendAvisoParaCliente` no reenvía dos veces el mismo día y, al
 *   enviar con éxito, saca al cliente de la cola (un solo empujón por ciclo;
 *   vuelve a entrar cuando compra de nuevo).
 * - `dryRun`: reporta a quién se enviaría **sin** llamar a WhatsApp ni escribir
 *   en la BD — sirve para ver el motor funcionando antes de conectar Meta.
 */

import { prisma } from "@/lib/prisma";
import { tenantDb } from "@/lib/tenant-db";
import { addDays, startOfDay } from "@/lib/cadence";
import { sendAvisoParaCliente } from "@/features/aviso-config/api/send";

export type CronSummary = {
  dryRun: boolean;
  businesses: number; // negocios con al menos un cliente vencido
  due: number; // clientes vencidos encontrados
  sent: number; // avisos enviados de verdad
  simulated: number; // avisos que se habrían enviado (dry-run)
  skipped: number; // no enviados este run (config incompleta, sin teléfono, fallo de envío)
  ranAt: string;
};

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
    ranAt: new Date().toISOString(),
  };

  // Cliente "vencido" = nextReminderAt anterior a mañana a medianoche
  // (vence hoy o ya venció). Los null quedan fuera (Prisma `lt` excluye nulls).
  const endOfToday = addDays(startOfDay(new Date()), 1);

  const businesses = await prisma.business.findMany({
    select: { id: true, name: true, ownerName: true, imageUrl: true },
  });

  for (const business of businesses) {
    const db = tenantDb(business.id);

    const dueCustomers = await db.customer.findMany({
      where: { nextReminderAt: { lt: endOfToday } },
      orderBy: { nextReminderAt: "asc" },
      select: { id: true },
    });
    if (dueCustomers.length === 0) continue;

    summary.businesses += 1;
    summary.due += dueCustomers.length;

    for (const c of dueCustomers) {
      const res = await sendAvisoParaCliente({ business, db }, c.id, { dryRun });
      if (!res.ok) {
        summary.skipped += 1;
        continue;
      }
      if (res.simulated) summary.simulated += 1;
      else summary.sent += 1;
    }
  }

  return summary;
}
