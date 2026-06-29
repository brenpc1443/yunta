import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Tabla Reminder. DTO + esquemas por operación (create/read/update/delete).
 * status y whatsappCategory se guardan como texto (SQLite no tiene enums);
 * aquí se validan con z.enum.
 */

export const reminderStatus = z.enum([
  "SCHEDULED",
  "SENT",
  "FAILED",
  "RESPONDED",
  "SKIPPED",
]);
export const whatsappCategory = z.enum([
  "SERVICE",
  "UTILITY",
  "MARKETING",
  "AUTHENTICATION",
]);
export type ReminderStatus = z.infer<typeof reminderStatus>;
export type WhatsappCategory = z.infer<typeof whatsappCategory>;

// --- DTO (read) ---
export type ReminderDTO = {
  id: string;
  scheduledFor: Date;
  sentAt: Date | null;
  status: ReminderStatus;
  whatsappCategory: WhatsappCategory;
  messageText: string | null;
  customerId: string;
  createdAt: Date;
};

// --- Create ---
export const createReminderInput = z.object({
  customerId: idSchema,
  scheduledFor: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  messageText: z.string().trim().max(500).optional(),
  whatsappCategory: whatsappCategory.default("MARKETING"),
});
export type CreateReminderInput = z.infer<typeof createReminderInput>;

// --- Update ---
export const updateReminderInput = z.object({
  id: idSchema,
  status: reminderStatus.optional(),
  sentAt: z.string().optional(),
  messageText: z.string().trim().max(500).optional(),
});
export type UpdateReminderInput = z.infer<typeof updateReminderInput>;

// --- Delete ---
export const deleteReminderInput = z.object({ id: idSchema });
export type DeleteReminderInput = z.infer<typeof deleteReminderInput>;
