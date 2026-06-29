/**
 * Parseo + validación de los campos numéricos de producto, compartido entre el
 * form de alta y el diálogo de edición. Vacío -> null; inválido -> mensaje.
 */

export type Parsed = { value: number | null; error?: string };

/** Precio en soles. Acepta coma o punto decimal. */
export function parseMoney(raw: string): Parsed {
  const t = raw.trim().replace(",", ".");
  if (!t) return { value: null };
  const n = Number(t);
  if (!Number.isFinite(n)) return { value: null, error: "Escribe un número válido." };
  if (n < 0) return { value: null, error: "No puede ser negativo." };
  return { value: n };
}

/** Cadencia en días (entero 1–365). */
export function parseDays(raw: string): Parsed {
  const t = raw.trim();
  if (!t) return { value: null };
  const n = Number(t);
  if (!Number.isInteger(n)) return { value: null, error: "Usa días enteros." };
  if (n < 1) return { value: null, error: "Mínimo 1 día." };
  if (n > 365) return { value: null, error: "Máximo 365 días." };
  return { value: n };
}
