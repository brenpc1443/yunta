/**
 * "Prior" de cadencia por categoría: el ritmo promedio con el que los clientes DEL
 * NEGOCIO recompran los productos de una categoría (ej. "gas"). Sirve de punto de
 * partida cuando un cliente todavía tiene pocas compras (arranque en frío): en vez
 * de un default escrito a mano, hereda el ritmo real de su categoría.
 *
 * Se calcula por negocio (el `db` ya está scopeado por businessId). Ver
 * [[yunta-motor-mejora-investigacion]] y la mezcla en `pooledCycleDays` (cadence.ts).
 */

import type { TenantDb } from "@/lib/tenant-db";

/**
 * Promedio de los ritmos aprendidos (`avgCycleDays`) de las cadencias de productos
 * de esta categoría en el negocio. Devuelve null si aún no hay señal (categoría
 * nueva o sin suficientes compras) → el llamador cae a la cadencia propia/default.
 *
 * `excludeCustomerId`: no contar al propio cliente, para que el prior sea "los
 * OTROS" y no se retroalimente con su propio ruido.
 */
export async function categoryAvgCycleDays(
  db: TenantDb,
  category: string,
  opts: { excludeCustomerId?: string } = {}
): Promise<number | null> {
  const rows = await db.productCadence.findMany({
    where: {
      avgCycleDays: { not: null },
      product: { category },
      ...(opts.excludeCustomerId
        ? { customerId: { not: opts.excludeCustomerId } }
        : {}),
    },
    select: { avgCycleDays: true },
  });

  const vals = rows
    .map((r) => r.avgCycleDays)
    .filter((v): v is number => v != null && v > 0);
  if (vals.length === 0) return null;

  const avg = vals.reduce((sum, v) => sum + v, 0) / vals.length;
  return Math.round(avg);
}
