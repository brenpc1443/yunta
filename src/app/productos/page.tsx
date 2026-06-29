import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getProducts } from "@/features/productos/api/products";
import { ProductoForm } from "@/features/productos/components/producto-form";
import { ProductoRow } from "@/features/productos/components/producto-row";

export default async function ProductosPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const products = await getProducts();

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        {/* Barra superior */}
        <header className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label="Volver"
            nativeButton={false}
            render={<Link href="/inicio" />}
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Productos
          </h1>
        </header>

        {/* Agregar producto */}
        <div className="mt-6">
          <ProductoForm />
        </div>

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
                <li key={p.id}>
                  <ProductoRow product={p} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
