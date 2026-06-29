import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getCustomers } from "@/features/clientes/api/customers";
import { getProducts } from "@/features/productos/api/products";
import { RegistrarVentaForm } from "@/features/ventas/components/registrar-venta-form";

export default async function NuevaVentaPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const [customers, products] = await Promise.all([
    getCustomers(),
    getProducts(),
  ]);

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-4 py-8">
      <div className="mx-auto w-full max-w-md">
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
            Registrar venta
          </h1>
        </header>

        <div className="mt-6">
          <RegistrarVentaForm customers={customers} products={products} />
        </div>
      </div>
    </main>
  );
}
