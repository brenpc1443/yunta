"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { updateCustomer, deleteCustomer } from "@/features/clientes/actions";
import { tiempoDesde } from "@/lib/fecha";
import type { ClienteDTO } from "@/features/clientes/schema";

export function ClienteRow({ cliente }: { cliente: ClienteDTO }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();

  const ultima = tiempoDesde(cliente.lastPurchaseAt);

  function onOpenChange(next: boolean) {
    if (next) setName(cliente.name ?? "");
    setOpen(next);
  }

  function onSave() {
    startSave(async () => {
      const res = await updateCustomer({
        id: cliente.id,
        name: name.trim() || null,
      });
      if (res.ok) {
        toast.success("Cambios guardados");
        setOpen(false);
      } else {
        toast.error(res.error);
      }
    });
  }

  function onDelete() {
    startDelete(async () => {
      const res = await deleteCustomer({ id: cliente.id });
      if (res.ok) toast.success("Cliente eliminado");
      else toast.error(res.error);
    });
  }

  return (
    <Card size="sm">
      <CardContent className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {cliente.name || "Sin nombre"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {cliente.phone || "Sin número"}
            {ultima ? ` · compró ${ultima}` : " · sin compras"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label="Editar" />}
            >
              <Pencil />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar cliente</DialogTitle>
                <DialogDescription>
                  {cliente.phone
                    ? `El número ${cliente.phone} no cambia.`
                    : "Edita el nombre. Su número lo agregas al registrar una venta."}
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSave();
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`name-${cliente.id}`}>Nombre</Label>
                  <Input
                    id={`name-${cliente.id}`}
                    value={name}
                    maxLength={60}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Doña Rosa"
                    className="h-10"
                  />
                </div>

                <DialogFooter>
                  <DialogClose render={<Button type="button" variant="outline" />}>
                    Cancelar
                  </DialogClose>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Guardando…" : "Guardar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Eliminar ${cliente.name || cliente.phone || "cliente"}`}
            disabled={deleting}
            onClick={onDelete}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
