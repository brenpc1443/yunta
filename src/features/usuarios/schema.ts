import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Tabla User. DTO + esquemas por operación (create/read/update/delete).
 * El DTO NUNCA incluye passwordHash.
 */

// --- DTO (read) ---
export type UserDTO = {
  id: string;
  email: string;
  name: string | null;
  createdAt: Date;
};

// --- Create (se recibe la contraseña en texto; se hashea en el servidor) ---
export const createUserInput = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido."),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
  name: z.string().trim().max(60).optional(),
});
export type CreateUserInput = z.infer<typeof createUserInput>;

// --- Update ---
export const updateUserInput = z.object({
  id: idSchema,
  name: z.string().trim().max(60).optional(),
  password: z.string().min(8).optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserInput>;

// --- Delete ---
export const deleteUserInput = z.object({ id: idSchema });
export type DeleteUserInput = z.infer<typeof deleteUserInput>;
