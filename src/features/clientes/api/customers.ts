import { getTenantContext } from "@/features/negocio/api/business";

/** Lista los clientes del negocio de la sesión. businessId se inyecta solo. */
export async function getCustomers() {
  const ctx = await getTenantContext();
  if (!ctx) return [];
  return ctx.db.customer.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, phone: true, name: true },
  });
}
