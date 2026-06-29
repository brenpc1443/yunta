import { z } from "zod";

// Celular peruano: exactamente 9 dígitos y empieza con 9 (9XXXXXXXX).
export const peruPhoneSchema = z
  .string()
  .trim()
  .regex(/^9\d{8}$/, "El número debe tener 9 dígitos y empezar con 9.");

export const businessNameSchema = z
  .string()
  .trim()
  .min(1, "Escribe el nombre del negocio.")
  .max(60);

export const productNameSchema = z
  .string()
  .trim()
  .min(1, "Escribe el nombre del producto.")
  .max(60);

// Esquema de la venta (compartido entre el formulario y la acción de servidor).
export const registrarVentaSchema = z
  .object({
    customerId: z.string().optional(),
    newCustomer: z
      .object({
        phone: peruPhoneSchema,
        name: z.string().trim().max(60).optional(),
      })
      .optional(),
    productId: z.string().optional(),
    newProductName: z.string().trim().max(60).optional(),
    saleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
    amount: z.number().nonnegative("El monto no puede ser negativo.").optional(),
  })
  .refine((d) => Boolean(d.customerId || d.newCustomer), {
    message: "Falta el cliente.",
  });
