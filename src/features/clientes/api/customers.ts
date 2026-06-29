import type { ClienteDTO } from "@/features/clientes/schema";
import { getTenantContext } from "@/features/negocio/api/business";

/** Clientes para el selector de "registrar venta" (mínimo). businessId se inyecta solo. */
export async function getCustomers() {
  const ctx = await getTenantContext();
  if (!ctx) return [];
  return ctx.db.customer.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, phone: true, name: true },
  });
}

/** Clientes para la pantalla de Clientes (con su última compra). */
export async function getClientes(): Promise<ClienteDTO[]> {
  const ctx = await getTenantContext();
  if (!ctx) return [];
  return ctx.db.customer.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, phone: true, lastPurchaseAt: true },
  });
}
