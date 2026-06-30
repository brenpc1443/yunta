"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema, registerSchema } from "@/features/auth/schema";

// Estado del formulario para useActionState (mensaje de error a mostrar).
export type AuthFormState = { error?: string };

/** Ingreso con correo + contraseña. */
export async function loginWithPassword(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: "/inicio" });
  } catch (e) {
    // signIn lanza un redirect en éxito; solo capturamos errores de auth.
    if (e instanceof AuthError) {
      return { error: "Correo o contraseña incorrectos." };
    }
    throw e;
  }
  return {};
}

/** Registro: crea Business + User (contraseña hasheada) e inicia sesión. */
export async function registerWithPassword(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    businessName: formData.get("businessName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { businessName, email, password } = parsed.data;

  // ¿Correo ya en uso? (como cuenta de correo o como negocio de Google).
  const [existingUser, existingBusiness] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.business.findUnique({ where: { ownerEmail: email } }),
  ]);
  if (existingUser) {
    return { error: "Ese correo ya tiene una cuenta. Inicia sesión." };
  }
  if (existingBusiness) {
    return { error: "Ese correo ya está registrado con Google. Entra con Google." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Business + User juntos (businessId se enlaza por la relación anidada).
  await prisma.business.create({
    data: {
      name: businessName,
      ownerEmail: email,
      users: { create: { email, passwordHash } },
    },
  });

  try {
    await signIn("credentials", { email, password, redirectTo: "/inicio" });
  } catch (e) {
    if (e instanceof AuthError) {
      return {
        error: "Cuenta creada, pero falló el inicio de sesión. Intenta ingresar.",
      };
    }
    throw e;
  }
  return {};
}
