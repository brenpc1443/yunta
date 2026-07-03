"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import { idSchema } from "@/lib/validation";

/** El dueño descarta una notificación (no quiere actuar sobre ella). */
export async function dismissNotification(input: { id: string }) {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Sin negocio");
  const id = idSchema.parse(input.id);
  await ctx.db.notification.update({
    where: { id },
    data: { status: "DISMISSED" },
  });
  revalidatePath("/inicio");
  return { ok: true as const };
}

/**
 * El dueño decide actuar (ofrecer descuento): marca la notificación como ACTED.
 * El envío del descuento vive en la campaña de cupón (opt-in dirigida).
 */
export async function actNotification(input: { id: string }) {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Sin negocio");
  const id = idSchema.parse(input.id);
  await ctx.db.notification.update({
    where: { id },
    data: { status: "ACTED", actedAt: new Date() },
  });
  revalidatePath("/inicio");
  return { ok: true as const };
}
