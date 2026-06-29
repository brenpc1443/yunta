/**
 * Tabla Customer. DTO (tipo).
 * Los esquemas de operación (crear/actualizar/eliminar cliente) se agregarán
 * granulares cuando se construya la pantalla de Clientes.
 */
export type CustomerDTO = {
  id: string;
  phone: string;
  name: string | null;
  latitude: number | null;
  longitude: number | null;
  mapsUrl: string | null;
  avgCycleDays: number | null;
  lastPurchaseAt: Date | null;
  nextReminderAt: Date | null;
  createdAt: Date;
};
