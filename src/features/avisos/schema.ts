/**
 * Tabla derivada: los "avisos" no son una entidad propia todavía (los Reminder
 * se generan cuando se conecte WhatsApp). Aquí solo el DTO de lectura que la
 * pantalla consume, calculado en vivo desde Customer + su última venta.
 */

export type AvisoBucket = "por_avisar" | "proximos" | "sin_cadencia";

// DTO (read) — un cliente con su estado de aviso.
export type AvisoDTO = {
  customerId: string;
  name: string | null;
  phone: string;
  productName: string | null;
  lastPurchaseAt: Date | null;
  cycleDays: number | null;
  estimatedRunoutAt: Date | null;
  nextReminderAt: Date | null;
  bucket: AvisoBucket;
};

export type AvisosResult = {
  porAvisar: AvisoDTO[];
  proximos: AvisoDTO[];
  sinCadencia: AvisoDTO[];
};
