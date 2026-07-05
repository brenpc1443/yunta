/**
 * Segmentación de clientes (lógica pura, sin Prisma) para el motor de mensajes.
 *
 * El segmento NO se guarda: se deriva del historial (nº de compras + recencia
 * contra la propia cadencia del cliente). Ver [[yunta-motor-mensajes]].
 *
 *  - NUEVO     → pocas compras; el objetivo es convertirlo (onboarding/cupón).
 *  - FIEL      → compra a su ritmo; casi mudo (reconocimiento > descuento).
 *  - EN_RIESGO → tiene ritmo conocido y se pasó de él sin volver → win-back.
 */
import { diffInDays } from "./cadence";

export type Segmento = "NUEVO" | "FIEL" | "EN_RIESGO";

/** ≤ este nº de compras distintas = todavía "nuevo" (lo estamos convirtiendo). */
export const NUEVO_MAX_COMPRAS = 2;
/** Se pasó este factor de su cadencia sin volver → en riesgo (intervenir temprano). */
export const RIESGO_FACTOR = 1.3;

export interface DatosSegmento {
  numCompras: number;
  avgCycleDays: number | null;
  lastPurchaseAt: Date | null;
  hoy: Date;
  /** Factor de "en riesgo" por categoría (Fase C); default = RIESGO_FACTOR global. */
  riesgoFactor?: number;
}

export function clasificarSegmento({
  numCompras,
  avgCycleDays,
  lastPurchaseAt,
  hoy,
  riesgoFactor = RIESGO_FACTOR,
}: DatosSegmento): Segmento {
  // En riesgo: tiene un ritmo conocido (2+ compras) y se pasó de él sin volver.
  // En gas la ventana es corta (ya le compra a otro), por eso el factor es bajo.
  if (avgCycleDays != null && lastPurchaseAt != null) {
    const dias = diffInDays(lastPurchaseAt, hoy);
    if (dias > avgCycleDays * riesgoFactor) return "EN_RIESGO";
  }
  if (numCompras <= NUEVO_MAX_COMPRAS) return "NUEVO";
  return "FIEL";
}
