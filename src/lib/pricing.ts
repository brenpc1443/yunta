/**
 * Precios por cliente/mes de Yunta, con descuento por volumen.
 *
 * Derivados de costos PESIMISTAS de mantenimiento (1 aviso/mes por cliente):
 *   - Mensaje WhatsApp marketing: S/ 0.2339 (el más caro)
 *   - IA (open-model gestionada): ~S/ 0.02
 *   - Infra + BD + hosting prorrateado (etapa temprana): ~S/ 0.10
 *   => costo directo ≈ S/ 0.35/cliente
 * Encima, IGV 18% + pasarela ~4% ≈ 20% del precio cobrado (se recibe ~0.8×precio).
 * Por eso ningún tramo baja de ~S/0.64 (mantiene ~25-30% de margen). Si la opción
 * de cercanía calificara como utility (S/0.0665), el margen sería mayor; esto es el piso.
 *
 * Los tramos van por la cantidad de clientes DEL NEGOCIO (más clientes = menor precio).
 */

export type AvisoMode = "MARKETING" | "UTILITY";

type Tier = { upTo: number; MARKETING: number; UTILITY: number };

export const PRICE_TIERS: Tier[] = [
  { upTo: 30, MARKETING: 1.0, UTILITY: 0.8 },
  { upTo: 80, MARKETING: 0.92, UTILITY: 0.75 },
  { upTo: 150, MARKETING: 0.85, UTILITY: 0.7 },
  { upTo: 300, MARKETING: 0.78, UTILITY: 0.67 },
  { upTo: Infinity, MARKETING: 0.72, UTILITY: 0.64 },
];

/** Precio por cliente/mes para el modo y la cantidad de clientes del negocio. */
export function precioPorCliente(mode: AvisoMode, numClientes: number): number {
  const tier =
    PRICE_TIERS.find((t) => numClientes <= t.upTo) ??
    PRICE_TIERS[PRICE_TIERS.length - 1];
  return tier[mode];
}

export function formatSoles(n: number): string {
  return `S/ ${n.toFixed(2)}`;
}

/**
 * Precio por cliente de una CAMPAÑA de cupón (promo opt-in, aparte del aviso
 * mensual). Cubre el mensaje de WhatsApp marketing (~S/0.2339) + margen de Yunta.
 * Fijo y transparente ("10 clientes = S/3.50").
 */
export const COUPON_PRICE_PER_CLIENT = 0.35;

/** Costo total de una campaña de cupón para N clientes. */
export function couponCampaignCost(numRecipients: number): number {
  return numRecipients * COUPON_PRICE_PER_CLIENT;
}

/** Máximo de clientes que caben en un tope de presupuesto (soles). */
export function maxRecipientsForBudget(budgetSoles: number): number {
  return Math.floor(budgetSoles / COUPON_PRICE_PER_CLIENT);
}
