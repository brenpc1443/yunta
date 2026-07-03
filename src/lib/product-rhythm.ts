/**
 * Clase de ritmo de un producto (lógica pura) para el motor de mensajes.
 *
 *  - REORDER   → recompra lenta/variable (gas): el recordatorio "antes de que
 *                toque" tiene alto valor (captura la recompra).
 *  - FRECUENTE → se compra muy seguido (agua): el recordatorio es RUIDO; lo que
 *                aporta es cross-sell ("mira más productos/precios").
 *
 * Se deriva de la cadencia (aprendida o el default del producto). Ver
 * [[yunta-motor-mensajes]].
 */
export type RitmoProducto = "REORDER" | "FRECUENTE";

/** Cadencia ≤ este umbral (días) = compra frecuente; el recordatorio sería ruido. */
export const FRECUENTE_MAX_DIAS = 10;

export function clasificarRitmo(cycleDays: number | null): RitmoProducto {
  if (cycleDays != null && cycleDays <= FRECUENTE_MAX_DIAS) return "FRECUENTE";
  return "REORDER";
}
