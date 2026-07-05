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

// Claves en minúsculas (igual que normalizeCategory).
// RECALIBRADO con el histórico de Cecigas (669 ventas, 5 jul 2026):
//  - GAS: cadencia mediana 33 días (p25–p75: 20–47), muy REGULAR (desv≈0) →
//    REORDER, lead 5 (avisar ~15% antes), riesgo 1.15 (fuga rápida: el cliente
//    llama a varios y gana quien llega primero → marcar en riesgo pronto, ~38 d).
//  - AGUA: mediana 23 días pero MUY dispersa (12–33) y con transcripción
//    incompleta (faltan páginas) → se MANTIENE FRECUENTE con cautela; revisar
//    cuando exista la ventana gratis de 24h para cross-sell.
export const CATEGORY_POLICIES: Record<string, CategoryPolicy> = {
  gas: { ritmo: "REORDER", leadDays: 5, riesgoFactor: 1.15 },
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
