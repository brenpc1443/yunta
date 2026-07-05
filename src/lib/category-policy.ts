/**
 * Política por CATEGORÍA de producto: los umbrales del motor dependen del rubro
 * (gas ≠ agua). Es conocimiento del rubro que Yunta encapsula — el dueño NO lo
 * configura. Valores iniciales respaldados con evidencia (consumo de GLP
 * doméstico, cadencia frecuente del agua), **provisionales hasta recalibrar con
 * datos del piloto (Cecigas)**. Ver [[yunta-motor-mejora-investigacion]].
 */

import type { RitmoProducto } from "./product-rhythm";
import { RIESGO_FACTOR } from "./segments";

export type CategoryPolicy = {
  /** Ritmo explícito; null = derivar de la cadencia (clasificarRitmo). */
  ritmo: RitmoProducto | null;
  /** Días de anticipación del aviso; null = usar el default del negocio. */
  leadDays: number | null;
  /** Factor de "en riesgo": se pasó de `cadencia × factor` sin volver → win-back. */
  riesgoFactor: number;
};

// Claves en minúsculas (igual que normalizeCategory). Gas: recompra lenta, ventana
// de fuga CORTA (el cliente llama a otro) → intervenir temprano (factor bajo) y
// avisar con más anticipación. Agua: muy frecuente, irregular → recordatorio es
// ruido, más tolerante al retraso.
export const CATEGORY_POLICIES: Record<string, CategoryPolicy> = {
  gas: { ritmo: "REORDER", leadDays: 4, riesgoFactor: 1.2 },
  agua: { ritmo: "FRECUENTE", leadDays: 1, riesgoFactor: 1.5 },
};

// Categorías sin policy (o productos sin categoría) = comportamiento actual:
// ritmo derivado, lead del negocio, y el mismo RIESGO_FACTOR global de segments.ts.
export const DEFAULT_POLICY: CategoryPolicy = {
  ritmo: null,
  leadDays: null,
  riesgoFactor: RIESGO_FACTOR,
};

/** Policy de una categoría (normaliza la clave); DEFAULT_POLICY si no hay match. */
export function getCategoryPolicy(
  category: string | null | undefined
): CategoryPolicy {
  if (!category) return DEFAULT_POLICY;
  return CATEGORY_POLICIES[category.trim().toLowerCase()] ?? DEFAULT_POLICY;
}
