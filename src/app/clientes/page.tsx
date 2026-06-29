import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getClientes } from "@/features/clientes/api/customers";
import { ClienteForm } from "@/features/clientes/components/cliente-form";
import { ClienteRow } from "@/features/clientes/components/cliente-row";

export default async function ClientesPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const clientes = await getClientes();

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
            Clientes
          </h1>
        </header>

        {/* Agregar cliente */}
        <div className="mt-6">
          <ClienteForm />
        </div>

        {/* Lista */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {clientes.length > 0
              ? `Tus clientes (${clientes.length})`
              : "Aún no agregaste clientes"}
          </h2>

          {clientes.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Aquí aparecerán tus clientes. También se agregan solos cuando
              registras una venta.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {clientes.map((c) => (
                <li key={c.id}>
                  <ClienteRow cliente={c} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
