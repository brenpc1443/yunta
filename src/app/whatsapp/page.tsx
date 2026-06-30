import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleSlash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getAvisoConfig } from "@/features/aviso-config/api/config";
import { Configurador } from "@/features/aviso-config/components/configurador";
import { EnviarPrueba } from "@/features/aviso-config/components/enviar-prueba";
import { tenantDb } from "@/lib/tenant-db";
import { isWhatsappConfigured } from "@/lib/whatsapp";

export default async function WhatsappPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const conectado = isWhatsappConfigured();
  const [products, config] = await Promise.all([
    tenantDb(business.id).product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, price: true },
    }),
    getAvisoConfig(),
  ]);

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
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
            WhatsApp
          </h1>
        </header>

        {/* Estado de conexión */}
        <Card size="sm" className="mt-6">
          <CardContent className="flex items-center gap-3">
            {conectado ? (
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
            ) : (
              <CircleSlash className="size-5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                {conectado ? "WhatsApp conectado" : "WhatsApp sin conectar"}
              </p>
              <p className="text-xs text-muted-foreground">
                {conectado
                  ? "Listo para enviar tus avisos."
                  : "Conéctalo para empezar a enviar tus avisos."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Configurador */}
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-foreground">
            Configura tu aviso
          </h2>
          <p className="mt-0.5 mb-3 text-xs text-muted-foreground">
            Elige formato y tono, sube tu imagen y mira el preview. Tus productos
            y precios se rellenan solos al enviar.
          </p>
          <Configurador
            negocio={business.name}
            products={products}
            initial={config}
          />
        </section>

        <EnviarPrueba canSend={conectado} />
      </div>
    </main>
  );
}
