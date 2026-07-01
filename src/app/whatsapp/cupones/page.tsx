import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Info, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { getCouponClients, getCampaignHistory } from "@/features/cupones/api/campaigns";
import { CampaignBuilder } from "@/features/cupones/components/campaign-builder";
import { CampaignHistory } from "@/features/cupones/components/campaign-history";
import { RECOMMENDED_TOP } from "@/features/cupones/schema";
import { COUPON_PRICE_PER_CLIENT, formatSoles } from "@/lib/pricing";

export default async function CuponesPage() {
  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  // Cupones son parte del apartado WhatsApp (premium).
  const premium = business.avisoMode !== "UTILITY";

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <header className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label="Volver"
            nativeButton={false}
            render={<Link href="/whatsapp" />}
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Cupones y ofertas
          </h1>
        </header>

        {!premium ? (
          <Card className="mt-8">
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Lock className="size-6" />
              </div>
              <p className="text-base font-semibold text-foreground">Función premium</p>
              <p className="text-sm text-muted-foreground">
                Los cupones son parte del estilo{" "}
                <strong>Aviso con precios y opciones</strong>.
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
        ) : (
          <>
            {/* Opt-in: es opcional y con costo extra; nada se envía sin tu decisión. */}
            <Card size="sm" className="mt-4">
              <CardContent className="flex gap-3">
                <Info className="size-5 shrink-0 text-primary" />
                <p className="text-xs text-muted-foreground">
                  Los cupones son opcionales y tienen un costo extra de{" "}
                  <strong>{formatSoles(COUPON_PRICE_PER_CLIENT)} por cliente</strong>.
                  Tú eliges a quién y cuándo; nada se envía sin que lo decidas.
                </p>
              </CardContent>
            </Card>

            <div className="mt-6">
              <CampaignBuilder
                negocio={business.name}
                clients={await getCouponClients()}
                pricePerClient={COUPON_PRICE_PER_CLIENT}
                recommendedTop={RECOMMENDED_TOP}
              />
            </div>

            <CampaignHistory campaigns={await getCampaignHistory()} />
          </>
        )}
      </div>
    </main>
  );
}
