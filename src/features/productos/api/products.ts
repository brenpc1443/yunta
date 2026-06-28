import { prisma } from "@/lib/prisma";

/** Lista los productos de un negocio, los más recientes primero. */
export function getProducts(businessId: string) {
  return prisma.product.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
  });
}
