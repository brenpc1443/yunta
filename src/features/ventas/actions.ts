"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { createSaleInput, type CreateSaleInput } from "@/features/ventas/schema";

/**
 * Registra una venta. El cliente puede ser existente (customerId) o nuevo
 * (newCustomer). El producto es opcional (existente o nuevo). Granularidad: día.
 */
export async function registrarVenta(input: CreateSaleInput) {
  const business = await getCurrentBusiness();
  if (!business) throw new Error("Sin negocio");

  // Validación de defensa en el servidor (no confiar en el cliente).
  const data = createSaleInput.parse(input);

  // --- Cliente ---
  let customerId = data.customerId;
  if (!customerId && data.newCustomer?.phone) {
    const phone = data.newCustomer.phone.trim();
    const name = data.newCustomer.name?.trim() || null;
    const customer = await prisma.customer.upsert({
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
    const existing = await prisma.product.findFirst({
      where: { businessId: business.id, name },
    });
    productId =
      existing?.id ??
      (
        await prisma.product.create({
          data: { businessId: business.id, name },
        })
      ).id;
  }

  // --- Fecha (solo el día) ---
  const saleDate = new Date(`${data.saleDate}T12:00:00`);

  await prisma.sale.create({
    data: {
      businessId: business.id,
      customerId,
      productId: productId ?? null,
      saleDate,
      amount: data.amount ?? null,
    },
  });

  // Actualiza el "última compra" del cliente (útil para la cadencia).
  await prisma.customer.update({
    where: { id: customerId },
    data: { lastPurchaseAt: saleDate },
  });

  revalidatePath("/inicio");
  revalidatePath("/ventas/nueva");
  return { ok: true as const };
}
