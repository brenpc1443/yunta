import { prisma } from "@/lib/prisma";

/** Lista los clientes de un negocio (para el buscador de registrar venta). */
export function getCustomers(businessId: string) {
  return prisma.customer.findMany({
    where: { businessId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, phone: true, name: true },
  });
}
