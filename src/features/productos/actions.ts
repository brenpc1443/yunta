"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import {
  createProductInput,
  updateProductInput,
  deleteProductInput,
  type CreateProductInput,
  type UpdateProductInput,
} from "@/features/productos/schema";

export type ActionResult = { ok: true } | { ok: false; error: string };

function refresh() {
  revalidatePath("/productos");
  revalidatePath("/inicio");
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
  const { name, price, defaultCycleDays } = parsed.data;

  // Evita duplicados (businessId se inyecta solo).
  const exists = await db.product.findFirst({ where: { name } });
  if (exists) {
    return { ok: false, error: `Ya tienes un producto llamado "${name}".` };
  }

  await db.product.create({
    data: { businessId: business.id, name, price, defaultCycleDays },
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
  const { id, price, defaultCycleDays } = parsed.data;

  // updateMany por el scope del tenant (no toca productos de otro negocio).
  await ctx.db.product.updateMany({
    where: { id },
    data: { price, defaultCycleDays },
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
