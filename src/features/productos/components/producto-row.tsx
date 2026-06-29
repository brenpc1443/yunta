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
import { updateProduct, deleteProduct } from "@/features/productos/actions";
import { parseMoney, parseDays } from "@/features/productos/parse";
import type { ProductDTO } from "@/features/productos/schema";

export function ProductoRow({ product }: { product: ProductDTO }) {
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState("");
  const [cycle, setCycle] = useState("");
  const [priceErr, setPriceErr] = useState<string>();
  const [cycleErr, setCycleErr] = useState<string>();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();

  const resumen = [
    product.price != null ? `S/ ${product.price.toFixed(2)}` : "Sin precio",
    product.defaultCycleDays != null
      ? `cada ${product.defaultCycleDays} días`
      : "sin cadencia",
  ].join(" · ");

  // Al abrir el diálogo, precarga los valores actuales.
  function onOpenChange(next: boolean) {
    if (next) {
      setPrice(product.price?.toString() ?? "");
      setCycle(product.defaultCycleDays?.toString() ?? "");
      setPriceErr(undefined);
      setCycleErr(undefined);
    }
    setOpen(next);
  }

  function onSave() {
    const p = parseMoney(price);
    const c = parseDays(cycle);
    setPriceErr(p.error);
    setCycleErr(c.error);
    if (p.error || c.error) return;

    startSave(async () => {
      const res = await updateProduct({
        id: product.id,
        price: p.value,
        defaultCycleDays: c.value,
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
      const res = await deleteProduct({ id: product.id });
      if (res.ok) toast.success(`"${product.name}" eliminado`);
      else toast.error(res.error);
    });
  }

  return (
    <Card size="sm">
      <CardContent className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{product.name}</p>
          <p className="truncate text-xs text-muted-foreground">{resumen}</p>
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
                <DialogTitle>Editar {product.name}</DialogTitle>
                <DialogDescription>
                  Ajusta el precio y cada cuántos días se vuelve a necesitar.
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSave();
                }}
                className="grid grid-cols-2 gap-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`price-${product.id}`}>Precio (S/)</Label>
                  <Input
                    id={`price-${product.id}`}
                    value={price}
                    inputMode="decimal"
                    onChange={(e) => {
                      setPrice(e.target.value);
                      setPriceErr(parseMoney(e.target.value).error);
                    }}
                    aria-invalid={!!priceErr}
                    placeholder="Opcional"
                    className="h-10"
                  />
                  {priceErr && (
                    <p className="text-xs text-destructive">{priceErr}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`cycle-${product.id}`}>Dura (días)</Label>
                  <Input
                    id={`cycle-${product.id}`}
                    value={cycle}
                    inputMode="numeric"
                    onChange={(e) => {
                      setCycle(e.target.value);
                      setCycleErr(parseDays(e.target.value).error);
                    }}
                    aria-invalid={!!cycleErr}
                    placeholder="Opcional"
                    className="h-10"
                  />
                  {cycleErr && (
                    <p className="text-xs text-destructive">{cycleErr}</p>
                  )}
                </div>

                <DialogFooter className="col-span-2">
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
            aria-label={`Eliminar ${product.name}`}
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
