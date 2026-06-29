import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Tabla Product. Tipo (DTO) + esquemas por operación (create/read/update/delete).
 * Si la tabla cambia de columnas, se actualizan estos contratos.
 */

// --- DTO (read): lo que devuelve el backend ---
export type ProductDTO = {
  id: string;
  name: string;
  price: number | null;
  createdAt: Date;
};

// --- Create ---
export const createProductInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del producto.").max(60),
  price: z.number().nonnegative("El precio no puede ser negativo.").nullable(),
});
export type CreateProductInput = z.infer<typeof createProductInput>;

// --- Update ---
export const updateProductInput = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(60).optional(),
  price: z.number().nonnegative().nullable().optional(),
});
export type UpdateProductInput = z.infer<typeof updateProductInput>;

// --- Delete ---
export const deleteProductInput = z.object({ id: idSchema });
export type DeleteProductInput = z.infer<typeof deleteProductInput>;
