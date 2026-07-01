import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

/** SHA-256 del token en claro. Guardamos el hash, nunca el token (el claro va en el enlace). */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** ¿El token del enlace sigue siendo válido? (existe, sin usar y no vencido). */
export async function isResetTokenValid(token: string): Promise<boolean> {
  if (!token) return false;
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { usedAt: true, expiresAt: true },
  });
  return Boolean(row && !row.usedAt && row.expiresAt >= new Date());
}
