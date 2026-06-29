import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getProducts } from "@/features/productos/api/products";
import {
  createProduct,
  deleteProduct,
  setProductCycle,
} from "@/features/productos/actions";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function ProductosPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const products = await getProducts();

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        {/* Barra superior */}
        <header className="flex items-center gap-3">
          <Link
            href="/inicio"
            aria-label="Volver"
            className="flex size-9 items-center justify-center rounded-full border border-black/5 bg-white text-foreground"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Productos
          </h1>
        </header>

        {/* Agregar producto */}
        <form
          action={createProduct}
          className="mt-6 space-y-3 rounded-2xl border border-black/5 bg-white p-4"
        >
          <Input
            name="name"
            required
            maxLength={60}
            placeholder="Nombre del producto (ej. Balón 10kg)"
            className="h-11 rounded-lg text-sm"
          />
          <Input
            name="price"
            type="text"
            inputMode="decimal"
            placeholder="Precio en soles (opcional)"
            className="h-11 rounded-lg text-sm"
          />
          <Input
            name="defaultCycleDays"
            type="text"
            inputMode="numeric"
            placeholder="¿Cada cuántos días se vuelve a necesitar? (opcional)"
            className="h-11 rounded-lg text-sm"
          />
          <button
            type="submit"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 w-full rounded-lg text-base"
            )}
          >
            Agregar producto
          </button>
        </form>

        {/* Lista */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {products.length > 0
              ? `Tus productos (${products.length})`
              : "Aún no agregaste productos"}
          </h2>

          {products.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Agrega lo que vendes: gas, repuestos, agua, lo que sea.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {products.map((p) => (
                <li
                  key={p.id}
                  className="rounded-2xl border border-black/5 bg-white px-4 py-3"
                >
                  {/* Fila: nombre + precio + eliminar */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {p.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-3">
                      {p.price != null && (
                        <span className="text-sm text-muted-foreground">
                          S/ {p.price.toFixed(2)}
                        </span>
                      )}
                      <form action={deleteProduct}>
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          aria-label={`Eliminar ${p.name}`}
                          className="text-muted-foreground/60 transition-colors hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Cadencia editable (motor de avisos) */}
                  <form
                    action={setProductCycle}
                    className="mt-3 flex items-center gap-2 border-t border-black/5 pt-3"
                  >
                    <input type="hidden" name="id" value={p.id} />
                    <label
                      htmlFor={`cycle-${p.id}`}
                      className="text-xs text-muted-foreground"
                    >
                      Avisar cada
                    </label>
                    <input
                      id={`cycle-${p.id}`}
                      name="defaultCycleDays"
                      type="text"
                      inputMode="numeric"
                      defaultValue={p.defaultCycleDays ?? ""}
                      placeholder="—"
                      aria-label={`Días de cadencia de ${p.name}`}
                      className="h-8 w-14 rounded-md border border-input bg-transparent px-2 text-center text-sm"
                    />
                    <span className="text-xs text-muted-foreground">días</span>
                    <button
                      type="submit"
                      className="ml-auto rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                    >
                      Guardar
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
