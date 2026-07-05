"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import type { ActionResult } from "@/lib/action-result";
import { isWhatsappConfigured } from "@/lib/whatsapp";
import { COUPON_PRICE_PER_CLIENT, couponCampaignCost } from "@/lib/pricing";
import { dispatchCampaign } from "@/features/cupones/api/dispatch";
import { createCampaignInput, type CreateCampaignInput } from "@/features/cupones/schema";

function parseDay(value: string | undefined): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Crea una campaña de cupón dirigida a los clientes elegidos y —si es de envío
 * inmediato— la DESPACHA de verdad por WhatsApp. El estado (`SENT`/`FAILED`) y el
 * cobro reflejan lo REALMENTE enviado: nunca se marca "enviada" ni se cobra un
 * mensaje que no salió. Las campañas programadas quedan en cola (`SCHEDULED`)
 * hasta su fecha; su despacho lo hará el scheduler (pendiente).
 */
export async function createCampaign(
  input: CreateCampaignInput
): Promise<ActionResult & { campaignId?: string; sent?: number; failed?: number }> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const parsed = createCampaignInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { couponDetail, couponCode, recipientIds, budgetCap } = parsed.data;

  // Solo clientes reales del negocio (scopeado) Y con teléfono: sin número no son
  // contactables, así que no entran a la campaña ni se cobran.
  const valid = await db.customer.findMany({
    where: { id: { in: recipientIds } },
    select: { id: true, phone: true },
  });
  const contactables = valid.filter((c) => c.phone);
  if (contactables.length === 0) {
    return {
      ok: false,
      error: "Ninguno de los clientes elegidos tiene teléfono. Agrega su número para poder enviarles.",
    };
  }

  const recipientCount = contactables.length;
  const totalCost = couponCampaignCost(recipientCount);
  if (budgetCap != null && totalCost > budgetCap) {
    return {
      ok: false,
      error: `Con ${recipientCount} clientes son S/ ${totalCost.toFixed(2)}, sobre tu tope de S/ ${budgetCap.toFixed(2)}. Quita clientes o sube el tope.`,
    };
  }

  const scheduledFor = parseDay(parsed.data.scheduledFor);
  const expiresAt = parseDay(parsed.data.expiresAt);
  const isScheduled = scheduledFor != null && scheduledFor.getTime() > Date.now();

  // Envío inmediato: exige WhatsApp conectado. No creamos una campaña "enviada"
  // que en realidad no puede salir (se puede programar para más tarde).
  if (!isScheduled && !isWhatsappConfigured()) {
    return {
      ok: false,
      error: "Conecta WhatsApp para enviar la campaña ahora, o prográmala para más tarde.",
    };
  }

  // Se crea PENDIENTE de despacho: SCHEDULED si es futura, SENDING si es ahora.
  // El estado SENT/FAILED lo fija el despacho real, no la creación.
  const campaign = await db.couponCampaign.create({
    data: {
      businessId: business.id,
      couponDetail,
      couponCode,
      expiresAt,
      scheduledFor: isScheduled ? scheduledFor : null,
      budgetCap: budgetCap ?? null,
      costPerClient: COUPON_PRICE_PER_CLIENT,
      recipientCount,
      totalCost,
      status: isScheduled ? "SCHEDULED" : "SENDING",
      sentAt: null,
      recipients: { create: contactables.map((c) => ({ customerId: c.id })) },
    },
    select: { id: true },
  });

  // Programada: queda en cola; el scheduler la despachará cuando llegue la fecha.
  if (isScheduled) {
    revalidatePath("/whatsapp/cupones");
    return { ok: true, campaignId: campaign.id };
  }

  // Envío inmediato REAL por WhatsApp.
  const { sent, failed } = await dispatchCampaign(db, business.name, campaign.id);

  // Estado y cobro según lo REALMENTE enviado (lo que falló no se cobra).
  await db.couponCampaign.update({
    where: { id: campaign.id },
    data: {
      status: sent > 0 ? "SENT" : "FAILED",
      sentAt: sent > 0 ? new Date() : null,
      recipientCount: sent,
      totalCost: couponCampaignCost(sent),
    },
  });

  revalidatePath("/whatsapp/cupones");

  if (sent === 0) {
    return {
      ok: false,
      error: "No se pudo enviar la campaña. Revisa la conexión de WhatsApp e inténtalo de nuevo.",
      campaignId: campaign.id,
    };
  }
  return { ok: true, campaignId: campaign.id, sent, failed };
}
