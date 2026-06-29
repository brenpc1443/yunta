"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import {
  createProductInput,
  deleteProductInput,
  setProductCycleInput,
} from "@/features/productos/schema";

/** Lee un campo numérico opcional del FormData; vacío -> null. */
function readOptionalNumber(formData: FormData, key: string): number | null {
  const raw = String(formData.get(key) ?? "")
    .trim()
    .replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Agrega un producto. Precio y cadencia (días) son opcionales. */
export async function createProduct(formData: FormData) {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Sin negocio");
  const { db, business } = ctx;

  const parsed = createProductInput.safeParse({
    name: String(formData.get("name") ?? ""),
    price: readOptionalNumber(formData, "price"),
    defaultCycleDays: readOptionalNumber(formData, "defaultCycleDays"),
  });
  if (!parsed.success) return;
  const { name, price, defaultCycleDays } = parsed.data;

  // Evita duplicados (businessId se inyecta solo).
  const exists = await db.product.findFirst({ where: { name } });
  if (!exists) {
    await db.product.create({
      data: { businessId: business.id, name, price, defaultCycleDays },
    });
  }

  revalidatePath("/productos");
  revalidatePath("/inicio");
}

/**
 * Fija o edita solo la cadencia de un producto (update granular). Útil para los
 * productos creados antes de tener este campo.
 */
export async function setProductCycle(formData: FormData) {
  const ctx = await getTenantContext();
  if (!ctx) return;

  const parsed = setProductCycleInput.safeParse({
    id: String(formData.get("id") ?? ""),
    defaultCycleDays: readOptionalNumber(formData, "defaultCycleDays"),
  });
  if (!parsed.success) return;

  // updateMany por el scope del tenant (no toca productos de otro negocio).
  await ctx.db.product.updateMany({
    where: { id: parsed.data.id },
    data: { defaultCycleDays: parsed.data.defaultCycleDays },
  });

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
