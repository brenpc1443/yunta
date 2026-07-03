import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Campaña de cupón: promo opt-in que el negocio dirige a los clientes que elige.
 * Contratos de las operaciones que se usan (crear campaña, leer clientes/historial).
 */

// Cuántos clientes top se recomiendan (pre-seleccionados) por defecto.
export const RECOMMENDED_TOP = 5;

// Cliente candidato a recibir el cupón, con sus estadísticas de compra.
export type CouponClientDTO = {
  id: string;
  name: string | null;
  phone: string | null; // clientes sin número no son contactables (no reciben cupón)
  salesCount: number;
  totalAmount: number; // suma de montos (S/), para ordenar por "más compra"
};

// Campaña en el historial.
export type CampaignDTO = {
  id: string;
  couponDetail: string;
  couponCode: string;
  recipientCount: number;
  totalCost: number;
  status: string;
  scheduledFor: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
};

// Crear una campaña.
export const createCampaignInput = z.object({
  couponDetail: z.string().trim().min(1, "Escribe el beneficio.").max(60),
  couponCode: z.string().trim().min(1, "Escribe el código.").max(20),
  recipientIds: z.array(idSchema).min(1, "Elige al menos un cliente."),
  // Fechas como "YYYY-MM-DD" (opcionales).
  expiresAt: z.string().optional(),
  scheduledFor: z.string().optional(),
  // Tope de gasto en soles (opcional).
  budgetCap: z.number().positive().optional(),
});
export type CreateCampaignInput = z.infer<typeof createCampaignInput>;
