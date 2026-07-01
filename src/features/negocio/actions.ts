"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/lib/action-result";
import { saveUploadedImage } from "@/lib/upload-image";
import {
  createBusinessInput,
  setAvisoModeInput,
  setBusinessImageInput,
  updateProfileInput,
  type SetAvisoModeInput,
  type SetBusinessImageInput,
  type UpdateProfileInput,
} from "@/features/negocio/schema";
import { getCurrentBusiness } from "@/features/negocio/api/business";

/**
 * Crea (o renombra) el negocio del usuario autenticado.
 * El correo de Google es la identidad: un correo = un negocio.
 */
export async function createBusiness(formData: FormData) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) throw new Error("No autenticado");

  const parsed = createBusinessInput.safeParse({
    name: String(formData.get("name") ?? ""),
  });
  if (!parsed.success) return;
  const name = parsed.data.name;

  await prisma.business.upsert({
    where: { ownerEmail: email },
    update: { name },
    create: {
      ownerEmail: email,
      name,
      ownerName: session.user?.name ?? null,
    },
  });

  revalidatePath("/inicio");
}

/** Cambia el tipo de aviso del negocio (MARKETING recomendado / UTILITY barato). */
export async function setAvisoMode(
  input: SetAvisoModeInput
): Promise<ActionResult> {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = setAvisoModeInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Opción inválida." };

  // Business es la raíz del tenant (no tiene businessId): se scopea por su id.
  await prisma.business.update({
    where: { id: business.id },
    data: { avisoMode: parsed.data.avisoMode },
  });

  revalidatePath("/avisos");
  return { ok: true };
}

/** Actualiza los datos del perfil: nombre del negocio y del dueño. */
export async function updateBusinessProfile(
  input: UpdateProfileInput
): Promise<ActionResult> {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = updateProfileInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  await prisma.business.update({
    where: { id: business.id },
    data: {
      name: parsed.data.name,
      ownerName: parsed.data.ownerName?.trim() || null,
    },
  });

  revalidatePath("/perfil");
  revalidatePath("/inicio");
  return { ok: true };
}

/** Sube la imagen del negocio y devuelve su URL en el storage. */
export async function uploadBusinessImage(formData: FormData) {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false as const, error: "Tu sesión expiró. Vuelve a entrar." };
  return saveUploadedImage(formData.get("file"), business.id);
}

/** Fija (o quita) la imagen del negocio, que es la imagen por defecto de los avisos. */
export async function setBusinessImage(
  input: SetBusinessImageInput
): Promise<ActionResult> {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = setBusinessImageInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Imagen inválida." };

  await prisma.business.update({
    where: { id: business.id },
    data: { imageUrl: parsed.data.imageUrl },
  });

  revalidatePath("/perfil");
  revalidatePath("/whatsapp");
  return { ok: true };
}
