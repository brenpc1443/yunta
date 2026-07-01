"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  loginWithPassword,
  registerWithPassword,
  type AuthFormState,
} from "@/features/auth/actions";

export function CredentialsForm({ isNew }: { isNew: boolean }) {
  const action = isNew ? registerWithPassword : loginWithPassword;
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    action,
    {}
  );

  return (
    <form action={formAction} className="space-y-4">
      {isNew && (
        <div className="space-y-1.5">
          <Label htmlFor="businessName">Nombre del negocio</Label>
          <Input
            id="businessName"
            name="businessName"
            required
            maxLength={60}
            placeholder="Ej. Gasería Lima"
            className="h-11"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="email">Correo</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          placeholder="tucorreo@ejemplo.com"
          className="h-11"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Contraseña</Label>
          {!isNew && (
            <Link href="/recuperar" className="text-xs text-primary hover:underline">
              ¿La olvidaste?
            </Link>
          )}
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="••••••••"
          className="h-11"
        />
      </div>

      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="h-11 w-full text-base"
      >
        {pending
          ? isNew
            ? "Creando…"
            : "Ingresando…"
          : isNew
            ? "Crear cuenta"
            : "Ingresar"}
      </Button>
    </form>
  );
}
