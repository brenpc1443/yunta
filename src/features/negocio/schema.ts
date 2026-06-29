import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Tabla Business. DTO + esquemas por operación (create/read/update/delete).
 */

// --- DTO (read) ---
export type BusinessDTO = {
  id: string;
  name: string;
  ownerEmail: string;
  ownerName: string | null;
  whatsappNumber: string | null;
  reminderLeadDays: number;
  rewardsEnabled: boolean;
  rewardThreshold: number;
};

// --- Create (el ownerEmail sale de la sesión, no del input) ---
export const createBusinessInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio.").max(60),
});
export type CreateBusinessInput = z.infer<typeof createBusinessInput>;

// --- Update ---
export const updateBusinessInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  whatsappNumber: z.string().trim().optional(),
  reminderLeadDays: z.number().int().min(1).max(30).optional(),
  rewardsEnabled: z.boolean().optional(),
  rewardThreshold: z.number().int().min(1).optional(),
});
export type UpdateBusinessInput = z.infer<typeof updateBusinessInput>;

// --- Delete ---
export const deleteBusinessInput = z.object({ id: idSchema });
export type DeleteBusinessInput = z.infer<typeof deleteBusinessInput>;
