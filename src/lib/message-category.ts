/**
 * Categoría de WhatsApp de un mensaje (define su costo) y detección de la ventana
 * de servicio de 24h. Lógica pura. Ver [[yunta-tarifas-whatsapp]], [[yunta-motor-mensajes]].
 *
 * NOTA: la categoría SERVICE (gratis) solo aplica a mensajes de TEXTO LIBRE
 * enviados dentro de la ventana. El envío automático por PLANTILLA se cobra como
 * marketing aunque la ventana esté abierta. El envío gratis real llega con el
 * camino de texto libre (fase con IA).
 */
export type Categoria = "SERVICE" | "UTILITY" | "MARKETING";

/** Duración de la ventana de servicio de WhatsApp: 24h desde el último entrante. */
const VENTANA_MS = 24 * 60 * 60 * 1000;

/** ¿El cliente escribió en las últimas 24h? Entonces la ventana está abierta (gratis por texto libre). */
export function ventanaAbierta(
  lastInboundAt: Date | null,
  ahora: Date
): boolean {
  if (!lastInboundAt) return false;
  return ahora.getTime() - lastInboundAt.getTime() < VENTANA_MS;
}

/**
 * Categoría más barata válida: con la ventana abierta un texto libre es SERVICE
 * (gratis); si no, los avisos de Yunta llevan precios/opciones → MARKETING.
 */
export function elegirCategoria(ventanaEstaAbierta: boolean): Categoria {
  return ventanaEstaAbierta ? "SERVICE" : "MARKETING";
}
