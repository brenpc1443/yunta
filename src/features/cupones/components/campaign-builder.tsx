"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Search, Sparkles, Ticket, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WaChat, WaBubble, WaCoupon } from "@/components/wa-preview";
import { createCampaign } from "@/features/cupones/actions";
import type { CouponClientDTO } from "@/features/cupones/schema";

const GOLD = "#C9A227";
// Recompra estimada (referencial) para el gráfico de impacto.
const RECOMPRA = { sin: 40, con: 65 };

export function CampaignBuilder({
  negocio,
  clients,
  pricePerClient,
  recommendedTop,
}: {
  negocio: string;
  clients: CouponClientDTO[];
  pricePerClient: number;
  recommendedTop: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const recommendedIds = useMemo(
    () => new Set(clients.slice(0, recommendedTop).map((c) => c.id)),
    [clients, recommendedTop]
  );

  const [detail, setDetail] = useState("");
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(recommendedIds));
  const [search, setSearch] = useState("");
  const [budget, setBudget] = useState("");
  const [scheduleMode, setScheduleMode] = useState<"now" | "date">("now");
  const [scheduledDate, setScheduledDate] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) => (c.name ?? "").toLowerCase().includes(q) || (c.phone ?? "").includes(q)
    );
  }, [clients, search]);

  const count = selected.size;
  const total = count * pricePerClient;
  const budgetNum = budget.trim() ? Number(budget.replace(",", ".")) : null;
  const overBudget = budgetNum != null && !Number.isNaN(budgetNum) && total > budgetNum;
  const ready =
    detail.trim().length > 0 &&
    code.trim().length > 0 &&
    count > 0 &&
    !overBudget &&
    (scheduleMode === "now" || scheduledDate.length > 0);

  function toggle(id: string) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const selectAll = () => setSelected(new Set(clients.map((c) => c.id)));
  const selectRecommended = () => setSelected(new Set(recommendedIds));
  const clearAll = () => setSelected(new Set());

  function submit() {
    if (pending || !ready) return;
    startTransition(async () => {
      const res = await createCampaign({
        couponDetail: detail.trim(),
        couponCode: code.trim(),
        recipientIds: [...selected],
        expiresAt: expiresAt || undefined,
        scheduledFor: scheduleMode === "date" ? scheduledDate : undefined,
        budgetCap: budgetNum && !Number.isNaN(budgetNum) ? budgetNum : undefined,
      });
      if (res.ok) {
        if (scheduleMode === "date") {
          toast.success("Campaña programada");
        } else {
          const sent = res.sent ?? count;
          toast.success(`Campaña enviada a ${sent} ${sent === 1 ? "cliente" : "clientes"}`);
          if (res.failed) {
            toast.warning(
              `${res.failed} no se ${res.failed === 1 ? "pudo" : "pudieron"} enviar`
            );
          }
        }
        setDetail("");
        setCode("");
        setExpiresAt("");
        setBudget("");
        setScheduledDate("");
        setScheduleMode("now");
        setSelected(new Set(recommendedIds));
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* 1. El cupón */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Ticket className="size-4" style={{ color: GOLD }} /> Tu cupón
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="detail">Beneficio</Label>
          <Input
            id="detail"
            value={detail}
            maxLength={60}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Ej. 10% de descuento / un balón gratis"
            className="h-11"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="code">Código</Label>
            <Input
              id="code"
              value={code}
              maxLength={20}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="GAS10"
              className="h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expiresAt">Vence (opcional)</Label>
            <Input
              id="expiresAt"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-11"
            />
          </div>
        </div>

        {/* Preview del mensaje del cupón (ejemplo con un cliente) */}
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Así le llegará al cliente</p>
          <WaChat>
            <WaBubble sender={negocio}>
              Hola Rosa, de parte de {negocio}: {detail.trim() || "tu beneficio"}. Muestra este
              código al pedir.
              <WaCoupon code={code.trim() || "GAS10"} />
            </WaBubble>
          </WaChat>
        </div>
      </section>

      {/* 2. Destinatarios */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Users className="size-4 text-primary" /> A quién ({count})
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Te recomendamos tus {recommendedTop} clientes que más te compran —
          suelen ser los que más vuelven.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={selectRecommended}>
            <Sparkles className="size-4" /> Recomendados
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={selectAll}>
            Todos ({clients.length})
          </Button>
          {count > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
              Quitar todos
            </Button>
          )}
        </div>

        <div className="flex h-10 items-center gap-2 rounded-lg bg-background px-3 ring-1 ring-input">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente"
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <ul className="space-y-1.5">
          {filtered.length === 0 && (
            <li className="py-4 text-center text-sm text-muted-foreground">
              No hay clientes. Registra ventas primero.
            </li>
          )}
          {filtered.map((c) => {
            const on = selected.has(c.id);
            const rec = recommendedIds.has(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-all ${
                    on ? "bg-primary/10 ring-2 ring-primary" : "bg-card ring-1 ring-foreground/10"
                  }`}
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-md ${
                      on ? "bg-primary text-primary-foreground" : "ring-1 ring-foreground/20"
                    }`}
                  >
                    {on && <Check className="size-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {c.name || c.phone || "Sin número"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {c.salesCount} {c.salesCount === 1 ? "compra" : "compras"}
                    </span>
                  </span>
                  {rec && (
                    <Badge variant="secondary" className="shrink-0">
                      Recomendado
                    </Badge>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. Presupuesto (opcional) */}
      <section className="space-y-1.5">
        <Label htmlFor="budget">Tope de gasto (opcional)</Label>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">S/</span>
          <Input
            id="budget"
            value={budget}
            inputMode="decimal"
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Sin tope"
            className="h-11"
          />
        </div>
        {overBudget && (
          <p className="text-xs text-destructive">
            {count} clientes cuestan {money(total)}, sobre tu tope. Quita clientes
            o sube el tope.
          </p>
        )}
      </section>

      {/* 4. Cuándo */}
      <section className="space-y-2">
        <Label>Cuándo</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setScheduleMode("now")}
            className={`rounded-lg px-3 py-2 text-sm transition-all ${
              scheduleMode === "now"
                ? "bg-primary/10 ring-2 ring-primary"
                : "bg-card ring-1 ring-foreground/10"
            }`}
          >
            Enviar ahora
          </button>
          <button
            type="button"
            onClick={() => setScheduleMode("date")}
            className={`rounded-lg px-3 py-2 text-sm transition-all ${
              scheduleMode === "date"
                ? "bg-primary/10 ring-2 ring-primary"
                : "bg-card ring-1 ring-foreground/10"
            }`}
          >
            Programar
          </button>
        </div>
        {scheduleMode === "date" && (
          <Input
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="h-11"
          />
        )}
      </section>

      {/* 5. Impacto estimado */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">Impacto estimado</h2>
        <ImpactBars />
        <p className="text-[11px] leading-snug text-muted-foreground">
          Cifras referenciales de recompra tras un cupón. Tú defines la promo;
          Yunta la envía por WhatsApp a los clientes elegidos.
        </p>
      </section>

      {/* 6. Resumen + acción */}
      <Card>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                {count} {count === 1 ? "cliente" : "clientes"} · {money(pricePerClient)} c/u
              </p>
              <p className="text-2xl font-bold text-foreground">{money(total)}</p>
            </div>
            <Ticket className="size-8" style={{ color: GOLD }} />
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={pending || !ready}
            onClick={submit}
          >
            {pending
              ? "Enviando…"
              : scheduleMode === "date"
                ? `Programar para ${count}`
                : `Enviar a ${count} · ${money(total)}`}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            Para {negocio}. Solo se cobra por los clientes que elijas.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function money(n: number): string {
  return `S/ ${n.toFixed(2)}`;
}

function ImpactBars() {
  const rows = [
    { label: "Sin cupón", value: RECOMPRA.sin, color: "var(--muted-foreground)", op: 0.5 },
    { label: "Con cupón", value: RECOMPRA.con, color: GOLD, op: 1 },
  ];
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-xs text-muted-foreground">{r.label}</span>
          <div className="h-4 flex-1 overflow-hidden rounded-full bg-foreground/5">
            <div
              className="h-full rounded-full"
              style={{ width: `${r.value}%`, backgroundColor: r.color, opacity: r.op }}
            />
          </div>
          <span className="w-9 shrink-0 text-right text-xs font-medium text-foreground">
            {r.value}%
          </span>
        </div>
      ))}
    </div>
  );
}
