"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  actNotification,
  dismissNotification,
} from "@/features/notificaciones/actions";
import type { NotificationDTO } from "@/features/notificaciones/api/notifications";

/**
 * Campana del inicio: muestra las notificaciones pendientes del dueño (hoy,
 * win-back). Humano en el bucle: el dueño decide ofrecer el descuento o descartar.
 */
export function NotificationsBell({
  notifications,
}: {
  notifications: NotificationDTO[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const count = notifications.length;

  function ofrecer(id: string) {
    startTransition(async () => {
      await actNotification({ id });
      setOpen(false);
      router.push("/whatsapp/cupones");
    });
  }

  function descartar(id: string) {
    startTransition(async () => {
      await dismissNotification({ id });
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={`Notificaciones${count > 0 ? ` (${count})` : ""}`}
            className="relative size-10 rounded-full"
          />
        }
      >
        <Bell />
        {count > 0 && (
          <Badge className="absolute -right-1 -top-1 px-1.5">
            {count > 99 ? "99+" : count}
          </Badge>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Notificaciones</DialogTitle>
        </DialogHeader>

        {count === 0 ? (
          <p className="text-sm text-muted-foreground">
            No tienes notificaciones nuevas.
          </p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-lg bg-card p-3 ring-1 ring-foreground/10"
              >
                <p className="text-sm font-medium text-foreground">{n.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{n.body}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => ofrecer(n.id)}
                  >
                    Ofrecer descuento
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => descartar(n.id)}
                  >
                    Descartar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
