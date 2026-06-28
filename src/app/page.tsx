import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NotebookPen, Clock, MessageCircleMore, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { auth } from "@/auth";

const steps = [
  {
    icon: NotebookPen,
    title: "Registra tus ventas",
    text: "Tan fácil como tu cuaderno, pero desde tu celular.",
  },
  {
    icon: Clock,
    title: "Yunta conoce a tus clientes",
    text: "Aprende cuándo y qué suele comprar cada uno, solo.",
  },
  {
    icon: MessageCircleMore,
    title: "Y los trae de vuelta",
    text: "Les recuerda tu negocio por WhatsApp y los invita a comprarte otra vez.",
  },
];

export default async function Welcome() {
  // La bienvenida solo se muestra mientras NO haya sesión.
  // Si el cliente ya inició sesión, va directo a su inicio.
  const session = await auth();
  if (session?.user) redirect("/inicio");

  return (
    <main className="flex flex-1 flex-col items-center bg-[#FAF7F2] px-6 py-10">
      <div className="flex w-full max-w-md flex-1 flex-col">
        {/* Logo */}
        <div className="flex justify-center pt-2">
          <Image
            src="/yunta-logo-transparent.png"
            alt="Yunta"
            width={533}
            height={117}
            priority
            className="h-auto w-1/3"
          />
        </div>

        {/* Hero */}
        <div className="mt-10 text-center">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground">
            Tus clientes vuelven,
            <br />
            <span className="text-primary">sin que los persigas.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Yunta le avisa a tu cliente por WhatsApp justo cuando está por
            acabársele lo que te compra —con tus precios y opciones—. Tú vendes
            más; ellos no te olvidan.
          </p>
        </div>

        {/* Cómo funciona */}
        <div className="mt-10 space-y-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              className="flex items-start gap-4 rounded-2xl border border-black/5 bg-white p-4"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" strokeWidth={2} />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  <span className="text-brand-orange">{i + 1}.</span> {title}
                </p>
                <p className="text-sm leading-snug text-muted-foreground">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="mt-auto pt-10">
          <Link
            href="/login?nuevo=1"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 w-full gap-2 rounded-full text-base"
            )}
          >
            Crear mi negocio
            <ArrowRight className="size-5" />
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "mt-2 h-12 w-full rounded-full text-base text-muted-foreground"
            )}
          >
            Ya tengo cuenta
          </Link>
          <p className="mt-6 text-center text-xs text-muted-foreground/70">
            Para gaserías, repuestos, agua y todo negocio de venta recurrente.
          </p>
        </div>
      </div>
    </main>
  );
}
