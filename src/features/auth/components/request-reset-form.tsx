"use client";

import { useActionState } from "react";
import { CheckCircle2, FlaskConical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  requestPasswordReset,
  type RequestResetState,
} from "@/features/auth/actions";

export function RequestResetForm() {
  const [state, formAction, pending] = useActionState<RequestResetState, FormData>(
    requestPasswordReset,
    {}
  );

  if (state.sent) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-sm text-foreground">
            Si ese correo tiene una cuenta, te enviamos un enlace para
            restablecer tu contraseña. Revisa tu bandeja.
          </p>
        </div>

        {state.devUrl && (
          <div className="space-y-1.5 rounded-lg border border-dashed p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <FlaskConical className="size-3.5" />
              Modo desarrollo (sin correo configurado)
            </p>
            <a
              href={state.devUrl}
              className="block break-all text-sm font-medium text-primary hover:underline"
            >
              Abrir enlace de recuperación
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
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

      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="h-11 w-full text-base">
        {pending ? "Enviando…" : "Enviar enlace"}
      </Button>
    </form>
  );
}
