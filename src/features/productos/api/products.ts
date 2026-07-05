import type { ProductDTO } from "@/features/productos/schema";
import { getTenantContext } from "@/features/negocio/api/business";

/** Lista los productos del negocio de la sesión (DTO). businessId se inyecta solo. */
export async function getProducts(): Promise<ProductDTO[]> {
  const ctx = await getTenantContext();
  if (!ctx) return [];
  return ctx.db.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      defaultCycleDays: true,
      imageUrl: true,
      createdAt: true,
    },
  });
}
