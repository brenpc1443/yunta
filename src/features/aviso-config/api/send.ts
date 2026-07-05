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
  templateImageKind,
  type SendData,
  type WaComponent,
} from "@/lib/whatsapp-send";
import { getAvisoConfigFor } from "@/features/aviso-config/api/config";
import type { AvisoConfigDTO } from "@/features/aviso-config/schema";

/** Datos del negocio que necesita el envío (compatible con el registro completo de Business). */
export type AvisoBusiness = {
  id: string;
  name: string;
  ownerName: string | null;
  imageUrl: string | null;
};
export type AvisoSendCtx = { business: AvisoBusiness; db: TenantDb };

export type AvisoSendResult =
  | { ok: true; already?: boolean; simulated?: boolean }
  | { ok: false; error: string };

export function soles(n: number | null | undefined): string {
  return n == null ? "consúltalo" : `S/ ${n.toFixed(2)}`;
}

// Plantilla del aviso AUTOMÁTICO (por cadencia). La IA elegirá formato/tono por
// cliente en el futuro; hoy es un default de texto.
//
// IMPORTANTE: los cupones NO entran aquí. Un cupón es una campaña opt-in que el
// negocio arma y dirige a los clientes que elige (ver sección Cupones). Nunca se
// inyecta solo en el flujo automático.
const DEFAULT_AVISO_TEMPLATE = "aviso_info";

/** Plantilla del aviso automático (sin cupones). */
export function resolveTemplate(): string {
  return DEFAULT_AVISO_TEMPLATE;
}

/** Sube una imagen del storage a WhatsApp y devuelve su media id. */
async function uploadImageUrl(
  storageUrl: string
): Promise<{ ok: true; mediaId: string } | { ok: false; error: string }> {
  const { bytes, mime } = await getImageStorage().read(storageUrl);
  const up = await uploadMediaToWhatsapp(bytes, mime);
  if (!up.ok) return { ok: false, error: `No se pudo subir la imagen: ${up.error}` };
  return { ok: true, mediaId: up.id };
}

export type AvisoProduct = {
  id: string;
  name: string;
  price: number | null;
  imageUrl: string | null;
};

/** Datos del aviso ya resueltos por el llamador (el motor o la prueba). */
export type AvisoInputs = {
  customerName: string;
  business: string;
  // Imagen por defecto del negocio (respaldo cuando un producto no tiene la suya).
  fallbackImageUrl: string | null;
  // Producto del mensaje (hoy = última compra; mañana lo elige la IA).
  messageProduct: { name: string; price: number | null; imageUrl: string | null } | null;
  products: AvisoProduct[];
};

/** Productos del carrusel: los 3 primeros (la IA elegirá por cliente en el futuro). */
function pickCardProducts(products: AvisoProduct[]): AvisoProduct[] {
  return products.slice(0, 3);
}

/**
 * Arma los `components` de envío resolviendo las imágenes POR PRODUCTO (con
 * respaldo del negocio): el header de imagen única usa la imagen del producto
 * del mensaje y, en el carrusel, cada tarjeta usa la de su propio producto. Sube
 * a Meta lo que haga falta. Compartido por el envío real y por la prueba.
 */
export async function buildAvisoComponentsFor(
  config: AvisoConfigDTO | null,
  templateName: string,
  inputs: AvisoInputs
): Promise<{ ok: true; components: WaComponent[] } | { ok: false; error: string }> {
  const kind = templateImageKind(templateName);

  // Header de imagen única = imagen del producto del mensaje (o respaldo del negocio).
  let mediaId: string | undefined;
  if (kind === "single") {
    const url = inputs.messageProduct?.imageUrl ?? inputs.fallbackImageUrl;
    if (!url) {
      return {
        ok: false,
        error: "Agrega una imagen a este producto o una imagen al negocio (en tu perfil).",
      };
    }
    const up = await uploadImageUrl(url);
    if (!up.ok) return { ok: false, error: up.error };
    mediaId = up.mediaId;
  }

  // Tarjetas del carrusel: cada una con la imagen de su producto (o respaldo).
  const cards: SendData["cards"] = [];
  for (const p of pickCardProducts(inputs.products)) {
    const card: SendData["cards"][number] = { product: p.name, price: soles(p.price) };
    if (kind === "carousel") {
      const url = p.imageUrl ?? inputs.fallbackImageUrl;
      if (!url) {
        return {
          ok: false,
          error: `El producto "${p.name}" no tiene imagen y el negocio no tiene una por defecto.`,
        };
      }
      const up = await uploadImageUrl(url);
      if (!up.ok) return { ok: false, error: up.error };
      card.mediaId = up.mediaId;
    }
    cards.push(card);
  }

  const data: SendData = {
    customer: inputs.customerName,
    business: inputs.business,
    product: inputs.messageProduct?.name ?? "tu producto",
    price: soles(inputs.messageProduct?.price),
    alt: "una opción más económica",
    couponDetail: config?.data.couponDetail || "10% de descuento",
    cards,
  };

  const components = buildSendComponents(templateName, data, {
    mediaId,
    couponCode: config?.data.couponCode,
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
  opts: { dryRun?: boolean; intent?: string; category?: string } = {}
): Promise<AvisoSendResult> {
  const { db, business } = ctx;

  // El negocio ya no elige plantilla; el aviso automático usa el default (la IA
  // elegirá por cliente en el futuro). Los cupones van por su campaña aparte.
  const config = await getAvisoConfigFor(db);
  const templateName = resolveTemplate();

  const customer = await db.customer.findFirst({
    where: { id: customerId },
    select: {
      id: true,
      phone: true,
      name: true,
      // Producto representativo del mensaje: la última marca que el cliente llevó
      // DE LA CATEGORÍA que disparó el aviso (gas→su último gas, agua→su última
      // agua). Sin categoría, la última compra cualquiera.
      sales: {
        where: opts.category ? { product: { category: opts.category } } : {},
        orderBy: { saleDate: "desc" },
        take: 1,
        select: { product: { select: { name: true, price: true, imageUrl: true } } },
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
    select: { id: true, name: true, price: true, imageUrl: true },
  });

  const built = await buildAvisoComponentsFor(config, templateName, {
    customerName: customer.name?.trim() || "vecino",
    business: business.name,
    fallbackImageUrl: business.imageUrl,
    messageProduct: customer.sales[0]?.product ?? null,
    products,
  });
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
        whatsappCategory: opts.category ?? "MARKETING",
        intent: opts.intent ?? null,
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
