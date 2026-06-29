"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import {
  createProductInput,
  deleteProductInput,
} from "@/features/productos/schema";

/** Agrega un producto al negocio del usuario. El precio es opcional. */
export async function createProduct(formData: FormData) {
  const business = await getCurrentBusiness();
  if (!business) throw new Error("Sin negocio");

  const priceRaw = String(formData.get("price") ?? "")
    .trim()
    .replace(",", ".");
  const priceNum = priceRaw ? Number(priceRaw) : NaN;

  // Estructuramos y validamos la entrada con el contrato (CreateProductInput).
  const parsed = createProductInput.safeParse({
    name: String(formData.get("name") ?? ""),
    price: Number.isFinite(priceNum) ? priceNum : null,
  });
  if (!parsed.success) return;
  const { name, price } = parsed.data;

  // Evita duplicados (hay @@unique([businessId, name])).
  const exists = await prisma.product.findFirst({
    where: { businessId: business.id, name },
  });
  if (!exists) {
    await prisma.product.create({
      data: { businessId: business.id, name, price },
    });
  }

  revalidatePath("/productos");
  revalidatePath("/inicio");
}

/** Elimina un producto (solo del negocio del propio usuario). */
export async function deleteProduct(formData: FormData) {
  const business = await getCurrentBusiness();
  if (!business) return;

  const parsed = deleteProductInput.safeParse({
    id: String(formData.get("id") ?? ""),
  });
  if (!parsed.success) return;

  await prisma.product.deleteMany({
    where: { id: parsed.data.id, businessId: business.id },
  });

  revalidatePath("/productos");
  revalidatePath("/inicio");
}
