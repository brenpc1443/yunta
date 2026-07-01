"use server";

import { randomBytes } from "crypto";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { auth, signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/lib/action-result";
import { getResetDelivery } from "@/lib/password-reset-delivery";
import { hashToken } from "@/features/auth/api/reset-token";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  requestResetSchema,
  resetPasswordSchema,
  type ChangePasswordInput,
} from "@/features/auth/schema";

// Estado del formulario para useActionState (mensaje de error a mostrar).
export type AuthFormState = { error?: string };

// Minutos que dura válido el enlace de recuperación.
const RESET_TTL_MINUTES = 30;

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

/* ---------- Recuperar contraseña (flujo "olvidé") ---------- */

// `sent` = se procesó la solicitud (siempre, exista o no el correo: anti-enumeración).
// `devUrl` = enlace mostrado solo en desarrollo (aún sin proveedor de correo).
export type RequestResetState = { error?: string; sent?: boolean; devUrl?: string };

/** Paso 1: genera un token de un solo uso y "envía" el enlace de recuperación. */
export async function requestPasswordReset(
  _prev: RequestResetState,
  formData: FormData
): Promise<RequestResetState> {
  const parsed = requestResetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Correo inválido." };
  }
  const { email } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });

  // Anti-enumeración: la respuesta es idéntica exista o no la cuenta.
  if (!user) return { sent: true };

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60_000);
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt },
  });

  const base = process.env.AUTH_URL ?? "http://localhost:3005";
  const resetUrl = `${base}/recuperar/${token}`;
  const { devUrl } = await getResetDelivery().send({ email, resetUrl });

  const state: RequestResetState = { sent: true };
  // El enlace solo se expone en desarrollo (en prod lo entrega el correo).
  if (process.env.NODE_ENV !== "production" && devUrl) state.devUrl = devUrl;
  return state;
}

/** Paso 2: valida el token del enlace, fija la nueva contraseña e inicia sesión. */
export async function resetPassword(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const token = String(formData.get("token") ?? "");
  const parsed = resetPasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Contraseña inválida." };
  }

  const row = token
    ? await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: true },
      })
    : null;

  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return { error: "El enlace no es válido o ya venció. Pide uno nuevo." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  // Fija la clave e invalida TODOS los tokens sin usar del usuario (incluido este).
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.updateMany({
      where: { userId: row.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);

  try {
    await signIn("credentials", {
      email: row.user.email,
      password: parsed.data.password,
      redirectTo: "/inicio",
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Contraseña cambiada. Ahora inicia sesión." };
    }
    throw e;
  }
  return {};
}

/* ---------- Cambiar contraseña (con sesión iniciada) ---------- */

/** Cambia la contraseña del usuario en sesión (verifica la actual primero). */
export async function changePassword(
  input: ChangePasswordInput
): Promise<ActionResult> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { ok: false, error: "Tu cuenta entra con Google; no usa contraseña." };
  }

  const ok = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!ok) return { ok: false, error: "La contraseña actual no es correcta." };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  return { ok: true };
}
