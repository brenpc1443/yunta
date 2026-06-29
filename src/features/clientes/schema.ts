import { z } from "zod";
import { idSchema, peruPhoneSchema } from "@/lib/validation";

/**
 * Tabla Customer. DTO + esquemas por operación (create/read/update/delete).
 */

// --- DTO (read) ---
export type CustomerDTO = {
  id: string;
  phone: string;
  name: string | null;
  latitude: number | null;
  longitude: number | null;
  mapsUrl: string | null;
  avgCycleDays: number | null;
  lastPurchaseAt: Date | null;
  nextReminderAt: Date | null;
  createdAt: Date;
};

// --- Create ---
export const createCustomerInput = z.object({
  phone: peruPhoneSchema,
  name: z.string().trim().max(60).optional(),
});
export type CreateCustomerInput = z.infer<typeof createCustomerInput>;

// --- Update ---
export const updateCustomerInput = z.object({
  id: idSchema,
  name: z.string().trim().max(60).optional(),
  phone: peruPhoneSchema.optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  mapsUrl: z.string().url().optional(),
});
export type UpdateCustomerInput = z.infer<typeof updateCustomerInput>;

// --- Delete ---
export const deleteCustomerInput = z.object({ id: idSchema });
export type DeleteCustomerInput = z.infer<typeof deleteCustomerInput>;
