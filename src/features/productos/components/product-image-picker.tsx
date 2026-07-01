"use client";

import { useRef, useTransition } from "react";
import NextImage from "next/image";
import { toast } from "sonner";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadProductImage } from "@/features/productos/actions";

/**
 * Selector de imagen de un producto (opcional). Sube el archivo al storage y
 * reporta la URL al padre. `null` = sin imagen. Compartido por alta y edición.
 */
export function ProductImagePicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      const res = await uploadProductImage(fd);
      if (res.ok) onChange(res.url);
      else toast.error(res.error);
    });
    e.target.value = ""; // permite re-subir el mismo archivo
  }

  return (
    <div className="flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={onFile}
      />

      {value ? (
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-foreground/10">
          <NextImage
            src={value}
            alt="Imagen del producto"
            fill
            sizes="64px"
            unoptimized
            className="object-cover"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Quitar imagen"
            className="absolute right-0 top-0 rounded-bl-md bg-black/60 p-0.5 text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground ring-1 ring-foreground/10">
          <ImagePlus className="size-5" />
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Subiendo…
          </>
        ) : value ? (
          "Cambiar imagen"
        ) : (
          "Agregar imagen"
        )}
      </Button>
    </div>
  );
}
