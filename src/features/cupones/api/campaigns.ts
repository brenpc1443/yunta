import { getTenantContext } from "@/features/negocio/api/business";
import type { CouponClientDTO, CampaignDTO } from "@/features/cupones/schema";

/**
 * Clientes candidatos al cupón, ordenados por cuánto compran (los que más
 * compran primero → se recomiendan). businessId se inyecta solo (tenantDb).
 */
export async function getCouponClients(): Promise<CouponClientDTO[]> {
  const ctx = await getTenantContext();
  if (!ctx) return [];

  const customers = await ctx.db.customer.findMany({
    select: {
      id: true,
      name: true,
      phone: true,
      sales: { select: { amount: true } },
    },
  });

  return customers
    .map((c) => {
      const salesCount = c.sales.length;
      const totalAmount = c.sales.reduce((sum, s) => sum + (s.amount ?? 0), 0);
      return { id: c.id, name: c.name, phone: c.phone, salesCount, totalAmount };
    })
    .sort(
      (a, b) => b.totalAmount - a.totalAmount || b.salesCount - a.salesCount
    );
}

/** Historial de campañas de cupón del negocio (más recientes primero). */
export async function getCampaignHistory(): Promise<CampaignDTO[]> {
  const ctx = await getTenantContext();
  if (!ctx) return [];

  const rows = await ctx.db.couponCampaign.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      couponDetail: true,
      couponCode: true,
      recipientCount: true,
      totalCost: true,
      status: true,
      scheduledFor: true,
      expiresAt: true,
      createdAt: true,
    },
  });
  return rows;
}
