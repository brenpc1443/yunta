import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Circle, ChevronRight, Package } from "lucide-react";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { OnboardingModal } from "@/features/negocio/components/onboarding-modal";
import { cn } from "@/lib/utils";

export default async function Inicio() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Si el correo aún no tiene negocio -> onboarding (pedir el nombre).
  const business = await getCurrentBusiness();
  if (!business) {
    return <OnboardingModal userName={session.user.name} />;
  }

  const [productsCount, salesCount] = await Promise.all([
    prisma.product.count({ where: { businessId: business.id } }),
    prisma.sale.count({ where: { businessId: business.id } }),
  ]);

  // El checklist es una AYUDA que aparece dentro del inicio mientras falten pasos.
  const checklist = [
    {
      done: productsCount > 0,
      title: "Agrega tus productos",
      text: "Lo que vendes: gas, repuestos, agua…",
      href: "/productos",
    },
    {
      done: salesCount > 0,
      title: "Registra tu primera venta",
      text: "Como tu cuaderno, pero desde el celular.",
      href: undefined,
    },
    {
      done: Boolean(business.whatsappNumber),
      title: "Conecta tu WhatsApp",
      text: "Para que los avisos lleguen a tus clientes.",
      href: undefined,
    },
  ];
  const pending = checklist.filter((c) => !c.done).length;

  return (
    <main className="flex flex-1 flex-col bg-[#FAF7F2] px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        {/* Header del home */}
        <header className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Tu negocio</p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {business.name}
            </h1>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Cerrar sesión
            </button>
          </form>
        </header>

        {/* AYUDA: checklist de preparación (solo mientras falte algo) */}
        {pending > 0 && (
          <section className="mt-7 rounded-3xl border border-primary/15 bg-white p-5">
            <h2 className="font-semibold text-foreground">
              Termina de preparar tu Yunta
            </h2>
            <p className="text-sm text-muted-foreground">
              {pending === 1 ? "Te falta 1 paso." : `Te faltan ${pending} pasos.`}
            </p>

            <div className="mt-4 space-y-2.5">
              {checklist.map(({ done, title, text, href }) => {
                const className = cn(
                  "flex items-start gap-3 rounded-2xl border p-3.5",
                  done ? "border-primary/20 bg-primary/5" : "border-black/5",
                  href && !done && "transition-colors hover:border-primary/40"
                );
                const inner = (
                  <>
                    {done ? (
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
                    ) : (
                      <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground/40" />
                    )}
                    <div className="flex-1">
                      <p
                        className={cn(
                          "font-medium text-foreground",
                          done && "line-through opacity-70"
                        )}
                      >
                        {title}
                      </p>
                      {!done && (
                        <p className="text-sm leading-snug text-muted-foreground">
                          {text}
                        </p>
                      )}
                    </div>
                    {href && !done && (
                      <ChevronRight className="mt-0.5 size-5 shrink-0 text-muted-foreground/40" />
                    )}
                  </>
                );

                return href && !done ? (
                  <Link key={title} href={href} className={className}>
                    {inner}
                  </Link>
                ) : (
                  <div key={title} className={className}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Accesos del negocio: SIEMPRE disponibles (independientes del checklist) */}
        <section className="mt-7">
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
            Tu negocio
          </h2>
          <Link
            href="/productos"
            className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-4 transition-colors hover:border-primary/40"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Package className="size-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">Productos</p>
              <p className="text-sm text-muted-foreground">
                {productsCount === 0
                  ? "Agrega lo que vendes"
                  : `${productsCount} producto${productsCount === 1 ? "" : "s"}`}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground/40" />
          </Link>
        </section>
      </div>
    </main>
  );
}
