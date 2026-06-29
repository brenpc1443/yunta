"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import {
  createProductInput,
  deleteProductInput,
} from "@/features/productos/schema";

/** Agrega un producto al negocio del usuario. El precio es opcional. */
export async function createProduct(formData: FormData) {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Sin negocio");
  const { db, business } = ctx;

  const priceRaw = String(formData.get("price") ?? "")
    .trim()
    .replace(",", ".");
  const priceNum = priceRaw ? Number(priceRaw) : NaN;

  const parsed = createProductInput.safeParse({
    name: String(formData.get("name") ?? ""),
    price: Number.isFinite(priceNum) ? priceNum : null,
  });
  if (!parsed.success) return;
  const { name, price } = parsed.data;

  // Evita duplicados (businessId se inyecta solo).
  const exists = await db.product.findFirst({ where: { name } });
  if (!exists) {
    await db.product.create({ data: { businessId: business.id, name, price } });
  }

  revalidatePath("/productos");
  revalidatePath("/inicio");
}

/** Elimina un producto (el cliente scopeado impide tocar el de otro negocio). */
export async function deleteProduct(formData: FormData) {
  const ctx = await getTenantContext();
  if (!ctx) return;

  const parsed = deleteProductInput.safeParse({
    id: String(formData.get("id") ?? ""),
  });
  if (!parsed.success) return;

  await ctx.db.product.deleteMany({ where: { id: parsed.data.id } });

  revalidatePath("/productos");
  revalidatePath("/inicio");
}
