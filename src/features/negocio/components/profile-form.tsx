"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { updateBusinessProfile } from "@/features/negocio/actions";

export function ProfileForm({
  initialName,
  initialOwnerName,
}: {
  initialName: string;
  initialOwnerName: string;
}) {
  const [name, setName] = useState(initialName);
  const [ownerName, setOwnerName] = useState(initialOwnerName);
  const [pending, startTransition] = useTransition();

  const dirty =
    name.trim() !== initialName.trim() ||
    ownerName.trim() !== initialOwnerName.trim();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending || !dirty || !name.trim()) return;
    startTransition(async () => {
      const res = await updateBusinessProfile({
        name: name.trim(),
        ownerName: ownerName.trim() || undefined,
      });
      if (res.ok) toast.success("Datos guardados");
      else toast.error(res.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Nombre del negocio</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={60}
          className="h-11"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ownerName">Tu nombre</Label>
        <Input
          id="ownerName"
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
          maxLength={60}
          placeholder="Cómo te llamas"
          className="h-11"
        />
      </div>

      <Button type="submit" disabled={pending || !dirty || !name.trim()} className="w-full">
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}
