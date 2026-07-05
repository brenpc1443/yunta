import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ticket } from "lucide-react";
import type { CampaignDTO } from "@/features/cupones/schema";

function money(n: number): string {
  return `S/ ${n.toFixed(2)}`;
}

function fecha(d: Date): string {
  return new Date(d).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
  });
}

function estadoLabel(
  c: CampaignDTO
): { text: string; variant: "secondary" | "default" | "destructive" } {
  if (c.status === "SCHEDULED") return { text: "Programada", variant: "secondary" };
  if (c.status === "FAILED") return { text: "No enviada", variant: "destructive" };
  if (c.status === "SENDING") return { text: "Enviando", variant: "secondary" };
  return { text: "Enviada", variant: "default" };
}

export function CampaignHistory({ campaigns }: { campaigns: CampaignDTO[] }) {
  if (campaigns.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold text-foreground">Campañas anteriores</h2>
      <ul className="mt-3 space-y-2">
        {campaigns.map((c) => {
          const e = estadoLabel(c);
          return (
            <li key={c.id}>
              <Card size="sm">
                <CardContent className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-orange/10 text-brand-orange">
                    <Ticket className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {c.couponCode} · {c.couponDetail}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.recipientCount}{" "}
                      {c.recipientCount === 1 ? "cliente" : "clientes"} · {money(c.totalCost)}{" "}
                      · {fecha(c.createdAt)}
                    </p>
                  </div>
                  <Badge variant={e.variant} className="shrink-0">
                    {e.text}
                  </Badge>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
