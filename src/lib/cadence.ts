/**
 * Lógica pura de cadencia (sin Prisma, sin dependencias) para el motor de avisos.
 *
 * Modelo híbrido:
 *  - Cada producto tiene un default manual (`defaultCycleDays`).
 *  - Cuando un cliente acumula 2+ compras, su intervalo real promedio
 *    (`avgCycleDays`) manda sobre el default.
 *  - nextReminderAt = ultimaCompra + cadencia − leadDays.
 *
 * Todo se calcula a granularidad de día (las ventas se guardan al mediodía).
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Normaliza una fecha al inicio de su día (medianoche local). */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function subDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

/** Días enteros entre dos fechas (b − a), comparando por día calendario. */
export function diffInDays(a: Date, b: Date): number {
  return Math.round(
    (startOfDay(b).getTime() - startOfDay(a).getTime()) / MS_PER_DAY
  );
}

/**
 * Promedio de días entre compras consecutivas. Ignora huecos de 0 días
 * (varias compras el mismo día cuentan como una). Devuelve null con < 2 días
 * de compra distintos (no hay todavía un intervalo que promediar).
 */
export function computeAvgCycleDays(saleDates: Date[]): number | null {
  if (saleDates.length < 2) return null;

  const ordered = [...saleDates].sort((x, y) => x.getTime() - y.getTime());

  const gaps: number[] = [];
  for (let i = 1; i < ordered.length; i++) {
    const gap = diffInDays(ordered[i - 1], ordered[i]);
    if (gap > 0) gaps.push(gap);
  }

  if (gaps.length === 0) return null;

  const avg = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
  return Math.round(avg);
}

/** La fecha más reciente de una lista (o null si está vacía). Para anclar la
 * cadencia a la ÚLTIMA compra real, no a la venta recién ingresada (que puede ser
 * retro-fechada, p. ej. al importar un histórico). */
export function latestDate(dates: Date[]): Date | null {
  if (dates.length === 0) return null;
  return dates.reduce((a, b) => (b.getTime() > a.getTime() ? b : a));
}

/** Cadencia efectiva: el promedio aprendido del cliente o, si no hay, el default del producto. */
export function resolveCycleDays(
  avgCycleDays: number | null | undefined,
  productDefaultCycleDays: number | null | undefined
): number | null {
  return avgCycleDays ?? productDefaultCycleDays ?? null;
}

/**
 * Fecha en que conviene avisar: el día estimado de agotamiento menos los días
 * de anticipación del negocio. Null si no se conoce la cadencia.
 */
export function computeNextReminderAt(
  lastPurchaseAt: Date,
  cycleDays: number | null,
  leadDays: number
): Date | null {
  if (cycleDays == null) return null;
  return subDays(addDays(lastPurchaseAt, cycleDays), leadDays);
}

/** Día estimado en que al cliente se le acaba el producto. Null si no hay cadencia. */
export function computeRunoutAt(
  lastPurchaseAt: Date,
  cycleDays: number | null
): Date | null {
  if (cycleDays == null) return null;
  return addDays(lastPurchaseAt, cycleDays);
}
