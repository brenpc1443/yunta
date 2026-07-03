import { Card, CardContent } from "@/components/ui/card";
import type { AvisoDTO } from "@/features/avisos/schema";
import { tiempoDesde } from "@/lib/fecha";

const fechaCorta = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
});

// Fila informativa (los avisos son automáticos; no hay envío manual por cliente).
export function AvisoRow({ aviso }: { aviso: AvisoDTO }) {
  const ultima = tiempoDesde(aviso.lastPurchaseAt);
  return (
    <Card size="sm">
      <CardContent className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {aviso.name || "Sin nombre"}
          </p>
          <p className="truncate text-sm text-muted-foreground">{aviso.phone || "Sin número"}</p>
          {aviso.productName && (
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {aviso.productName}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          {aviso.estimatedRunoutAt ? (
            <p className="text-sm font-medium text-foreground">
              ~{fechaCorta.format(aviso.estimatedRunoutAt)}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">—</p>
          )}
          {ultima && (
            <p className="text-xs text-muted-foreground">Compró {ultima}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
