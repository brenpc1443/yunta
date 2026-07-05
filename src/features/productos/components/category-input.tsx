"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIAS_SUGERIDAS, displayCategory } from "@/features/productos/categories";

/**
 * Campo de tipo/categoría del producto: texto libre con chips de las categorías
 * más comunes (gas, agua). Al tocar un chip lo pone/quita. La normalización real
 * ocurre en el server; aquí solo comparamos en minúsculas para marcar el activo.
 */
export function CategoryInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const current = value.trim().toLowerCase();

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Tipo (opcional)</Label>
      <Input
        id={id}
        value={value}
        maxLength={30}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej. gas, agua"
        className="h-10"
      />
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIAS_SUGERIDAS.map((c) => {
          const on = current === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => onChange(on ? "" : c)}
              className={`rounded-full px-3 py-1 text-xs transition-colors ${
                on
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {displayCategory(c)}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Agrupa productos parecidos para que Yunta aprenda su ritmo más rápido.
      </p>
    </div>
  );
}
