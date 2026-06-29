import { z } from "zod";

/**
 * Tabla Business. DTO (tipo) + el create que se usa (onboarding).
 * Las actualizaciones se harán granulares (ej. setWhatsappNumber, setRewards),
 * no un update global — y solo cuando se construyan.
 */

// DTO (read)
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

// Crear (el ownerEmail sale de la sesión, no del input).
export const createBusinessInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio.").max(60),
});
export type CreateBusinessInput = z.infer<typeof createBusinessInput>;
