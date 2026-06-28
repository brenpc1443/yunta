import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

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
