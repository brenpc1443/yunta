/**
 * Categoría/tipo de producto: la variable que agrupa el "prior" de cadencia del
 * motor (ver [[yunta-motor-mejora-investigacion]]). Se normaliza para NO
 * fragmentar ("Gas", "gas", "  gas " → "gas") y se sugieren las más comunes.
 */

// Categorías sugeridas (chips en el formulario). El negocio puede escribir otra.
export const CATEGORIAS_SUGERIDAS = ["gas", "agua"] as const;

// Máximo razonable para una etiqueta de categoría.
const MAX_LEN = 30;

/**
 * Forma canónica para GUARDAR/AGRUPAR: minúsculas y sin espacios sobrantes, o
 * null si viene vacía. Así "Gas" y "gas" caen en la misma categoría.
 */
export function normalizeCategory(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  return v.length ? v.slice(0, MAX_LEN) : null;
}

/** Etiqueta para MOSTRAR: primera letra en mayúscula (la data se guarda en minúsculas). */
export function displayCategory(category: string | null | undefined): string | null {
  if (!category) return null;
  return category.charAt(0).toUpperCase() + category.slice(1);
}
