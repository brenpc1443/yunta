import { z } from "zod";

/**
 * Contratos tipados por operación de Producto.
 * - Los *Input son Zod (validan en cliente y servidor); su tipo sale con z.infer.
 * - Los *DTO son lo que el backend devuelve al frontend.
 */

// --- Crear producto (lo que se envía) ---
export const createProductInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del producto.").max(60),
  price: z
    .number()
    .nonnegative("El precio no puede ser negativo.")
    .nullable(),
});
export type CreateProductInput = z.infer<typeof createProductInput>;

// --- Eliminar producto ---
export const deleteProductInput = z.object({
  id: z.string().min(1),
});
export type DeleteProductInput = z.infer<typeof deleteProductInput>;

// --- Producto que devuelve el backend (DTO de lectura) ---
export type ProductDTO = {
  id: string;
  name: string;
  price: number | null;
  createdAt: Date;
};
