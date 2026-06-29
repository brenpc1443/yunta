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
  defaultCycleDays: number | null; // cadencia base (días) para los avisos
  createdAt: Date;
};

// Precio: no negativo, o null si no se define.
const priceSchema = z
  .number()
  .nonnegative("El precio no puede ser negativo.")
  .nullable();

// Cadencia: 1 a 365 días, o null si el negocio no la define.
const cycleDaysSchema = z
  .number()
  .int("Usa días enteros.")
  .min(1, "Mínimo 1 día.")
  .max(365, "Máximo 365 días.")
  .nullable();

// Crear (usado en createProduct)
export const createProductInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del producto.").max(60),
  price: priceSchema,
  defaultCycleDays: cycleDaysSchema,
});
export type CreateProductInput = z.infer<typeof createProductInput>;

// Editar precio y cadencia (update granular de los atributos editables).
export const updateProductInput = z.object({
  id: idSchema,
  price: priceSchema,
  defaultCycleDays: cycleDaysSchema,
});
export type UpdateProductInput = z.infer<typeof updateProductInput>;

// Eliminar (usado en deleteProduct)
export const deleteProductInput = z.object({ id: idSchema });
export type DeleteProductInput = z.infer<typeof deleteProductInput>;
