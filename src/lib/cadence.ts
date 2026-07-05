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

export type CadenceStats = {
  avgCycleDays: number | null; // intervalo promedio (días), o null si <2 compras
  stdDevDays: number | null; // desviación estándar del intervalo = regularidad
  intervals: number; // nº de intervalos usados (tras excluir huecos)
};

/**
 * Estadística de cadencia a partir de fechas de compra: media Y desviación
 * estándar del intervalo entre compras consecutivas. La desviación mide la
 * REGULARIDAD del cliente (baja = predecible; alta = irregular) — insumo para la
 * confianza del motor. Ver [[yunta-motor-mejora-investigacion]].
 *
 * EXCLUYE huecos: cuando el histórico tiene páginas sin transcribir, aparece un
 * intervalo enorme y falso (ej. abril→junio saltando mayo). Se descarta todo
 * intervalo mayor a `max(60, 2.5×mediana)` para no inflar media ni desviación.
 */
export function cadenceStats(saleDates: Date[]): CadenceStats {
  const dayMs = [
    ...new Set(saleDates.map((d) => startOfDay(d).getTime())),
  ].sort((a, b) => a - b);
  if (dayMs.length < 2) return { avgCycleDays: null, stdDevDays: null, intervals: 0 };

  const gaps: number[] = [];
  for (let i = 1; i < dayMs.length; i++) {
    const g = Math.round((dayMs[i] - dayMs[i - 1]) / MS_PER_DAY);
    if (g > 0) gaps.push(g);
  }
  if (gaps.length === 0) return { avgCycleDays: null, stdDevDays: null, intervals: 0 };

  // Descartar huecos (páginas faltantes): intervalos anómalamente grandes.
  const sorted = [...gaps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const limite = Math.max(60, median * 2.5);
  const limpio = gaps.filter((g) => g <= limite);
  const usar = limpio.length > 0 ? limpio : gaps;

  const mean = usar.reduce((s, g) => s + g, 0) / usar.length;
  const variance = usar.reduce((s, g) => s + (g - mean) ** 2, 0) / usar.length;
  return {
    avgCycleDays: Math.round(mean),
    stdDevDays: Math.round(Math.sqrt(variance)),
    intervals: usar.length,
  };
}

/** La fecha más reciente de una lista (o null si está vacía). Para anclar la
 * cadencia a la ÚLTIMA compra real, no a la venta recién ingresada (que puede ser
 * retro-fechada, p. ej. al importar un histórico). */
export function latestDate(dates: Date[]): Date | null {
  if (dates.length === 0) return null;
  return dates.reduce((a, b) => (b.getTime() > a.getTime() ? b : a));
}

/**
 * Mezcla (partial pooling) el promedio del CLIENTE con el "prior" de la CATEGORÍA
 * según cuántas compras tiene el cliente: con pocas, pesa el prior de la categoría
 * (resuelve el arranque en frío); con muchas, pesa su propio ritmo.
 *
 *   w = n / (n + k)      → n=0 ⇒ 100% categoría · n=k ⇒ 50/50 · n≫k ⇒ ~100% cliente
 *   cadencia = w·cliente + (1−w)·categoría
 *
 * `k` es el suavizado (cuántas compras para "confiar" en el cliente). Devuelve null
 * si no hay ninguna señal. Ver [[yunta-motor-mejora-investigacion]].
 */
export function pooledCycleDays(
  customerAvg: number | null | undefined,
  categoryPrior: number | null | undefined,
  numPurchases: number,
  k = 3
): number | null {
  if (customerAvg == null) return categoryPrior ?? null; // sin señal propia → prior
  if (categoryPrior == null) return customerAvg; // sin prior → solo el cliente
  const n = Math.max(0, numPurchases);
  const w = n / (n + k);
  return Math.round(w * customerAvg + (1 - w) * categoryPrior);
}

/**
 * Lead ajustado por REGULARIDAD (usa la desviación estándar de la cadencia): un
 * cliente irregular (desviación alta) se avisa ANTES, porque su próxima compra es
 * incierta y no conviene llegar tarde (en gas "gana quien llega primero"). Suma
 * ~la mitad de la desviación al lead base, con tope de 10 días. Un cliente regular
 * (desviación 0) no cambia. Ver [[yunta-motor-mejora-investigacion]].
 */
export function regularityLead(
  baseLead: number,
  stdDevDays: number | null | undefined
): number {
  if (!stdDevDays || stdDevDays <= 0) return baseLead;
  return baseLead + Math.min(Math.round(stdDevDays / 2), 10);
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
