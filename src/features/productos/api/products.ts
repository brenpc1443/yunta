import { prisma } from "@/lib/prisma";
import type { ProductDTO } from "@/features/productos/schema";

/** Lista los productos de un negocio (DTO de lectura), los más recientes primero. */
export function getProducts(businessId: string): Promise<ProductDTO[]> {
  return prisma.product.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, price: true, createdAt: true },
  });
}
