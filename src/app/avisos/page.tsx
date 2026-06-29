import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Send, BellRing, Clock, HelpCircle } from "lucide-react";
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
    <li className="rounded-2xl border border-black/5 bg-white px-4 py-3">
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
      <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">
        <span className="text-xs text-muted-foreground">Conecta WhatsApp</span>
        <button
          type="button"
          disabled
          className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"
        >
          <Send className="size-3.5" />
          Enviar aviso
        </button>
      </div>
    </li>
  );
}

function Seccion({
  icon: Icon,
  title,
  hint,
  avisos,
}: {
  icon: typeof BellRing;
  title: string;
  hint: string;
  avisos: AvisoDTO[];
}) {
  if (avisos.length === 0) return null;
  return (
    <section className="mt-6">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-[var(--brand-orange)]" />
        <h2 className="text-sm font-semibold text-foreground">
          {title} ({avisos.length})
        </h2>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      <ul className="mt-3 space-y-2">
        {avisos.map((a) => (
          <AvisoRow key={a.customerId} aviso={a} />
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
          <Link
            href="/inicio"
            aria-label="Volver"
            className="flex size-9 items-center justify-center rounded-full border border-black/5 bg-white text-foreground"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Avisos
          </h1>
        </header>

        {vacio ? (
          <div className="mt-10 rounded-2xl border border-black/5 bg-white px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              Aún no hay clientes por avisar
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Registra ventas y define cada cuántos días se necesita cada
              producto. Yunta calculará a quién avisar.
            </p>
          </div>
        ) : (
          <>
            <Seccion
              icon={BellRing}
              title="Por avisar"
              hint="Entran en ventana hoy o ya deberían recomprar."
              avisos={porAvisar}
            />
            <Seccion
              icon={Clock}
              title="Próximos"
              hint="Se acercan en los próximos días."
              avisos={proximos}
            />
            <Seccion
              icon={HelpCircle}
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
