"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createProduct } from "@/features/productos/actions";
import { parseMoney, parseDays } from "@/features/productos/parse";
import { ProductImagePicker } from "@/features/productos/components/product-image-picker";
import { CategoryInput } from "@/features/productos/components/category-input";

type Errors = { name?: string; price?: string; cycle?: string };

export function ProductoForm() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [cycle, setCycle] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();

  // Validación en vivo: el campo se tiñe de rojo apenas el valor es inválido.
  function validateName(v: string) {
    setErrors((e) => ({ ...e, name: v.trim() ? undefined : "Escribe el nombre." }));
  }
  function validatePrice(v: string) {
    setErrors((e) => ({ ...e, price: parseMoney(v).error }));
  }
  function validateCycle(v: string) {
    setErrors((e) => ({ ...e, cycle: parseDays(v).error }));
  }

  function onSubmit() {
    const trimmedName = name.trim();
    const p = parseMoney(price);
    const c = parseDays(cycle);
    const next: Errors = {
      name: trimmedName ? undefined : "Escribe el nombre.",
      price: p.error,
      cycle: c.error,
    };
    setErrors(next);
    if (next.name || next.price || next.cycle) return;

    startTransition(async () => {
      const res = await createProduct({
        name: trimmedName,
        category: category.trim() || null,
        price: p.value,
        defaultCycleDays: c.value,
        imageUrl,
      });
      if (res.ok) {
        toast.success("Producto agregado");
        setName("");
        setCategory("");
        setPrice("");
        setCycle("");
        setImageUrl(null);
        setErrors({});
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agregar producto</CardTitle>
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
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              value={name}
              maxLength={60}
              onChange={(e) => {
                setName(e.target.value);
                validateName(e.target.value);
              }}
              aria-invalid={!!errors.name}
              placeholder="Ej. Balón 10kg"
              className="h-10"
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name}</p>
            )}
          </div>

          <CategoryInput id="category" value={category} onChange={setCategory} />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price">Precio (S/)</Label>
              <Input
                id="price"
                value={price}
                inputMode="decimal"
                onChange={(e) => {
                  setPrice(e.target.value);
                  validatePrice(e.target.value);
                }}
                aria-invalid={!!errors.price}
                placeholder="Opcional"
                className="h-10"
              />
              {errors.price && (
                <p className="text-xs text-destructive">{errors.price}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cycle">Dura (días)</Label>
              <Input
                id="cycle"
                value={cycle}
                inputMode="numeric"
                onChange={(e) => {
                  setCycle(e.target.value);
                  validateCycle(e.target.value);
                }}
                aria-invalid={!!errors.cycle}
                placeholder="Opcional"
                className="h-10"
              />
              {errors.cycle && (
                <p className="text-xs text-destructive">{errors.cycle}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Imagen (opcional)</Label>
            <ProductImagePicker value={imageUrl} onChange={setImageUrl} />
            <p className="text-xs text-muted-foreground">
              Se usa en el aviso de WhatsApp de este producto.
            </p>
          </div>

          <Button type="submit" size="lg" disabled={pending} className="w-full">
            <Plus />
            {pending ? "Agregando…" : "Agregar producto"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
