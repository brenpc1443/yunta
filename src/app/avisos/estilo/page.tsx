import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { AvisoModeSelector } from "@/features/negocio/components/aviso-mode-selector";
import type { AvisoMode } from "@/features/negocio/schema";
import { tenantDb } from "@/lib/tenant-db";
import { precioPorCliente, formatSoles } from "@/lib/pricing";

export default async function EstiloAvisoPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const avisoMode: AvisoMode =
    business.avisoMode === "UTILITY" ? "UTILITY" : "MARKETING";

  // Precio por cliente según el volumen del negocio (descuento por cantidad).
  const numClientes = await tenantDb(business.id).customer.count();
  const precios = {
    MARKETING: formatSoles(precioPorCliente("MARKETING", numClientes)),
    UTILITY: formatSoles(precioPorCliente("UTILITY", numClientes)),
  };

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
            render={<Link href="/avisos" />}
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Estilo de aviso
          </h1>
        </header>

        <p className="mt-2 text-sm text-muted-foreground">
          Elige cómo le llegan los avisos a tus clientes y revisa tu precio.
        </p>

        <AvisoModeSelector
          mode={avisoMode}
          numClientes={numClientes}
          precios={precios}
          negocio={business.name}
        />
      </div>
    </main>
  );
}
