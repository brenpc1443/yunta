import type {
  AvisoBucket,
  AvisoDTO,
  AvisosResult,
} from "@/features/avisos/schema";
import { getTenantContext } from "@/features/negocio/api/business";
import {
  addDays,
  computeRunoutAt,
  resolveCycleDays,
  startOfDay,
} from "@/lib/cadence";

// Cuántos días hacia adelante consideramos "próximos".
const PROXIMOS_WINDOW_DAYS = 7;

/**
 * Lista de avisos del negocio en sesión, clasificada en buckets. Se calcula en
 * vivo desde Customer (sin cron): los campos avgCycleDays/nextReminderAt ya se
 * mantienen en cada venta. businessId se inyecta solo (tenantDb).
 */
export async function getAvisos(): Promise<AvisosResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { porAvisar: [], proximos: [], sinCadencia: [] };

  const customers = await ctx.db.customer.findMany({
    orderBy: { nextReminderAt: "asc" },
    select: {
      id: true,
      phone: true,
      name: true,
      avgCycleDays: true,
      lastPurchaseAt: true,
      nextReminderAt: true,
      // Última venta -> de qué producto avisar y su cadencia base.
      sales: {
        orderBy: { saleDate: "desc" },
        take: 1,
        select: {
          product: { select: { name: true, defaultCycleDays: true } },
        },
      },
    },
  });

  const today = startOfDay(new Date());
  const proximosLimit = addDays(today, PROXIMOS_WINDOW_DAYS);

  const result: AvisosResult = {
    porAvisar: [],
    proximos: [],
    sinCadencia: [],
  };

  for (const c of customers) {
    const lastProduct = c.sales[0]?.product ?? null;
    const cycleDays = resolveCycleDays(
      c.avgCycleDays,
      lastProduct?.defaultCycleDays ?? null
    );
    const estimatedRunoutAt = c.lastPurchaseAt
      ? computeRunoutAt(c.lastPurchaseAt, cycleDays)
      : null;

    let bucket: AvisoBucket;
    if (!c.nextReminderAt) {
      bucket = "sin_cadencia";
    } else {
      const due = startOfDay(c.nextReminderAt);
      if (due <= today) bucket = "por_avisar";
      else if (due <= proximosLimit) bucket = "proximos";
      else continue; // todavía lejos: no se muestra
    }

    const dto: AvisoDTO = {
      customerId: c.id,
      name: c.name,
      phone: c.phone,
      productName: lastProduct?.name ?? null,
      lastPurchaseAt: c.lastPurchaseAt,
      cycleDays,
      estimatedRunoutAt,
      nextReminderAt: c.nextReminderAt,
      bucket,
    };

    if (bucket === "por_avisar") result.porAvisar.push(dto);
    else if (bucket === "proximos") result.proximos.push(dto);
    else result.sinCadencia.push(dto);
  }

  return result;
}

/** Conteo liviano de clientes "por avisar" (vencidos o que entran hoy). Para el tile del home. */
export async function getPorAvisarCount(): Promise<number> {
  const ctx = await getTenantContext();
  if (!ctx) return 0;

  // nextReminderAt antes de mañana a medianoche = vence hoy o ya venció.
  const endOfToday = addDays(startOfDay(new Date()), 1);
  return ctx.db.customer.count({
    where: { nextReminderAt: { lt: endOfToday } },
  });
}
