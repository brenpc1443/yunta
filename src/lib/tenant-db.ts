import { prisma } from "@/lib/prisma";

/**
 * Capa 2 de aislamiento multi-tenant.
 *
 * `tenantDb(businessId)` devuelve un cliente Prisma que **inyecta `businessId`
 * automáticamente** en toda operación de las tablas con tenant: una tienda
 * nunca puede leer/editar/borrar datos de otra, aunque se olvide el filtro.
 *
 * `Business` es la raíz (no tiene businessId) -> se consulta con el prisma base.
 */
const TENANT_MODELS = new Set([
  "customer",
  "product",
  "sale",
  "reminder",
  "user",
  "avisoconfig",
  "couponcampaign",
  "productcadence",
  "notification",
]);

/**
 * El cliente extendido es estructuralmente idéntico al base: solo agregamos una
 * extensión `query` (intercepta argumentos), no `result`/`model`/`client`, así
 * que la forma de los delegates no cambia. Lo tipamos como el cliente base
 * porque el tipado de `$extends` del generador degrada los delegates a `unknown`.
 * Efecto deseado: `create`/`upsert` siguen exigiendo `businessId` en el tipo (lo
 * pasamos explícito), y las lecturas/updates/deletes no lo exigen (se inyecta).
 */
export function tenantDb(businessId: string): typeof prisma {
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!model || !TENANT_MODELS.has(model.toLowerCase())) {
            return query(args);
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const a: any = args ?? {};

          switch (operation) {
            case "create":
              a.data = { ...a.data, businessId };
              break;
            case "createMany": {
              const rows = Array.isArray(a.data) ? a.data : [a.data];
              a.data = rows.map((r: object) => ({ ...r, businessId }));
              break;
            }
            case "upsert":
              a.where = { ...a.where, businessId };
              a.create = { ...a.create, businessId };
              break;
            default:
              // findFirst/findMany/findUnique/update/delete/count/aggregate/groupBy
              a.where = { ...a.where, businessId };
          }

          return query(a);
        },
      },
    },
  }) as unknown as typeof prisma;
}

export type TenantDb = ReturnType<typeof tenantDb>;
