/**
 * Núcleo de envío del aviso configurado a un cliente, desacoplado de la sesión.
 *
 * Recibe el contexto del tenant explícito (`{ business, db }`) en vez de leerlo
 * de la sesión, para que lo usen por igual:
 *  - la server action (sesión del negocio), y
 *  - el motor automático (`reminder-engine`, que itera negocios sin sesión).
 *
 * Regla de negocio (decidida con Brayan): **un solo empujón por ciclo**. Al
 * enviar con éxito, el cliente sale de la cola (`nextReminderAt = null`) hasta
 * que vuelva a comprar (una venta recalcula su cadencia). No se le insiste.
 */

import { startOfDay } from "@/lib/cadence";
import { getImageStorage } from "@/lib/storage";
import type { TenantDb } from "@/lib/tenant-db";
import {
  isWhatsappConfigured,
  sendTemplateComponents,
  uploadMediaToWhatsapp,
  toWaId,
} from "@/lib/whatsapp";
import {
  buildSendComponents,
  templateNeedsImage,
  type SendData,
  type WaComponent,
} from "@/lib/whatsapp-send";
import { getAvisoConfigFor } from "@/features/aviso-config/api/config";
import type { AvisoConfigDTO } from "@/features/aviso-config/schema";

/** Datos del negocio que necesita el envío (compatible con el registro completo de Business). */
export type AvisoBusiness = { id: string; name: string; ownerName: string | null };
export type AvisoSendCtx = { business: AvisoBusiness; db: TenantDb };

export type AvisoSendResult =
  | { ok: true; already?: boolean; simulated?: boolean }
  | { ok: false; error: string };

export function soles(n: number | null | undefined): string {
  return n == null ? "consúltalo" : `S/ ${n.toFixed(2)}`;
}

async function resolveMediaId(
  config: AvisoConfigDTO,
  templateName: string
): Promise<{ ok: true; mediaId?: string } | { ok: false; error: string }> {
  if (!templateNeedsImage(templateName)) return { ok: true, mediaId: undefined };
  if (!config.headerImageUrl) {
    return { ok: false, error: "Sube una imagen para este formato de aviso." };
  }
  const { bytes, mime } = await getImageStorage().read(config.headerImageUrl);
  const up = await uploadMediaToWhatsapp(bytes, mime);
  if (!up.ok) return { ok: false, error: `No se pudo subir la imagen: ${up.error}` };
  return { ok: true, mediaId: up.id };
}

/** Elige las tarjetas del carrusel: las destacadas por el negocio o las 3 primeras. */
export function cardsFrom(
  products: { id: string; name: string; price: number | null }[],
  config: AvisoConfigDTO
): { product: string; price: string }[] {
  const ids = config.data.featuredProductIds ?? [];
  const chosen = ids.length ? products.filter((p) => ids.includes(p.id)) : products.slice(0, 3);
  const list = chosen.length ? chosen : products.slice(0, 3);
  return list.map((p) => ({ product: p.name, price: soles(p.price) }));
}

/**
 * Arma los `components` de envío (sube la imagen a Meta si el formato la necesita).
 * Compartido por el envío real a clientes y por el envío de prueba.
 */
export async function buildAvisoComponents(
  config: AvisoConfigDTO,
  templateName: string,
  data: SendData
): Promise<{ ok: true; components: WaComponent[] } | { ok: false; error: string }> {
  const media = await resolveMediaId(config, templateName);
  if (!media.ok) return { ok: false, error: media.error };

  const components = buildSendComponents(templateName, data, {
    mediaId: media.mediaId,
    couponCode: config.data.couponCode,
  });
  if (!components) return { ok: false, error: "Plantilla desconocida." };
  return { ok: true, components };
}

/** Saca al cliente de la cola de avisos (un empujón por ciclo). Vuelve a entrar al comprar. */
async function stopNagging(db: TenantDb, customerId: string): Promise<void> {
  await db.customer.update({
    where: { id: customerId },
    data: { nextReminderAt: null },
  });
}

/**
 * Envía el aviso configurado a un cliente. Idempotente (un aviso por cliente y
 * día). `dryRun` valida y reporta a quién se enviaría **sin** llamar a WhatsApp
 * ni escribir en la BD — para ver el motor funcionando antes de conectar Meta.
 */
export async function sendAvisoParaCliente(
  ctx: AvisoSendCtx,
  customerId: string,
  opts: { dryRun?: boolean } = {}
): Promise<AvisoSendResult> {
  const { db, business } = ctx;

  const config = await getAvisoConfigFor(db);
  if (!config?.templateName) return { ok: false, error: "Configura y guarda tu aviso primero." };
  const templateName = config.templateName;

  const customer = await db.customer.findFirst({
    where: { id: customerId },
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

  // Simulación: confirma que se podría enviar, sin tocar WhatsApp ni la BD.
  if (opts.dryRun) return { ok: true, simulated: true };

  if (!isWhatsappConfigured()) return { ok: false, error: "Conecta WhatsApp para enviar avisos." };

  const products = await db.product.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, price: true },
  });
  const last = customer.sales[0]?.product ?? null;

  const data: SendData = {
    customer: customer.name?.trim() || "vecino",
    business: business.name,
    product: last?.name ?? "tu producto",
    price: soles(last?.price),
    alt: "una opción más económica",
    couponDetail: config.data.couponDetail || "10% de descuento",
    cards: cardsFrom(products, config),
  };

  const built = await buildAvisoComponents(config, templateName, data);
  if (!built.ok) return { ok: false, error: built.error };

  // Idempotencia: un aviso por cliente y día (scheduledFor = hoy a las 00:00).
  const today = startOfDay(new Date());
  const existing = await db.reminder.findFirst({
    where: { customerId: customer.id, scheduledFor: today },
  });
  if (existing?.status === "SENT") {
    await stopNagging(db, customer.id);
    return { ok: true, already: true };
  }

  const reminder =
    existing ??
    (await db.reminder.create({
      data: {
        businessId: business.id,
        customerId: customer.id,
        scheduledFor: today,
        status: "SCHEDULED",
        whatsappCategory: "MARKETING",
        messageText: templateName,
      },
    }));

  const sent = await sendTemplateComponents({
    to: toWaId(customer.phone),
    name: templateName,
    languageCode: "es",
    components: built.components,
  });
  await db.reminder.updateMany({
    where: { id: reminder.id },
    data: sent.ok
      ? { status: "SENT", sentAt: new Date(), whatsappMessageId: sent.messageId }
      : { status: "FAILED" },
  });

  if (!sent.ok) return { ok: false, error: `No se pudo enviar: ${sent.error}` };

  await stopNagging(db, customer.id);
  return { ok: true };
}
