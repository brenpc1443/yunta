import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CheckCircle2,
  CircleSlash,
  Clock,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getAvisos } from "@/features/avisos/api/avisos";
import { AvisoRow } from "@/features/avisos/components/aviso-row";
import type { AvisoDTO } from "@/features/avisos/schema";
import { isWhatsappConfigured } from "@/lib/whatsapp";

function Seccion({
  icon: Icon,
  iconClass,
  title,
  hint,
  avisos,
  action,
}: {
  icon: typeof BellRing;
  iconClass: string;
  title: string;
  hint: string;
  avisos: AvisoDTO[];
  action?: React.ReactNode;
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
      {action}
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

function ResumenTile({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 text-center ring-1 ring-foreground/10">
      <p className="text-2xl font-bold text-foreground">{n}</p>
      <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

export default async function AvisosPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  const whatsappListo = isWhatsappConfigured();
  const { porAvisar, proximos, sinCadencia } = await getAvisos();
  const vacio =
    porAvisar.length === 0 && proximos.length === 0 && sinCadencia.length === 0;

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
          Yunta avisa solo a cada cliente cuando le toca recomprar. Aquí ves si
          está funcionando y a quién le toca.
        </p>

        {/* Estado de salud */}
        <Card size="sm" className="mt-4">
          <CardContent className="flex items-center gap-3">
            {whatsappListo ? (
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
            ) : (
              <CircleSlash className="size-5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                {whatsappListo ? "Avisos activos" : "Avisos en pausa"}
              </p>
              <p className="text-xs text-muted-foreground">
                {whatsappListo
                  ? "Se envían solos por WhatsApp según cada cliente."
                  : "Conecta WhatsApp para que empiecen a enviarse solos."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Resumen */}
        {!vacio && (
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <ResumenTile n={porAvisar.length} label="Por avisar" />
            <ResumenTile n={proximos.length} label="Próximos" />
            <ResumenTile n={sinCadencia.length} label="Sin cadencia" />
          </div>
        )}

        {vacio ? (
          <Card className="mt-6">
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
              action={
                <Link
                  href="/clientes"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Completar datos en Clientes
                  <ArrowRight className="size-3.5" />
                </Link>
              }
            />
          </>
        )}

        {/* Subruta: elegir estilo de aviso + precio */}
        <Link
          href="/avisos/estilo"
          className="mt-8 flex items-center justify-between rounded-2xl bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:ring-primary/40"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              Estilo de aviso
            </p>
            <p className="text-xs text-muted-foreground">
              Elige tu estilo y revisa el precio.
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </div>
    </main>
  );
}
