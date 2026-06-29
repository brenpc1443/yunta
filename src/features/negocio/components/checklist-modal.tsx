"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const pending = items.filter((i) => !i.done).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Termina de preparar a Yunta</DialogTitle>
          <DialogDescription>
            {pending === 1 ? "Te falta 1 paso." : `Te faltan ${pending} pasos.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5">
          {items.map(({ done, title, text, href }) => {
            const className = cn(
              "flex items-start gap-3 rounded-2xl p-3.5 ring-1",
              done ? "bg-primary/5 ring-primary/20" : "ring-foreground/10",
              href && "transition-colors hover:ring-primary/40"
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
      </DialogContent>
    </Dialog>
  );
}
