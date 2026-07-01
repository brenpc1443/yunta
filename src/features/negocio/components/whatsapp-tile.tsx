"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, MessageCircle, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * Tile de WhatsApp en el inicio. Es una función premium (avisos con imágenes):
 * si el negocio no es premium, el tile se ve opaco y al tocarlo abre un diálogo
 * que invita a activar el premium. Si es premium, navega a /whatsapp.
 */
export function WhatsappTile({
  premium,
  className,
}: {
  premium: boolean;
  className: string;
}) {
  const [open, setOpen] = useState(false);

  const inner = (
    <>
      <div className="relative flex size-11 items-center justify-center rounded-2xl bg-brand-orange/10 text-brand-orange">
        <MessageCircle className="size-5" />
        {!premium && (
          <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-foreground/10">
            <Lock className="size-3" />
          </span>
        )}
      </div>
      <span className="text-center text-xs font-medium text-foreground">
        WhatsApp
      </span>
    </>
  );

  if (premium) {
    return (
      <Link href="/whatsapp" className={className}>
        {inner}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${className} opacity-60`}
      >
        {inner}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Función premium</DialogTitle>
            <DialogDescription>
              Enviar avisos con imágenes, carrusel y cupones es parte del estilo
              &ldquo;Aviso con precios y opciones&rdquo;. Actívalo para
              desbloquear WhatsApp.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Ahora no</DialogClose>
            <Button nativeButton={false} render={<Link href="/avisos/estilo" />}>
              <Sparkles />
              Activar premium
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
