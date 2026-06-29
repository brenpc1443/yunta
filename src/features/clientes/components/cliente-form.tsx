"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PhoneInput } from "@/components/phone-input";
import { peruPhoneSchema } from "@/lib/validation";
import { createCustomer } from "@/features/clientes/actions";

export function ClienteForm() {
  const [name, setName] = useState("");
  const [phoneRest, setPhoneRest] = useState("");
  const [phoneError, setPhoneError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function onSubmit() {
    const result = peruPhoneSchema.safeParse(`9${phoneRest}`);
    if (!result.success) {
      setPhoneError(result.error.issues[0]?.message ?? "Número inválido.");
      return;
    }

    startTransition(async () => {
      const res = await createCustomer({
        phone: result.data,
        name: name.trim() || null,
      });
      if (res.ok) {
        toast.success("Cliente agregado");
        setName("");
        setPhoneRest("");
        setPhoneError(undefined);
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agregar cliente</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="phone">Celular</Label>
            <PhoneInput
              id="phone"
              value={phoneRest}
              onChange={(rest) => {
                setPhoneRest(rest);
                setPhoneError(undefined);
              }}
              invalid={!!phoneError}
            />
            {phoneError && (
              <p className="text-xs text-destructive">{phoneError}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre (opcional)</Label>
            <Input
              id="name"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Doña Rosa"
              className="h-10"
            />
          </div>

          <Button type="submit" size="lg" disabled={pending} className="w-full">
            <Plus />
            {pending ? "Agregando…" : "Agregar cliente"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
