import { diffInDays, startOfDay } from "@/lib/cadence";

/** Texto relativo en español: "hoy", "hace 1 día", "hace N días". null si no hay fecha. */
export function tiempoDesde(date: Date | null): string | null {
  if (!date) return null;
  const dias = diffInDays(date, startOfDay(new Date()));
  if (dias <= 0) return "hoy";
  if (dias === 1) return "hace 1 día";
  return `hace ${dias} días`;
}
