import { z } from "zod";

/**
 * Primitivos de validación COMPARTIDOS entre features.
 * Los esquemas específicos de cada tabla viven en features/<f>/schema.ts.
 */

// Celular peruano: exactamente 9 dígitos y empieza con 9 (9XXXXXXXX).
export const peruPhoneSchema = z
  .string()
  .trim()
  .regex(/^9\d{8}$/, "El número debe tener 9 dígitos y empezar con 9.");

// Identificador (cuid) usado en read/update/delete.
export const idSchema = z.string().min(1);
