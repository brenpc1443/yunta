"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import { createSaleInput, type CreateSaleInput } from "@/features/ventas/schema";
import {
  cadenceStats,
  computeAvgCycleDays,
  computeNextReminderAt,
  latestDate,
  pooledCycleDays,
  regularityLead,
  resolveCycleDays,
} from "@/lib/cadence";
import { categoryAvgCycleDays } from "@/lib/category-prior";
import { getCategoryPolicy } from "@/lib/category-policy";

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

  // Default y categoría del producto recién vendido (si la venta lleva producto).
  let productDefaultCycleDays: number | null = null;
  let productCategory: string | null = null;
  if (productId) {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { defaultCycleDays: true, category: true },
    });
    productDefaultCycleDays = product?.defaultCycleDays ?? null;
    productCategory = product?.category ?? null;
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

  // --- Cadencia POR CATEGORÍA (motor de mensajes) ---
  // La marca es intercambiable: el cliente pide "gas" aunque cambie de Solgas a
  // Primax. Así que la cadencia se aprende y agenda por CATEGORÍA, juntando TODAS
  // sus compras de esa categoría (todas las marcas suman). Guarda media + desviación.
  if (productId && productCategory) {
    const catSales = await db.sale.findMany({
      where: { customerId, product: { category: productCategory } },
      select: { saleDate: true },
    });
    const catSaleDates = catSales.map((s) => s.saleDate);
    const stats = cadenceStats(catSaleDates);
    // Prior de categoría (arranque en frío): con pocas compras propias, la cadencia
    // hereda el ritmo promedio de la categoría entre los OTROS clientes.
    const categoryPrior = await categoryAvgCycleDays(db, productCategory, {
      excludeCustomerId: customerId,
    });
    const pooled = pooledCycleDays(stats.avgCycleDays, categoryPrior, stats.intervals);
    const lastCatPurchaseAt = latestDate(catSaleDates) ?? saleDate;
    // Fase C: anticipación por categoría (gas avisa antes que agua) + ajuste por
    // regularidad (cliente irregular = desviación alta → se avisa aún antes).
    const baseLead =
      getCategoryPolicy(productCategory).leadDays ?? business.reminderLeadDays;
    const leadDays = regularityLead(baseLead, stats.stdDevDays);
    const catNext = computeNextReminderAt(lastCatPurchaseAt, pooled, leadDays);
    // `avgCycleDays`/`cycleStdDev` guardan el ritmo RAW del cliente (no el pooled),
    // para no retroalimentar el prior sobre sí mismo; el pooled solo agenda.
    await db.categoryCadence.upsert({
      where: { customerId_category: { customerId, category: productCategory } },
      update: {
        avgCycleDays: stats.avgCycleDays,
        cycleStdDev: stats.stdDevDays,
        lastPurchaseAt: lastCatPurchaseAt,
        nextReminderAt: catNext,
      },
      create: {
        businessId: business.id,
        customerId,
        category: productCategory,
        avgCycleDays: stats.avgCycleDays,
        cycleStdDev: stats.stdDevDays,
        lastPurchaseAt: lastCatPurchaseAt,
        nextReminderAt: catNext,
      },
    });
  }

  revalidatePath("/inicio");
  revalidatePath("/ventas/nueva");
  return { ok: true as const };
}
