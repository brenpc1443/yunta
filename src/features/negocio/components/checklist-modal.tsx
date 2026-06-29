"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, CheckCircle2, Circle, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ChecklistItem = {
  done: boolean;
  title: string;
  text: string;
  href?: string;
};

// Ayuda que aparece encima del home mientras falte configuración.
// Se puede cerrar (queda el home detrás) y reaparece al volver, mientras falte algo.
export function ChecklistModal({ items }: { items: ChecklistItem[] }) {
  const [open, setOpen] = useState(true);

  // Bloquea el scroll del home detrás mientras el modal está abierto.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const pending = items.filter((i) => !i.done).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-foreground/40 p-4">
      <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-foreground">
              Termina de preparar a Yunta
            </h2>
            <p className="text-sm text-muted-foreground">
              {pending === 1 ? "Te falta 1 paso." : `Te faltan ${pending} pasos.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar"
            className="-mr-1 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {items.map(({ done, title, text, href }) => {
            const className = cn(
              "flex items-start gap-3 rounded-2xl border p-3.5",
              done ? "border-primary/20 bg-primary/5" : "border-black/5",
              href && "transition-colors hover:border-primary/40"
            );
            const inner = (
              <>
                {done ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
                ) : (
                  <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground/40" />
                )}
                <div className="flex-1">
                  <p
                    className={cn(
                      "font-medium text-foreground",
                      done && "line-through opacity-70"
                    )}
                  >
                    {title}
                  </p>
                  {!done && (
                    <p className="text-sm leading-snug text-muted-foreground">
                      {text}
                    </p>
                  )}
                </div>
                {href && (
                  <ChevronRight className="mt-0.5 size-5 shrink-0 text-muted-foreground/40" />
                )}
              </>
            );

            // Los items con href son siempre clickeables (aunque estén tachados),
            // para poder volver a entrar (ej. agregar más productos).
            return href ? (
              <Link key={title} href={href} className={className}>
                {inner}
              </Link>
            ) : (
              <div key={title} className={className}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
