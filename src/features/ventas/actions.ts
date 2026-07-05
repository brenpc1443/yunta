"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import { createSaleInput, type CreateSaleInput } from "@/features/ventas/schema";
import {
  computeAvgCycleDays,
  computeNextReminderAt,
  latestDate,
  resolveCycleDays,
} from "@/lib/cadence";

/**
 * Registra una venta. El cliente puede ser existente (customerId) o nuevo
 * (newCustomer). El producto es opcional (existente o nuevo). Granularidad: día.
 * Todo va por el cliente scopeado (businessId automático).
 */
export async function registrarVenta(input: CreateSaleInput) {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Sin negocio");
  const { business, db } = ctx;

  // Validación de defensa en el servidor (no confiar en el cliente).
  const data = createSaleInput.parse(input);

  // --- Cliente ---
  let customerId = data.customerId;
  if (!customerId && data.newCustomer?.phone) {
    const phone = data.newCustomer.phone.trim();
    const name = data.newCustomer.name?.trim() || null;
    const customer = await db.customer.upsert({
      where: { businessId_phone: { businessId: business.id, phone } },
      update: name ? { name } : {},
      create: { businessId: business.id, phone, name },
    });
    customerId = customer.id;
  }
  if (!customerId) throw new Error("Falta el cliente");

  // --- Producto (opcional) ---
  let productId = data.productId || undefined;
  if (!productId && data.newProductName?.trim()) {
    const name = data.newProductName.trim();
    const existing = await db.product.findFirst({ where: { name } });
    productId =
      existing?.id ??
      (await db.product.create({ data: { businessId: business.id, name } }))
        .id;
  }

  // --- Fecha (solo el día) ---
  const saleDate = new Date(`${data.saleDate}T12:00:00`);

  await db.sale.create({
    data: {
      businessId: business.id,
      customerId,
      productId: productId ?? null,
      saleDate,
      amount: data.amount ?? null,
    },
  });

  // --- Recalcular la cadencia del cliente (motor de avisos) ---
  // Mantenimiento incremental: en cada venta recomputamos avgCycleDays y
  // nextReminderAt para no depender de un cron en el MVP.
  const sales = await db.sale.findMany({
    where: { customerId },
    select: { saleDate: true },
  });
  const saleDates = sales.map((s) => s.saleDate);
  const avgCycleDays = computeAvgCycleDays(saleDates);
  // Anclar a la ÚLTIMA compra real (no a la venta recién ingresada, que puede ser
  // retro-fechada: al corregir un olvido o importar un histórico desordenado).
  const lastPurchaseAt = latestDate(saleDates) ?? saleDate;

  // Default del producto recién vendido (si la venta lleva producto).
  let productDefaultCycleDays: number | null = null;
  if (productId) {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { defaultCycleDays: true },
    });
    productDefaultCycleDays = product?.defaultCycleDays ?? null;
  }

  const cycleDays = resolveCycleDays(avgCycleDays, productDefaultCycleDays);
  const nextReminderAt = computeNextReminderAt(
    lastPurchaseAt,
    cycleDays,
    business.reminderLeadDays
  );

  await db.customer.update({
    where: { id: customerId },
    data: { lastPurchaseAt, avgCycleDays, nextReminderAt },
  });

  // --- Cadencia POR PRODUCTO (motor de mensajes) ---
  // Gas y agua tienen ritmos distintos para el MISMO cliente, así que además de
  // la cadencia del cliente aprendemos y agendamos una por (cliente × producto).
  if (productId) {
    const productSales = await db.sale.findMany({
      where: { customerId, productId },
      select: { saleDate: true },
    });
    const productSaleDates = productSales.map((s) => s.saleDate);
    const productAvg = computeAvgCycleDays(productSaleDates);
    const productCycle = resolveCycleDays(productAvg, productDefaultCycleDays);
    const lastProductPurchaseAt = latestDate(productSaleDates) ?? saleDate;
    const productNext = computeNextReminderAt(
      lastProductPurchaseAt,
      productCycle,
      business.reminderLeadDays
    );
    await db.productCadence.upsert({
      where: { customerId_productId: { customerId, productId } },
      update: {
        avgCycleDays: productAvg,
        lastPurchaseAt: lastProductPurchaseAt,
        nextReminderAt: productNext,
      },
      create: {
        businessId: business.id,
        customerId,
        productId,
        avgCycleDays: productAvg,
        lastPurchaseAt: lastProductPurchaseAt,
        nextReminderAt: productNext,
      },
    });
  }

  revalidatePath("/inicio");
  revalidatePath("/ventas/nueva");
  return { ok: true as const };
}
