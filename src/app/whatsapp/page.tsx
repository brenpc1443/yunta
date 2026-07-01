import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleSlash,
  Info,
  Lock,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { AvisoGallery } from "@/features/aviso-config/components/aviso-gallery";
import { tenantDb } from "@/lib/tenant-db";
import { isWhatsappConfigured } from "@/lib/whatsapp";

function Volver() {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Volver"
      nativeButton={false}
      render={<Link href="/inicio" />}
    >
      <ArrowLeft />
    </Button>
  );
}

export default async function WhatsappPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  // Premium = estilo "Aviso con precios y opciones" (avisoMode MARKETING).
  const premium = business.avisoMode !== "UTILITY";

  if (!premium) {
    return (
      <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
        <div className="mx-auto w-full max-w-md">
          <header className="flex items-center gap-3">
            <Volver />
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              WhatsApp
            </h1>
          </header>

          <Card className="mt-8">
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Lock className="size-6" />
              </div>
              <p className="text-base font-semibold text-foreground">
                Función premium
              </p>
              <p className="text-sm text-muted-foreground">
                Enviar avisos con imágenes, carrusel y cupones es parte del
                estilo <strong>Aviso con precios y opciones</strong>. Actívalo
                para desbloquear WhatsApp.
              </p>
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/avisos/estilo" />}
                className="mt-2 w-full"
              >
                <Sparkles />
                Activar premium
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  const conectado = isWhatsappConfigured();
  const products = await tenantDb(business.id).product.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, price: true, imageUrl: true },
  });

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <header className="flex items-center gap-3">
          <Volver />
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
                  ? "Tus avisos se envían solos."
                  : "Conéctalo para empezar a enviar tus avisos."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Cómo funcionan tus avisos */}
        <Card size="sm" className="mt-4">
          <CardContent className="flex gap-3">
            <Info className="size-5 shrink-0 text-primary" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Cómo funcionan tus avisos
              </p>
              <p className="text-xs text-muted-foreground">
                Yunta arma cada aviso solo: elige el formato y el tono que le
                conviene a cada cliente y rellena sus datos (producto, precio).
                Tú no escribes ningún mensaje.
              </p>
              <p className="text-xs text-muted-foreground">
                Los mensajes usan formatos aprobados por WhatsApp; no se
                modifican.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Galería de ejemplos (solo lectura) */}
        <AvisoGallery
          negocio={business.name}
          products={products}
          businessImage={business.imageUrl}
        />

        {/* Cupones (lo único editable) */}
        <Link
          href="/whatsapp/cupones"
          className="mt-8 flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:ring-primary/40"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand-orange/10 text-brand-orange">
            <Ticket className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">Cupones y ofertas</p>
            <p className="text-xs text-muted-foreground">
              Es lo único que creas tú. Arma una promo y Yunta la enviará al
              cliente indicado.
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </div>
    </main>
  );
}
