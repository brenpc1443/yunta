"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { productNameSchema } from "@/lib/validation";

/** Agrega un producto al negocio del usuario. El precio es opcional. */
export async function createProduct(formData: FormData) {
  const business = await getCurrentBusiness();
  if (!business) throw new Error("Sin negocio");

  const parsedName = productNameSchema.safeParse(
    String(formData.get("name") ?? "")
  );
  if (!parsedName.success) return;
  const name = parsedName.data;

  const priceRaw = String(formData.get("price") ?? "")
    .trim()
    .replace(",", ".");
  const priceNum = priceRaw ? Number(priceRaw) : NaN;
  const price = Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : null;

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

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.product.deleteMany({
    where: { id, businessId: business.id },
  });

  revalidatePath("/productos");
  revalidatePath("/inicio");
}
