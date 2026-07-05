/**
 * Dimensión monetaria (la "M" de RFM). El monto de las compras (`Sale.amount`) NO
 * cambia el segmento conductual (NUEVO/FIEL/EN_RIESGO): agrega PRIORIDAD. Sirve
 * para (a) decidir a quién se le manda primero cuando hay tope de envío (Meta
 * Tier 250/día) y (b) rankear los win-back para que el dueño rescate antes al
 * cliente valioso. Ver [[yunta-motor-mejora-investigacion]].
 */

export type NivelValor = "ALTO" | "MEDIO" | "BAJO";

/**
 * Nivel de valor de un cliente RELATIVO a los demás del negocio (por rango): en el
 * tercio superior de gasto = ALTO, en el inferior = BAJO, en medio = MEDIO. Con
 * menos de 3 clientes con compras, o sin monto propio, devuelve MEDIO (no hay
 * señal suficiente para diferenciar). Pura y sin dependencias.
 */
export function nivelValor(total: number, totalesDelNegocio: number[]): NivelValor {
  const conValor = totalesDelNegocio.filter((t) => t > 0);
  if (conValor.length < 3 || total <= 0) return "MEDIO";
  // Posición relativa: fracción de clientes que gastan ESTRICTAMENTE menos.
  const frac = conValor.filter((t) => t < total).length / conValor.length;
  if (frac >= 2 / 3) return "ALTO";
  if (frac < 1 / 3) return "BAJO";
  return "MEDIO";
}
