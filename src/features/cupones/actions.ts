"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import type { ActionResult } from "@/lib/action-result";
import { COUPON_PRICE_PER_CLIENT, couponCampaignCost } from "@/lib/pricing";
import { createCampaignInput, type CreateCampaignInput } from "@/features/cupones/schema";

function parseDay(value: string | undefined): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Crea una campaña de cupón dirigida a los clientes elegidos. Registra la
 * campaña y sus destinatarios (el envío real por WhatsApp lo hará el despacho
 * cuando Meta apruebe; aquí se deja lista/registrada la intención del negocio).
 */
export async function createCampaign(
  input: CreateCampaignInput
): Promise<ActionResult & { campaignId?: string }> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const parsed = createCampaignInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { couponDetail, couponCode, recipientIds, budgetCap } = parsed.data;

  // Solo clientes reales del negocio (scopeado). Evita ids ajenos/inválidos.
  const valid = await db.customer.findMany({
    where: { id: { in: recipientIds } },
    select: { id: true },
  });
  if (valid.length === 0) {
    return { ok: false, error: "Elige al menos un cliente válido." };
  }

  const recipientCount = valid.length;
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
      status: isScheduled ? "SCHEDULED" : "SENT",
      sentAt: isScheduled ? null : new Date(),
      recipients: { create: valid.map((c) => ({ customerId: c.id })) },
    },
    select: { id: true },
  });

  revalidatePath("/whatsapp/cupones");
  return { ok: true, campaignId: campaign.id };
}
