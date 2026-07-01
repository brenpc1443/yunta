import { z } from "zod";

/**
 * Tabla Business. DTO (tipo) + el create que se usa (onboarding).
 * Las actualizaciones se harán granulares (ej. setWhatsappNumber, setRewards),
 * no un update global — y solo cuando se construyan.
 */

// Tipo de aviso que envía el negocio (plantilla de WhatsApp).
export const avisoModeSchema = z.enum(["MARKETING", "UTILITY"]);
export type AvisoMode = z.infer<typeof avisoModeSchema>;

// DTO (read)
export type BusinessDTO = {
  id: string;
  name: string;
  ownerEmail: string;
  ownerName: string | null;
  imageUrl: string | null;
  whatsappNumber: string | null;
  reminderLeadDays: number;
  avisoMode: AvisoMode;
  rewardsEnabled: boolean;
  rewardThreshold: number;
};

// Crear (el ownerEmail sale de la sesión, no del input).
export const createBusinessInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio.").max(60),
});
export type CreateBusinessInput = z.infer<typeof createBusinessInput>;

// Update granular: solo el tipo de aviso.
export const setAvisoModeInput = z.object({ avisoMode: avisoModeSchema });
export type SetAvisoModeInput = z.infer<typeof setAvisoModeInput>;

// Update granular: datos del perfil (nombre del negocio + nombre del dueño).
export const updateProfileInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio.").max(60),
  ownerName: z.string().trim().max(60).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileInput>;

// Update granular: imagen del negocio (URL en el storage, o null para quitarla).
export const setBusinessImageInput = z.object({
  imageUrl: z.string().trim().min(1).nullable(),
});
export type SetBusinessImageInput = z.infer<typeof setBusinessImageInput>;
