"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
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
  const [newPhone, setNewPhone] = useState("");
  const [newName, setNewName] = useState("");

  // Producto
  const [productId, setProductId] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);
  const [newProductName, setNewProductName] = useState("");

  // Fecha y monto
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState("");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = query.trim()
    ? customers.filter(
        (c) =>
          (c.name ?? "").toLowerCase().includes(query.toLowerCase()) ||
          c.phone.includes(query.trim())
      )
    : customers;

  function useNewCustomer() {
    const result = peruPhoneSchema.safeParse(newPhone);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Número inválido.");
      return;
    }
    setError(null);
    setSelected({ phone: result.data, name: newName.trim() || undefined });
    setAdding(false);
  }

  async function submit() {
    setError(null);
    if (!selected) {
      setError("Elige o agrega un cliente.");
      return;
    }
    setPending(true);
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
      router.push("/inicio");
    } catch {
      setPending(false);
      setError("No se pudo registrar. Intenta de nuevo.");
    }
  }

  const labelCls = "text-sm font-medium text-foreground";

  return (
    <div className="space-y-6">
      {/* Cliente */}
      <section className="space-y-2">
        <p className={labelCls}>Cliente</p>

        {selected ? (
          <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {selected.name || "Sin nombre"}
              </p>
              <p className="text-xs text-muted-foreground">{selected.phone}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="shrink-0 text-xs font-medium text-primary"
            >
              Cambiar
            </button>
          </div>
        ) : adding ? (
          <div className="space-y-2">
            <Input
              value={newPhone}
              onChange={(e) =>
                setNewPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
              }
              placeholder="Número de celular (9 dígitos)"
              inputMode="numeric"
              maxLength={9}
              className="h-11 rounded-lg text-sm"
            />
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre (opcional)"
              className="h-11 rounded-lg text-sm"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={useNewCustomer}
                className={cn(buttonVariants({ size: "sm" }), "h-9 rounded-lg")}
              >
                Usar este cliente
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="text-xs font-medium text-muted-foreground"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex h-11 items-center gap-2 rounded-lg border border-black/10 bg-white px-3">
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
                    className="flex w-full items-center justify-between rounded-lg border border-black/10 bg-white p-3 text-left transition-colors hover:border-primary/40"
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

            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setError(null);
              }}
              className="flex items-center gap-1 text-sm font-medium text-primary"
            >
              <Plus className="size-4" />
              Cliente nuevo
            </button>
          </>
        )}
      </section>

      {/* Producto */}
      <section className="space-y-2">
        <p className={labelCls}>Producto</p>
        <div className="flex flex-wrap gap-2">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setProductId(p.id);
                setAddingProduct(false);
              }}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm transition-colors",
                productId === p.id
                  ? "border-primary bg-primary/10 font-medium text-primary"
                  : "border-black/10 bg-white text-foreground"
              )}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setAddingProduct(true);
              setProductId("");
            }}
            className={cn(
              "flex items-center gap-1 rounded-lg border px-3 py-2 text-sm transition-colors",
              addingProduct
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "border-dashed border-black/25 text-muted-foreground"
            )}
          >
            <Plus className="size-4" />
            Nuevo
          </button>
        </div>
        {addingProduct && (
          <Input
            value={newProductName}
            onChange={(e) => setNewProductName(e.target.value)}
            placeholder="Nombre del producto nuevo"
            className="h-11 rounded-lg text-sm"
          />
        )}
      </section>

      {/* Fecha y monto */}
      <section className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <p className={labelCls}>Fecha</p>
          <Input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 rounded-lg text-sm"
          />
        </div>
        <div className="space-y-2">
          <p className={labelCls}>Monto (opcional)</p>
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="S/"
            className="h-11 rounded-lg text-sm"
          />
        </div>
      </section>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className={cn(
          buttonVariants({ size: "lg" }),
          "h-11 w-full rounded-lg text-base"
        )}
      >
        {pending ? "Registrando…" : "Registrar venta"}
      </button>
    </div>
  );
}
