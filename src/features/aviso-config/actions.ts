"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness, getTenantContext } from "@/features/negocio/api/business";
import { prisma } from "@/lib/prisma";
import { getImageStorage } from "@/lib/storage";
import type { ActionResult } from "@/lib/action-result";
import { peruPhoneSchema } from "@/lib/validation";
import { isWhatsappConfigured, sendTemplateComponents, toWaId } from "@/lib/whatsapp";
import { type SendData } from "@/lib/whatsapp-send";
import { getAvisoConfig } from "@/features/aviso-config/api/config";
import {
  buildAvisoComponents,
  cardsFrom,
  sendAvisoParaCliente,
  soles,
} from "@/features/aviso-config/api/send";
import {
  saveAvisoConfigInput,
  type SaveAvisoConfigInput,
} from "@/features/aviso-config/schema";

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const ALLOWED = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Sube la imagen de encabezado del negocio y devuelve su URL. */
export async function uploadHeaderImage(formData: FormData): Promise<UploadResult> {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No llegó la imagen." };
  }
  if (!ALLOWED.includes(file.type)) {
    return { ok: false, error: "Formato no válido. Usa PNG, JPG o WEBP." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "La imagen pesa demasiado (máx. 5 MB)." };
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const bytes = Buffer.from(await file.arrayBuffer());
  const { url } = await getImageStorage().save(bytes, { businessId: business.id, ext });
  return { ok: true, url };
}

/** Guarda (upsert) la configuración del aviso del negocio. */
export async function saveAvisoConfig(
  input: SaveAvisoConfigInput
): Promise<ActionResult> {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = saveAvisoConfigInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { format, templateName, headerImageUrl, data } = parsed.data;

  await prisma.avisoConfig.upsert({
    where: { businessId: business.id },
    update: {
      format,
      templateName,
      headerImageUrl: headerImageUrl ?? null,
      data: JSON.stringify(data),
    },
    create: {
      businessId: business.id,
      format,
      templateName,
      headerImageUrl: headerImageUrl ?? null,
      data: JSON.stringify(data),
    },
  });

  revalidatePath("/whatsapp");
  return { ok: true };
}

/* ---------- Envío (Fase C) ---------- */

/**
 * Envía el aviso configurado a un cliente. Idempotente. Delega en el núcleo
 * compartido con el motor automático (`sendAvisoParaCliente`).
 */
export async function enviarAvisoConfigurado(input: {
  customerId: string;
}): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const res = await sendAvisoParaCliente(ctx, input.customerId);
  revalidatePath("/avisos");
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

/** Envía el aviso configurado a un número de prueba (no registra Reminder). */
export async function enviarPrueba(phoneRaw: string): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const phone = peruPhoneSchema.safeParse(phoneRaw);
  if (!phone.success) {
    return { ok: false, error: phone.error.issues[0]?.message ?? "Número inválido." };
  }
  if (!isWhatsappConfigured()) return { ok: false, error: "Conecta WhatsApp primero." };

  const config = await getAvisoConfig();
  if (!config?.templateName) return { ok: false, error: "Configura y guarda tu aviso primero." };

  const products = await db.product.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, price: true },
  });
  const showcase = products[0] ?? null;

  const d: SendData = {
    customer: business.ownerName?.split(" ")[0] || "vecino",
    business: business.name,
    product: showcase?.name ?? "tu producto",
    price: soles(showcase?.price),
    alt: "una opción más económica",
    couponDetail: config.data.couponDetail || "10% de descuento",
    cards: cardsFrom(products, config),
  };

  const built = await buildAvisoComponents(config, config.templateName, d);
  if (!built.ok) return { ok: false, error: built.error };

  const sent = await sendTemplateComponents({
    to: toWaId(phone.data),
    name: config.templateName,
    languageCode: "es",
    components: built.components,
  });
  if (!sent.ok) return { ok: false, error: `No se pudo enviar: ${sent.error}` };
  return { ok: true };
}
