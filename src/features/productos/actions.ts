"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness, getTenantContext } from "@/features/negocio/api/business";
import type { ActionResult } from "@/lib/action-result";
import { saveUploadedImage } from "@/lib/upload-image";
import { normalizeCategory } from "@/features/productos/categories";
import {
  createProductInput,
  updateProductInput,
  deleteProductInput,
  type CreateProductInput,
  type UpdateProductInput,
} from "@/features/productos/schema";

function refresh() {
  revalidatePath("/productos");
  revalidatePath("/inicio");
  revalidatePath("/whatsapp");
}

/** Sube la imagen de un producto y devuelve su URL en el storage. */
export async function uploadProductImage(formData: FormData) {
  const business = await getCurrentBusiness();
  if (!business) return { ok: false as const, error: "Tu sesión expiró. Vuelve a entrar." };
  return saveUploadedImage(formData.get("file"), business.id);
}

/** Agrega un producto. Precio y cadencia (días) son opcionales. */
export async function createProduct(
  input: CreateProductInput
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const parsed = createProductInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { name, category, price, defaultCycleDays, imageUrl } = parsed.data;

  // Evita duplicados (businessId se inyecta solo).
  const exists = await db.product.findFirst({ where: { name } });
  if (exists) {
    return { ok: false, error: `Ya tienes un producto llamado "${name}".` };
  }

  await db.product.create({
    data: {
      businessId: business.id,
      name,
      category: normalizeCategory(category),
      price,
      defaultCycleDays,
      imageUrl: imageUrl ?? null,
    },
  });

  refresh();
  return { ok: true };
}

/** Edita precio y cadencia de un producto (update granular, scope del tenant). */
export async function updateProduct(
  input: UpdateProductInput
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = updateProductInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { id, category, price, defaultCycleDays, imageUrl } = parsed.data;

  // updateMany por el scope del tenant (no toca productos de otro negocio).
  // imageUrl/category solo se tocan si vinieron en el input (undefined = déjalos).
  await ctx.db.product.updateMany({
    where: { id },
    data: {
      price,
      defaultCycleDays,
      ...(category !== undefined ? { category: normalizeCategory(category) } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    },
  });

  refresh();
  return { ok: true };
}

/** Elimina un producto (el cliente scopeado impide tocar el de otro negocio). */
export async function deleteProduct(
  input: { id: string }
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = deleteProductInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Producto inválido." };

  await ctx.db.product.deleteMany({ where: { id: parsed.data.id } });

  refresh();
  return { ok: true };
}
