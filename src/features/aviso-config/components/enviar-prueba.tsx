"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enviarPrueba } from "@/features/aviso-config/actions";

export function EnviarPrueba({ canSend }: { canSend: boolean }) {
  const [phone, setPhone] = useState("");
  const [pending, start] = useTransition();

  function onSend() {
    start(async () => {
      const res = await enviarPrueba(phone);
      if (res.ok) toast.success("Aviso de prueba enviado");
      else toast.error(res.error);
    });
  }

  return (
    <section className="mt-6">
      <Label className="text-sm font-semibold">Enviar prueba</Label>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Manda el aviso configurado a tu número para verlo. Debe estar registrado
        en Meta (modo prueba).
      </p>
      <div className="mt-2 flex gap-2">
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
          inputMode="numeric"
          placeholder="9XXXXXXXX"
          className="h-11"
        />
        <Button
          type="button"
          disabled={!canSend || pending || phone.length !== 9}
          onClick={onSend}
          className="h-11 shrink-0"
        >
          <Send />
          {pending ? "Enviando…" : "Enviar"}
        </Button>
      </div>
      {!canSend && (
        <p className="mt-1 text-xs text-muted-foreground">
          Conecta WhatsApp para enviar pruebas.
        </p>
      )}
    </section>
  );
}
