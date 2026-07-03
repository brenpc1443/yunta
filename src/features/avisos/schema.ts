/**
 * Los "avisos" se calculan en vivo desde Customer + su última venta (DTO de
 * lectura). Al enviar, sí se materializa un Reminder (idempotente por día).
 */

import { z } from "zod";
import { idSchema } from "@/lib/validation";

export type AvisoBucket = "por_avisar" | "proximos" | "sin_cadencia";

// DTO (read) — un cliente con su estado de aviso.
export type AvisoDTO = {
  customerId: string;
  name: string | null;
  phone: string | null; // opcional: cliente "dormido" sin número (por activar)
  productName: string | null;
  lastPurchaseAt: Date | null;
  cycleDays: number | null;
  estimatedRunoutAt: Date | null;
  nextReminderAt: Date | null;
  bucket: AvisoBucket;
};

export type AvisosResult = {
  porAvisar: AvisoDTO[];
  proximos: AvisoDTO[];
  sinCadencia: AvisoDTO[];
};

// Enviar un aviso (la única operación de escritura de esta feature).
export const enviarAvisoInput = z.object({ customerId: idSchema });
export type EnviarAvisoInput = z.infer<typeof enviarAvisoInput>;

// Resultado del envío: `already` = ya se le envió hoy (toast informativo, no error).
export type EnviarAvisoResult =
  | { ok: true; already?: boolean }
  | { ok: false; error: string };
