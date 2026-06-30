"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness, getTenantContext } from "@/features/negocio/api/business";
import { prisma } from "@/lib/prisma";
import { getImageStorage } from "@/lib/storage";
import type { ActionResult } from "@/lib/action-result";
import { peruPhoneSchema } from "@/lib/validation";
import { startOfDay } from "@/lib/cadence";
import {
  isWhatsappConfigured,
  sendTemplateComponents,
  uploadMediaToWhatsapp,
  toWaId,
} from "@/lib/whatsapp";
import { buildSendComponents, templateNeedsImage, type SendData } from "@/lib/whatsapp-send";
import { getAvisoConfig } from "@/features/aviso-config/api/config";
import {
  saveAvisoConfigInput,
  type SaveAvisoConfigInput,
  type AvisoConfigDTO,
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

function soles(n: number | null | undefined): string {
  return n == null ? "consúltalo" : `S/ ${n.toFixed(2)}`;
}

async function resolveMediaId(
  config: AvisoConfigDTO
): Promise<{ ok: true; mediaId?: string } | { ok: false; error: string }> {
  if (!config.templateName || !templateNeedsImage(config.templateName)) {
    return { ok: true, mediaId: undefined };
  }
  if (!config.headerImageUrl) {
    return { ok: false, error: "Sube una imagen para este formato de aviso." };
  }
  const { bytes, mime } = await getImageStorage().read(config.headerImageUrl);
  const up = await uploadMediaToWhatsapp(bytes, mime);
  if (!up.ok) return { ok: false, error: `No se pudo subir la imagen: ${up.error}` };
  return { ok: true, mediaId: up.id };
}

function cardsFrom(
  products: { id: string; name: string; price: number | null }[],
  config: AvisoConfigDTO
): { product: string; price: string }[] {
  const ids = config.data.featuredProductIds ?? [];
  const chosen = ids.length ? products.filter((p) => ids.includes(p.id)) : products.slice(0, 3);
  const list = chosen.length ? chosen : products.slice(0, 3);
  return list.map((p) => ({ product: p.name, price: soles(p.price) }));
}

/** Envía el aviso configurado a un cliente (lo usará el motor automático). Idempotente. */
export async function enviarAvisoConfigurado(input: {
  customerId: string;
}): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;
  if (!isWhatsappConfigured()) return { ok: false, error: "Conecta WhatsApp para enviar avisos." };

  const config = await getAvisoConfig();
  if (!config?.templateName) return { ok: false, error: "Configura y guarda tu aviso primero." };

  const customer = await db.customer.findFirst({
    where: { id: input.customerId },
    select: {
      id: true,
      phone: true,
      name: true,
      sales: {
        orderBy: { saleDate: "desc" },
        take: 1,
        select: { product: { select: { name: true, price: true } } },
      },
    },
  });
  if (!customer) return { ok: false, error: "No encontramos a ese cliente." };
  if (!customer.phone) return { ok: false, error: "Este cliente no tiene teléfono." };

  const products = await db.product.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, price: true },
  });
  const last = customer.sales[0]?.product ?? null;

  const d: SendData = {
    customer: customer.name?.trim() || "vecino",
    business: business.name,
    product: last?.name ?? "tu producto",
    price: soles(last?.price),
    alt: "una opción más económica",
    couponDetail: config.data.couponDetail || "10% de descuento",
    cards: cardsFrom(products, config),
  };

  const media = await resolveMediaId(config);
  if (!media.ok) return { ok: false, error: media.error };

  const components = buildSendComponents(config.templateName, d, {
    mediaId: media.mediaId,
    couponCode: config.data.couponCode,
  });
  if (!components) return { ok: false, error: "Plantilla desconocida." };

  // Idempotencia: un aviso por cliente y día.
  const today = startOfDay(new Date());
  const existing = await db.reminder.findFirst({
    where: { customerId: customer.id, scheduledFor: today },
  });
  if (existing?.status === "SENT") return { ok: true };

  const reminder =
    existing ??
    (await db.reminder.create({
      data: {
        businessId: business.id,
        customerId: customer.id,
        scheduledFor: today,
        status: "SCHEDULED",
        whatsappCategory: "MARKETING",
        messageText: config.templateName,
      },
    }));

  const sent = await sendTemplateComponents({
    to: toWaId(customer.phone),
    name: config.templateName,
    languageCode: "es",
    components,
  });
  await db.reminder.updateMany({
    where: { id: reminder.id },
    data: sent.ok
      ? { status: "SENT", sentAt: new Date(), whatsappMessageId: sent.messageId }
      : { status: "FAILED" },
  });

  revalidatePath("/avisos");
  if (!sent.ok) return { ok: false, error: `No se pudo enviar: ${sent.error}` };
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

  const media = await resolveMediaId(config);
  if (!media.ok) return { ok: false, error: media.error };

  const components = buildSendComponents(config.templateName, d, {
    mediaId: media.mediaId,
    couponCode: config.data.couponCode,
  });
  if (!components) return { ok: false, error: "Plantilla desconocida." };

  const sent = await sendTemplateComponents({
    to: toWaId(phone.data),
    name: config.templateName,
    languageCode: "es",
    components,
  });
  if (!sent.ok) return { ok: false, error: `No se pudo enviar: ${sent.error}` };
  return { ok: true };
}
