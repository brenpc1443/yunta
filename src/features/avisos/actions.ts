"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import { startOfDay } from "@/lib/cadence";
import { isWhatsappConfigured, sendTemplate, toWaId } from "@/lib/whatsapp";
import { buildAviso, type AvisoMode } from "@/lib/whatsapp-templates";
import {
  enviarAvisoInput,
  type EnviarAvisoInput,
  type EnviarAvisoResult,
} from "@/features/avisos/schema";

function formatPrice(price: number): string {
  return `S/ ${price.toFixed(2)}`;
}

/**
 * Envía el aviso de valor a un cliente por WhatsApp.
 *
 * - Idempotente: un solo Reminder por cliente y día (no reenvía si ya se mandó).
 * - Multi-tenant: todo va scopeado por el negocio de la sesión (tenantDb).
 * - Usa la plantilla según `business.avisoMode` (MARKETING recomendado / UTILITY).
 */
export async function enviarAviso(
  input: EnviarAvisoInput
): Promise<EnviarAvisoResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const parsed = enviarAvisoInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Cliente inválido." };
  const { customerId } = parsed.data;

  if (!isWhatsappConfigured()) {
    return { ok: false, error: "Conecta WhatsApp para enviar avisos." };
  }

  // Cliente + su última compra (de ahí salen producto y precio). businessId se inyecta.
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

  const mode: AvisoMode = business.avisoMode === "UTILITY" ? "UTILITY" : "MARKETING";
  const product = customer.sales[0]?.product ?? null;

  const built = buildAviso(mode, {
    customerName: customer.name?.trim() || "vecino",
    businessName: business.name,
    productName: product?.name ?? null,
    priceLabel: product?.price != null ? formatPrice(product.price) : null,
  });
  if (!built.ok) return { ok: false, error: built.error };

  // Idempotencia: un aviso por cliente y día (scheduledFor = hoy a las 00:00).
  const today = startOfDay(new Date());
  const existing = await db.reminder.findFirst({
    where: { customerId, scheduledFor: today },
  });
  if (existing?.status === "SENT") {
    return { ok: true, already: true };
  }

  const reminder =
    existing ??
    (await db.reminder.create({
      data: {
        businessId: business.id,
        customerId,
        scheduledFor: today,
        status: "SCHEDULED",
        whatsappCategory: built.category,
        messageText: built.messageText,
      },
    }));

  const sent = await sendTemplate({
    to: toWaId(customer.phone),
    name: built.template.name,
    languageCode: built.template.languageCode,
    bodyParams: built.bodyParams,
  });

  await db.reminder.updateMany({
    where: { id: reminder.id },
    data: sent.ok
      ? {
          status: "SENT",
          sentAt: new Date(),
          whatsappMessageId: sent.messageId,
          messageText: built.messageText,
          whatsappCategory: built.category,
        }
      : { status: "FAILED" },
  });

  revalidatePath("/avisos");
  revalidatePath("/inicio");

  if (!sent.ok) return { ok: false, error: `No se pudo enviar: ${sent.error}` };
  return { ok: true };
}
