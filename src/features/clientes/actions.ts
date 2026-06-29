"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext } from "@/features/negocio/api/business";
import type { ActionResult } from "@/lib/action-result";
import {
  createCustomerInput,
  updateCustomerInput,
  deleteCustomerInput,
  type CreateCustomerInput,
  type UpdateCustomerInput,
} from "@/features/clientes/schema";

function refresh() {
  revalidatePath("/clientes");
  revalidatePath("/inicio");
}

/** Agrega un cliente. El teléfono (9 dígitos) es su identificador; el nombre es opcional. */
export async function createCustomer(
  input: CreateCustomerInput
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  const { db, business } = ctx;

  const parsed = createCustomerInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { phone, name } = parsed.data;

  // El teléfono es único por negocio (businessId se inyecta solo).
  const exists = await db.customer.findFirst({ where: { phone } });
  if (exists) {
    return { ok: false, error: "Ya tienes un cliente con ese número." };
  }

  await db.customer.create({
    data: { businessId: business.id, phone, name },
  });

  refresh();
  return { ok: true };
}

/** Edita el nombre de un cliente (update granular, scope del tenant). */
export async function updateCustomer(
  input: UpdateCustomerInput
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = updateCustomerInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  await ctx.db.customer.updateMany({
    where: { id: parsed.data.id },
    data: { name: parsed.data.name },
  });

  refresh();
  return { ok: true };
}

/**
 * Elimina un cliente. Por el onDelete: Cascade, también borra sus ventas y
 * avisos. El cliente scopeado impide tocar el de otro negocio.
 */
export async function deleteCustomer(
  input: { id: string }
): Promise<ActionResult> {
  const ctx = await getTenantContext();
  if (!ctx) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = deleteCustomerInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Cliente inválido." };

  await ctx.db.customer.deleteMany({ where: { id: parsed.data.id } });

  refresh();
  return { ok: true };
}
