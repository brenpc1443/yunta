import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BellRing, Clock, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { AvisoModeSelector } from "@/features/negocio/components/aviso-mode-selector";
import { getAvisos } from "@/features/avisos/api/avisos";
import { AvisoRow } from "@/features/avisos/components/aviso-row";
import { CronDevPanel } from "@/features/avisos/components/cron-dev-panel";
import type { AvisoDTO } from "@/features/avisos/schema";
import type { AvisoMode } from "@/features/negocio/schema";
import { isWhatsappConfigured } from "@/lib/whatsapp";
import { tenantDb } from "@/lib/tenant-db";
import { precioPorCliente, formatSoles } from "@/lib/pricing";

function Seccion({
  icon: Icon,
  iconClass,
  title,
  hint,
  avisos,
}: {
  icon: typeof BellRing;
  iconClass: string;
  title: string;
  hint: string;
  avisos: AvisoDTO[];
}) {
  if (avisos.length === 0) return null;
  return (
    <section className="mt-6">
      <div className="flex items-center gap-2">
        <Icon className={`size-4 ${iconClass}`} />
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <Badge variant="secondary">{avisos.length}</Badge>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <ul className="mt-3 space-y-2">
        {avisos.map((a) => (
          <li key={a.customerId}>
            <AvisoRow aviso={a} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function AvisosPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const whatsappListo = isWhatsappConfigured();
  const avisoMode: AvisoMode =
    business.avisoMode === "UTILITY" ? "UTILITY" : "MARKETING";

  // Precio por cliente según el volumen del negocio (descuento por cantidad).
  const numClientes = await tenantDb(business.id).customer.count();
  const precios = {
    MARKETING: formatSoles(precioPorCliente("MARKETING", numClientes)),
    UTILITY: formatSoles(precioPorCliente("UTILITY", numClientes)),
  };

  const { porAvisar, proximos, sinCadencia } = await getAvisos();
  const vacio =
    porAvisar.length === 0 &&
    proximos.length === 0 &&
    sinCadencia.length === 0;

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
            Avisos
          </h1>
        </header>

        <p className="mt-2 text-sm text-muted-foreground">
          Yunta avisa solo a cada cliente, una vez al mes, según sus compras. Tú
          eliges el estilo del mensaje.
        </p>

        <AvisoModeSelector
          mode={avisoMode}
          numClientes={numClientes}
          precios={precios}
          negocio={business.name}
        />

        {!whatsappListo && (
          <Card size="sm" className="mt-4">
            <CardContent className="text-xs text-muted-foreground">
              Conecta WhatsApp y los avisos empezarán a enviarse solos. Mientras
              tanto, aquí ves a quién le toca.
            </CardContent>
          </Card>
        )}

        {vacio ? (
          <Card className="mt-10">
            <CardContent className="py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Aún no hay clientes por avisar
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Registra ventas y define cada cuántos días se necesita cada
                producto. Yunta calculará a quién avisar.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Seccion
              icon={BellRing}
              iconClass="text-amber-500"
              title="Por avisar"
              hint="Entran en ventana hoy o ya deberían recomprar."
              avisos={porAvisar}
            />
            <Seccion
              icon={Clock}
              iconClass="text-sky-500"
              title="Próximos"
              hint="Se acercan en los próximos días."
              avisos={proximos}
            />
            <Seccion
              icon={HelpCircle}
              iconClass="text-muted-foreground"
              title="Sin cadencia"
              hint="Falta una compra más o definir los días del producto."
              avisos={sinCadencia}
            />
          </>
        )}

        {process.env.NODE_ENV !== "production" && <CronDevPanel />}
      </div>
    </main>
  );
}
