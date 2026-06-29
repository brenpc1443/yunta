import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { tenantDb } from "@/lib/tenant-db";

/**
 * Devuelve el negocio del usuario autenticado (identificado por su correo),
 * o null si todavía no ha creado uno.
 */
export async function getCurrentBusiness() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;

  return prisma.business.findUnique({ where: { ownerEmail: email } });
}

/**
 * Contexto de tenant: el negocio de la sesión + un cliente Prisma scopeado a él.
 * Usa `db` para consultar tablas con tenant (se auto-inyecta businessId).
 */
export async function getTenantContext() {
  const business = await getCurrentBusiness();
  if (!business) return null;
  return { business, db: tenantDb(business.id) };
}
