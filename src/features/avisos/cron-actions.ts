"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { runReminderCron, type CronSummary } from "@/lib/reminder-engine";

export type CronActionResult =
  | { ok: true; summary: CronSummary }
  | { ok: false; error: string };

/**
 * Dispara el motor automático a mano (solo desarrollo/pruebas). En producción
 * lo mueve el scheduler externo vía `/api/cron/avisos`, no este botón.
 */
export async function runCronManual(dryRun: boolean): Promise<CronActionResult> {
  if (process.env.NODE_ENV === "production") {
    return { ok: false, error: "El disparo manual solo está disponible en desarrollo." };
  }
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const summary = await runReminderCron({ dryRun });
  revalidatePath("/avisos");
  return { ok: true, summary };
}
