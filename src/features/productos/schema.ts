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
  category: string | null; // tipo/categoría (ej. "gas") — agrupa el prior del motor
  price: number | null;
  defaultCycleDays: number | null; // cadencia base (días) para los avisos
  imageUrl: string | null; // imagen opcional del producto (para el aviso)
  createdAt: Date;
};

// Categoría/tipo del producto: texto opcional (se normaliza en el server), o null.
const categorySchema = z.string().trim().max(30).nullable();

// URL de la imagen en el storage (o null para "sin imagen").
const imageUrlSchema = z.string().trim().min(1).nullable();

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
  category: categorySchema.optional(),
  price: priceSchema,
  defaultCycleDays: cycleDaysSchema,
  imageUrl: imageUrlSchema.optional(),
});
export type CreateProductInput = z.infer<typeof createProductInput>;

// Editar categoría, precio, cadencia e imagen (update de los atributos editables).
export const updateProductInput = z.object({
  id: idSchema,
  category: categorySchema.optional(),
  price: priceSchema,
  defaultCycleDays: cycleDaysSchema,
  imageUrl: imageUrlSchema.optional(),
});
export type UpdateProductInput = z.infer<typeof updateProductInput>;

// Eliminar (usado en deleteProduct)
export const deleteProductInput = z.object({ id: idSchema });
export type DeleteProductInput = z.infer<typeof deleteProductInput>;
