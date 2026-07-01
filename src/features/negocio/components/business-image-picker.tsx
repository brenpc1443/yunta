"use client";

import { useRef, useState, useTransition } from "react";
import NextImage from "next/image";
import { toast } from "sonner";
import { ImagePlus, Loader2, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadBusinessImage, setBusinessImage } from "@/features/negocio/actions";

/**
 * Imagen del negocio (logo/foto). Es la imagen POR DEFECTO de los avisos: si un
 * producto no tiene la suya, se usa esta. Sube y guarda al instante.
 */
export function BusinessImagePicker({ initial }: { initial: string | null }) {
  const [url, setUrl] = useState<string | null>(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function persist(next: string | null) {
    const prev = url;
    setUrl(next);
    startTransition(async () => {
      const res = await setBusinessImage({ imageUrl: next });
      if (res.ok) toast.success(next ? "Imagen del negocio guardada" : "Imagen quitada");
      else {
        setUrl(prev);
        toast.error(res.error);
      }
    });
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      const res = await uploadBusinessImage(fd);
      if (res.ok) persist(res.url);
      else toast.error(res.error);
    });
    e.target.value = "";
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

      {url ? (
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-foreground/10">
          <NextImage
            src={url}
            alt="Imagen del negocio"
            fill
            sizes="64px"
            unoptimized
            className="object-cover"
          />
          <button
            type="button"
            onClick={() => persist(null)}
            aria-label="Quitar imagen del negocio"
            className="absolute right-0 top-0 rounded-bl-md bg-black/60 p-0.5 text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground ring-1 ring-foreground/10">
          <Store className="size-5" />
        </div>
      )}

      <div className="min-w-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Guardando…
            </>
          ) : (
            <>
              <ImagePlus className="size-4" />
              {url ? "Cambiar imagen" : "Subir imagen"}
            </>
          )}
        </Button>
        <p className="mt-1 text-xs text-muted-foreground">
          Se usa por defecto en tus avisos.
        </p>
      </div>
    </div>
  );
}
