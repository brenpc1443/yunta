import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Tabla Product. DTO (tipo) + esquemas de las operaciones que SÍ se usan.
 * Las mutaciones nuevas se agregan granulares, cuando se construya cada una.
 */

// DTO (read)
export type ProductDTO = {
  id: string;
  name: string;
  price: number | null;
  createdAt: Date;
};

// Crear (usado en createProduct)
export const createProductInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del producto.").max(60),
  price: z.number().nonnegative("El precio no puede ser negativo.").nullable(),
});
export type CreateProductInput = z.infer<typeof createProductInput>;

// Eliminar (usado en deleteProduct)
export const deleteProductInput = z.object({ id: idSchema });
export type DeleteProductInput = z.infer<typeof deleteProductInput>;
