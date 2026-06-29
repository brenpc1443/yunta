import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getProducts } from "@/features/productos/api/products";
import { createProduct, deleteProduct } from "@/features/productos/actions";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function ProductosPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const products = await getProducts(business.id);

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
                  className="flex items-center justify-between rounded-2xl border border-black/5 bg-white px-4 py-3"
                >
                  <span className="font-medium text-foreground">{p.name}</span>
                  <div className="flex items-center gap-3">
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
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
