import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Package,
  Users,
  BellRing,
  FileText,
  Upload,
  MessageCircle,
  Plus,
} from "lucide-react";
import { auth } from "@/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getTenantContext } from "@/features/negocio/api/business";
import { getPorAvisarCount } from "@/features/avisos/api/avisos";
import { OnboardingModal } from "@/features/negocio/components/onboarding-modal";
import { ChecklistModal } from "@/features/negocio/components/checklist-modal";
import { WhatsappTile } from "@/features/negocio/components/whatsapp-tile";
import { getPendingNotifications } from "@/features/notificaciones/api/notifications";
import { NotificationsBell } from "@/features/notificaciones/components/notifications-bell";

// Opciones rápidas (estilo Yape). Productos, Clientes, Avisos y WhatsApp navegan;
// Reportes e Importar son placeholders (aún sin pantalla).
const tiles: { label: string; icon: typeof Package; href?: string }[] = [
  { label: "Productos", icon: Package, href: "/productos" },
  { label: "Clientes", icon: Users, href: "/clientes" },
  { label: "Avisos", icon: BellRing, href: "/avisos" },
  { label: "WhatsApp", icon: MessageCircle, href: "/whatsapp" },
  { label: "Reportes", icon: FileText },
  { label: "Importar", icon: Upload },
];

export default async function Inicio() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const ctx = await getTenantContext();
  if (!ctx) {
    return <OnboardingModal userName={session.user.name} />;
  }
  const { business, db } = ctx;

  const [productsCount, salesCount, porAvisarCount, notifications] =
    await Promise.all([
      db.product.count({}),
      db.sale.count({}),
      getPorAvisarCount(),
      getPendingNotifications(),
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
  // Premium = estilo "Aviso con precios y opciones". Habilita el apartado WhatsApp.
  const isPremium = business.avisoMode !== "UTILITY";

  return (
    <main className="relative flex flex-1 flex-col overflow-x-hidden bg-[#FAF7F2]">
      <div className="flex-1 px-4 pt-8 pb-28">
        <div className="mx-auto w-full max-w-md">
          {/* Barra superior */}
          <header className="flex items-center gap-2">
            <Link
              href="/perfil"
              aria-label="Perfil"
              className="rounded-full outline-none ring-primary/40 focus-visible:ring-2"
            >
              <Avatar className="size-10">
                <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                  {initial}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-card px-4 text-sm text-muted-foreground ring-1 ring-foreground/10">
              <Search className="size-4 shrink-0" />
              <span className="truncate">Buscar cliente o producto</span>
            </div>
            {/* Campana = notificaciones para el dueño (hoy: win-back de clientes
                en riesgo). No se conecta con Avisos: eso vive en su tile/pantalla. */}
            <NotificationsBell notifications={notifications} />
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
                "flex flex-col items-center gap-2 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 transition-colors hover:ring-primary/40";
              // WhatsApp es premium: tile propio con candado/diálogo si no lo es.
              if (label === "WhatsApp") {
                return (
                  <WhatsappTile key={label} premium={isPremium} className={className} />
                );
              }
              const inner = (
                <>
                  <div className="relative flex size-11 items-center justify-center rounded-2xl bg-brand-orange/10 text-brand-orange">
                    <Icon className="size-5" />
                    {badge > 0 && (
                      <Badge className="absolute -right-2 -top-2 px-1.5">
                        {badge > 99 ? "99+" : badge}
                      </Badge>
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
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="/ventas/nueva" />}
            className="h-12 w-full rounded-full text-base font-semibold"
          >
            <Plus />
            Registrar venta
          </Button>
        </div>
      </div>

      {/* Checklist como modal encima (mientras falte configuración) */}
      {pending > 0 && <ChecklistModal items={checklist} />}
    </main>
  );
}
