import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Bell,
  Package,
  Users,
  BellRing,
  FileText,
  Upload,
  MessageCircle,
  Plus,
} from "lucide-react";
import { auth } from "@/auth";
import { getTenantContext } from "@/features/negocio/api/business";
import { getPorAvisarCount } from "@/features/avisos/api/avisos";
import { OnboardingModal } from "@/features/negocio/components/onboarding-modal";
import { ChecklistModal } from "@/features/negocio/components/checklist-modal";

// Opciones rápidas (estilo Yape). Solo Productos navega por ahora;
// el resto son placeholders: están puestos pero aún no hacen nada.
const tiles: { label: string; icon: typeof Package; href?: string }[] = [
  { label: "Productos", icon: Package, href: "/productos" },
  { label: "Clientes", icon: Users },
  { label: "Avisos", icon: BellRing, href: "/avisos" },
  { label: "Reportes", icon: FileText },
  { label: "Importar", icon: Upload },
  { label: "WhatsApp", icon: MessageCircle },
];

export default async function Inicio() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const ctx = await getTenantContext();
  if (!ctx) {
    return <OnboardingModal userName={session.user.name} />;
  }
  const { business, db } = ctx;

  const [productsCount, salesCount, porAvisarCount] = await Promise.all([
    db.product.count({}),
    db.sale.count({}),
    getPorAvisarCount(),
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
      href: "/ventas/nueva",
    },
    {
      done: Boolean(business.whatsappNumber),
      title: "Conecta tu WhatsApp",
      text: "Para que los avisos lleguen a tus clientes.",
      href: undefined,
    },
  ];
  const pending = checklist.filter((c) => !c.done).length;

  const initial = (business.name.trim()[0] ?? "Y").toUpperCase();

  return (
    <main className="relative flex flex-1 flex-col overflow-x-hidden bg-[#FAF7F2]">
      <div className="flex-1 px-4 pt-8 pb-28">
        <div className="mx-auto w-full max-w-md">
          {/* Barra superior */}
          <header className="flex items-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {initial}
            </div>
            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-black/5 bg-white px-4 text-sm text-muted-foreground">
              <Search className="size-4 shrink-0" />
              <span className="truncate">Buscar cliente o producto</span>
            </div>
            <button
              type="button"
              aria-label="Avisos"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-black/5 bg-white text-foreground"
            >
              <Bell className="size-5" />
            </button>
          </header>

          {/* Saludo */}
          <div className="mt-5">
            <p className="text-sm text-muted-foreground">Tu negocio</p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {business.name}
            </h1>
          </div>

          {/* Opciones rápidas (grid) */}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {tiles.map(({ label, icon: Icon, href }) => {
              const badge = label === "Avisos" ? porAvisarCount : 0;
              const className =
                "flex flex-col items-center gap-2 rounded-2xl border border-black/5 bg-white p-3 transition-colors hover:border-primary/40";
              const inner = (
                <>
                  <div className="relative flex size-11 items-center justify-center rounded-2xl bg-brand-orange/10 text-brand-orange">
                    <Icon className="size-5" />
                    {badge > 0 && (
                      <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-5 text-primary-foreground">
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </div>
                  <span className="text-center text-xs font-medium text-foreground">
                    {label}
                  </span>
                </>
              );
              return href ? (
                <Link key={label} href={href} className={className}>
                  {inner}
                </Link>
              ) : (
                <button key={label} type="button" className={className}>
                  {inner}
                </button>
              );
            })}
          </div>

        </div>
      </div>

      {/* Barra inferior fija: acción principal (como "Yapear") */}
      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-[#FAF7F2]">
        <div className="mx-auto w-full max-w-md px-4 py-4">
          <Link
            href="/ventas/nueva"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-5" />
            Registrar venta
          </Link>
        </div>
      </div>

      {/* Checklist como modal encima (mientras falte configuración) */}
      {pending > 0 && <ChecklistModal items={checklist} />}
    </main>
  );
}
