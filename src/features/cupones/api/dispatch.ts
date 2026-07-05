/**
 * Despacho REAL de una campaña de cupón por WhatsApp.
 *
 * Antes, `createCampaign` marcaba la campaña como `SENT` y la cobraba SIN enviar
 * nada (los destinatarios quedaban `PENDING` para siempre). Esto lo corrige:
 * recorre los destinatarios pendientes, envía la plantilla de cupón a cada uno y
 * fija su estado según el resultado real de Meta. El estado final de la campaña y
 * el cobro los decide el llamador a partir de lo REALMENTE enviado.
 *
 * Usa la plantilla de texto `aviso_cupon_frecuente` (cliente, negocio, beneficio +
 * botón "copiar código"): es la única de cupón sin producto ni imagen, que calza
 * con una promo genérica dirigida. Ver [[yunta-plantillas-piloto]], [[yunta-motor-mensajes]].
 */

import type { TenantDb } from "@/lib/tenant-db";
import { isWhatsappConfigured, sendTemplateComponents, toWaId } from "@/lib/whatsapp";
import { buildSendComponents } from "@/lib/whatsapp-send";

// Plantilla de cupón para campañas (texto + botón de código, sin imagen/producto).
const COUPON_CAMPAIGN_TEMPLATE = "aviso_cupon_frecuente";

export type DispatchResult = { sent: number; failed: number };

/**
 * Envía a los destinatarios `PENDING` de una campaña ya creada y actualiza cada
 * uno a `SENT`/`FAILED`. No toca el estado de la campaña (lo fija el llamador).
 * `campaignId` debe pertenecer al tenant (se carga con el `db` scopeado).
 */
export async function dispatchCampaign(
  db: TenantDb,
  businessName: string,
  campaignId: string
): Promise<DispatchResult> {
  // Sin WhatsApp conectado no sale nada: todo falla (honesto, no se cobra).
  if (!isWhatsappConfigured()) {
    const pend = await db.couponRecipient.findMany({
      where: { campaignId, status: "PENDING" },
      select: { id: true },
    });
    await db.couponRecipient.updateMany({
      where: { campaignId, status: "PENDING" },
      data: { status: "FAILED" },
    });
    return { sent: 0, failed: pend.length };
  }

  const campaign = await db.couponCampaign.findFirst({
    where: { id: campaignId },
    select: { couponDetail: true, couponCode: true },
  });
  if (!campaign) return { sent: 0, failed: 0 };

  const recipients = await db.couponRecipient.findMany({
    where: { campaignId, status: "PENDING" },
    select: { id: true, customer: { select: { phone: true, name: true } } },
  });

  let sent = 0;
  let failed = 0;

  for (const r of recipients) {
    const phone = r.customer.phone;
    const components = phone
      ? buildSendComponents(
          COUPON_CAMPAIGN_TEMPLATE,
          {
            customer: r.customer.name?.trim() || "vecino",
            business: businessName,
            couponDetail: campaign.couponDetail,
            product: "",
            price: "",
            alt: "",
            cards: [],
          },
          { couponCode: campaign.couponCode }
        )
      : null;

    if (!phone || !components) {
      await db.couponRecipient.update({ where: { id: r.id }, data: { status: "FAILED" } });
      failed += 1;
      continue;
    }

    const res = await sendTemplateComponents({
      to: toWaId(phone),
      name: COUPON_CAMPAIGN_TEMPLATE,
      languageCode: "es",
      components,
    });
    await db.couponRecipient.update({
      where: { id: r.id },
      data: { status: res.ok ? "SENT" : "FAILED" },
    });
    if (res.ok) sent += 1;
    else failed += 1;
  }

  return { sent, failed };
}
