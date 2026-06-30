import { z } from "zod";

/**
 * Validación de credenciales (correo + contraseña). Compartida cliente+servidor
 * y también la usa `authorize` en src/auth.ts. La contraseña es su propia
 * operación; nunca se devuelve en un DTO (ver yunta-seguridad-datos).
 */

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido."),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
});
export type LoginInput = z.infer<typeof loginSchema>;

// Registro: además del login, pide el nombre del negocio (el User exige un Business).
export const registerSchema = loginSchema.extend({
  businessName: z
    .string()
    .trim()
    .min(1, "Escribe el nombre del negocio.")
    .max(60),
});
export type RegisterInput = z.infer<typeof registerSchema>;
