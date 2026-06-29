import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, BellRing, Clock, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getAvisos } from "@/features/avisos/api/avisos";
import type { AvisoDTO } from "@/features/avisos/schema";
import { diffInDays, startOfDay } from "@/lib/cadence";

const fechaCorta = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
});

function haceCuanto(date: Date | null): string | null {
  if (!date) return null;
  const dias = diffInDays(date, startOfDay(new Date()));
  if (dias <= 0) return "hoy";
  if (dias === 1) return "hace 1 día";
  return `hace ${dias} días`;
}

function AvisoRow({ aviso }: { aviso: AvisoDTO }) {
  const ultima = haceCuanto(aviso.lastPurchaseAt);
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {aviso.name || "Sin nombre"}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {aviso.phone}
            </p>
            {aviso.productName && (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {aviso.productName}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            {aviso.estimatedRunoutAt ? (
              <p className="text-sm font-medium text-foreground">
                ~{fechaCorta.format(aviso.estimatedRunoutAt)}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
            {ultima && (
              <p className="text-xs text-muted-foreground">Compró {ultima}</p>
            )}
          </div>
        </div>

        {/* Acción de envío: llega con la conexión de WhatsApp (próximo hito). */}
        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-xs text-muted-foreground">Conecta WhatsApp</span>
          <Button type="button" variant="secondary" size="sm" disabled>
            <Send />
            Enviar aviso
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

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
      </div>
    </main>
  );
}
