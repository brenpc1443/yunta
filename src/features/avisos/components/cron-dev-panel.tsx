"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FlaskConical, PlayCircle, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { runCronManual } from "@/features/avisos/cron-actions";
import type { CronSummary } from "@/lib/reminder-engine";

/**
 * Panel de desarrollo para disparar el motor a mano y verlo funcionar sin Meta.
 * No se renderiza en producción (allí lo mueve el scheduler externo).
 */
export function CronDevPanel() {
  const [pending, startTransition] = useTransition();
  const [last, setLast] = useState<CronSummary | null>(null);

  function run(dryRun: boolean) {
    if (pending) return;
    startTransition(async () => {
      const res = await runCronManual(dryRun);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const s = res.summary;
      setLast(s);
      const hechos = s.dryRun ? s.simulated : s.sent;
      toast.success(
        s.dryRun
          ? `Simulado: ${hechos} aviso(s) de ${s.due} vencido(s) en ${s.businesses} negocio(s).`
          : `Enviados ${hechos} de ${s.due} vencido(s) en ${s.businesses} negocio(s).`
      );
    });
  }

  return (
    <Card size="sm" className="mt-6 border-dashed">
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Wrench className="size-4 text-muted-foreground" />
          <span className="text-xs font-semibold text-foreground">
            Motor de avisos (solo desarrollo)
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Corre el motor a mano para probarlo. En producción se dispara solo, por
          horario.
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(true)}
          >
            <FlaskConical className="size-4" />
            Simular envío
          </Button>
          <Button size="sm" disabled={pending} onClick={() => run(false)}>
            <PlayCircle className="size-4" />
            Enviar ahora
          </Button>
        </div>

        {last && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <dt>Negocios</dt>
              <dd className="font-medium text-foreground">{last.businesses}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Vencidos</dt>
              <dd className="font-medium text-foreground">{last.due}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{last.dryRun ? "Simulados" : "Enviados"}</dt>
              <dd className="font-medium text-foreground">
                {last.dryRun ? last.simulated : last.sent}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Saltados</dt>
              <dd className="font-medium text-foreground">{last.skipped}</dd>
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
