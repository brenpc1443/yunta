import { z } from "zod";
import { idSchema, peruPhoneSchema } from "@/lib/validation";

/**
 * Tabla Sale. DTO (tipo) + el create que se usa (registrar venta).
 * Update/delete se agregarán granulares cuando existan esas operaciones.
 */

// DTO (read)
export type SaleDTO = {
  id: string;
  saleDate: Date;
  amount: number | null;
  customerId: string;
  productId: string | null;
  createdAt: Date;
};

// Crear (registrar venta): cliente existente o nuevo, producto existente o nuevo.
export const createSaleInput = z
  .object({
    customerId: idSchema.optional(),
    newCustomer: z
      .object({
        phone: peruPhoneSchema,
        name: z.string().trim().max(60).optional(),
      })
      .optional(),
    productId: idSchema.optional(),
    newProductName: z.string().trim().max(60).optional(),
    saleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
    amount: z.number().nonnegative("El monto no puede ser negativo.").optional(),
  })
  .refine((d) => Boolean(d.customerId || d.newCustomer), {
    message: "Falta el cliente.",
  });
export type CreateSaleInput = z.infer<typeof createSaleInput>;
