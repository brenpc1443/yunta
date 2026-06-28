import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Circle, ChevronRight } from "lucide-react";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { OnboardingModal } from "@/features/negocio/components/onboarding-modal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function Inicio() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Si el correo aún no tiene negocio -> onboarding (pedir el nombre).
  const business = await getCurrentBusiness();
  if (!business) {
    return <OnboardingModal userName={session.user.name} />;
  }

  // Checklist guiado: estado real según los datos del negocio.
  const [productsCount, salesCount] = await Promise.all([
    prisma.product.count({ where: { businessId: business.id } }),
    prisma.sale.count({ where: { businessId: business.id } }),
  ]);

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
        {/* Encabezado */}
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Tu negocio</p>
            <h1 className="text-2xl font-bold text-foreground">
              {business.name}
            </h1>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button className="text-xs text-muted-foreground hover:underline">
              Salir
            </button>
          </form>
        </header>

        {/* Checklist guiado */}
        {pending > 0 && (
          <section className="mt-8">
            <h2 className="text-base font-semibold text-foreground">
              Termina de preparar tu Yunta
            </h2>
            <p className="text-sm text-muted-foreground">
              {pending === 1
                ? "Te falta 1 paso."
                : `Te faltan ${pending} pasos.`}
            </p>

            <div className="mt-4 space-y-3">
              {checklist.map(({ done, title, text, href }) => {
                const className = cn(
                  "flex items-start gap-3 rounded-2xl border bg-white p-4",
                  done ? "border-primary/30 opacity-60" : "border-black/5",
                  href && !done && "transition-colors hover:border-primary/40"
                );
                const inner = (
                  <>
                    {done ? (
                      <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" />
                    ) : (
                      <Circle className="mt-0.5 size-6 shrink-0 text-muted-foreground/40" />
                    )}
                    <div className="flex-1">
                      <p
                        className={cn(
                          "font-semibold text-foreground",
                          done && "line-through"
                        )}
                      >
                        {title}
                      </p>
                      <p className="text-sm leading-snug text-muted-foreground">
                        {text}
                      </p>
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

        {pending === 0 && (
          <section className="mt-8 rounded-2xl border border-primary/30 bg-white p-5 text-center">
            <p className="font-semibold text-foreground">Todo listo</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Aquí irá el inicio de Yunta (registrar venta, clientes, avisos).
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
