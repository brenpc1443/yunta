"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createBusinessInput } from "@/features/negocio/schema";

/**
 * Crea (o renombra) el negocio del usuario autenticado.
 * El correo de Google es la identidad: un correo = un negocio.
 */
export async function createBusiness(formData: FormData) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) throw new Error("No autenticado");

  const parsed = createBusinessInput.safeParse({
    name: String(formData.get("name") ?? ""),
  });
  if (!parsed.success) return;
  const name = parsed.data.name;

  await prisma.business.upsert({
    where: { ownerEmail: email },
    update: { name },
    create: {
      ownerEmail: email,
      name,
      ownerName: session.user?.name ?? null,
    },
  });

  revalidatePath("/inicio");
}
