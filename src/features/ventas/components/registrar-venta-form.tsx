"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { registrarVenta } from "@/features/ventas/actions";
import { peruPhoneSchema } from "@/lib/validation";

type Customer = { id: string; phone: string; name: string | null };
type Product = { id: string; name: string; price: number | null };
type Selected = { id?: string; phone: string; name?: string };

export function RegistrarVentaForm({
  customers,
  products,
}: {
  customers: Customer[];
  products: Product[];
}) {
  const router = useRouter();

  // Cliente
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected | null>(null);
  const [adding, setAdding] = useState(false);
  const [phoneRest, setPhoneRest] = useState(""); // los 8 dígitos después del 9
  const [newName, setNewName] = useState("");
  const [phoneError, setPhoneError] = useState<string>();

  // Producto
  const [productId, setProductId] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);
  const [newProductName, setNewProductName] = useState("");

  // Fecha y monto
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState("");

  const [pending, startTransition] = useTransition();

  const filtered = query.trim()
    ? customers.filter(
        (c) =>
          (c.name ?? "").toLowerCase().includes(query.toLowerCase()) ||
          c.phone.includes(query.trim())
      )
    : customers;

  function useNewCustomer() {
    // El número siempre empieza con 9 (prefijo fijo) + 8 dígitos.
    const result = peruPhoneSchema.safeParse(`9${phoneRest}`);
    if (!result.success) {
      setPhoneError(result.error.issues[0]?.message ?? "Número inválido.");
      return;
    }
    setPhoneError(undefined);
    setSelected({ phone: result.data, name: newName.trim() || undefined });
    setAdding(false);
  }

  function submit() {
    if (!selected) {
      toast.error("Elige o agrega un cliente.");
      return;
    }
    startTransition(async () => {
      try {
        await registrarVenta({
          customerId: selected.id,
          newCustomer: selected.id
            ? undefined
            : { phone: selected.phone, name: selected.name },
          productId: productId || undefined,
          newProductName:
            !productId && addingProduct ? newProductName.trim() : undefined,
          saleDate: date,
          amount: amount ? Number(amount.replace(",", ".")) : undefined,
        });
        toast.success("Venta registrada");
        router.push("/inicio");
      } catch {
        toast.error("No se pudo registrar. Intenta de nuevo.");
      }
    });
  }

  return (
    <Card>
      <CardContent className="space-y-6">
        {/* Cliente */}
        <section className="space-y-2">
          <Label>Cliente</Label>

          {selected ? (
            <div className="flex items-center justify-between rounded-lg bg-primary/5 p-3 ring-1 ring-primary/20">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {selected.name || "Sin nombre"}
                </p>
                <p className="text-xs text-muted-foreground">{selected.phone}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelected(null)}
              >
                Cambiar
              </Button>
            </div>
          ) : adding ? (
            <div className="space-y-2">
              {/* Número de celular: el "9" es fijo, se escriben los 8 restantes. */}
              <div
                className={cn(
                  "flex h-10 items-center rounded-lg border border-input bg-transparent text-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
                  phoneError &&
                    "border-destructive ring-[3px] ring-destructive/20"
                )}
              >
                <span className="select-none pl-3 text-muted-foreground">9</span>
                <input
                  value={phoneRest}
                  onChange={(e) => {
                    setPhoneRest(e.target.value.replace(/\D/g, "").slice(0, 8));
                    setPhoneError(undefined);
                  }}
                  aria-invalid={!!phoneError}
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="87 654 321"
                  aria-label="Número de celular"
                  className="h-full w-full min-w-0 rounded-r-lg bg-transparent pl-1 pr-3 outline-none placeholder:text-muted-foreground"
                />
              </div>
              {phoneError && (
                <p className="text-xs text-destructive">{phoneError}</p>
              )}
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre (opcional)"
                className="h-10"
              />
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={useNewCustomer}>
                  Usar este cliente
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAdding(false);
                    setPhoneError(undefined);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex h-10 items-center gap-2 rounded-lg bg-background px-3 ring-1 ring-input">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por nombre o número"
                  className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
              </div>

              {filtered.length > 0 ? (
                <div className="max-h-52 space-y-1.5 overflow-y-auto">
                  {filtered.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setSelected({
                          id: c.id,
                          phone: c.phone,
                          name: c.name ?? undefined,
                        })
                      }
                      className="flex w-full items-center justify-between rounded-lg bg-card p-3 text-left ring-1 ring-foreground/10 transition-colors hover:ring-primary/40"
                    >
                      <span className="truncate text-sm font-medium text-foreground">
                        {c.name || "Sin nombre"}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {c.phone}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay clientes que coincidan. Agrega uno nuevo.
                </p>
              )}

              <Button
                type="button"
                variant="link"
                size="sm"
                className="px-0"
                onClick={() => {
                  setAdding(true);
                  setPhoneError(undefined);
                }}
              >
                <Plus />
                Cliente nuevo
              </Button>
            </>
          )}
        </section>

        {/* Producto */}
        <section className="space-y-2">
          <Label>Producto</Label>
          <div className="flex flex-wrap gap-2">
            {products.map((p) => (
              <Button
                key={p.id}
                type="button"
                variant={productId === p.id ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setProductId(p.id);
                  setAddingProduct(false);
                  // Autorellena el monto con el precio del producto (editable).
                  if (p.price != null) setAmount(String(p.price));
                }}
              >
                {p.name}
              </Button>
            ))}
            <Button
              type="button"
              variant={addingProduct ? "default" : "outline"}
              size="sm"
              className={cn(!addingProduct && "border-dashed")}
              onClick={() => {
                setAddingProduct(true);
                setProductId("");
              }}
            >
              <Plus />
              Nuevo
            </Button>
          </div>
          {addingProduct && (
            <Input
              value={newProductName}
              onChange={(e) => setNewProductName(e.target.value)}
              placeholder="Nombre del producto nuevo"
              className="h-10"
            />
          )}
        </section>

        {/* Fecha y monto */}
        <section className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="date">Fecha</Label>
            <Input
              id="date"
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Monto (opcional)</Label>
            <Input
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="S/"
              className="h-10"
            />
          </div>
        </section>

        <Button
          type="button"
          size="lg"
          onClick={submit}
          disabled={pending}
          className="h-11 w-full text-base"
        >
          {pending ? "Registrando…" : "Registrar venta"}
        </Button>
      </CardContent>
    </Card>
  );
}
