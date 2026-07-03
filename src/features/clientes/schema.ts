import { z } from "zod";
import { idSchema, peruPhoneSchema } from "@/lib/validation";

/**
 * Tabla Customer. DTO de la vista de lista + esquemas de las operaciones que SÍ
 * se usan en la pantalla de Clientes (granulares).
 */

// DTO (read) — lo que muestra la lista de clientes.
export type ClienteDTO = {
  id: string;
  name: string | null;
  phone: string | null; // opcional: clientes importados del cuaderno pueden no tener número aún
  lastPurchaseAt: Date | null;
};

// Nombre opcional: vacío -> null.
const nameSchema = z
  .string()
  .trim()
  .max(60, "Máximo 60 caracteres.")
  .nullable();

// Crear (usado en createCustomer)
export const createCustomerInput = z.object({
  phone: peruPhoneSchema,
  name: nameSchema,
});
export type CreateCustomerInput = z.infer<typeof createCustomerInput>;

// Editar solo el nombre (update granular; el teléfono es el identificador).
export const updateCustomerInput = z.object({
  id: idSchema,
  name: nameSchema,
});
export type UpdateCustomerInput = z.infer<typeof updateCustomerInput>;

// Eliminar (usado en deleteCustomer)
export const deleteCustomerInput = z.object({ id: idSchema });
export type DeleteCustomerInput = z.infer<typeof deleteCustomerInput>;
