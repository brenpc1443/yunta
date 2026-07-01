import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, LogOut, Mail } from "lucide-react";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getCurrentBusiness } from "@/features/negocio/api/business";
import { ProfileForm } from "@/features/negocio/components/profile-form";
import { BusinessImagePicker } from "@/features/negocio/components/business-image-picker";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";

export default async function PerfilPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const business = await getCurrentBusiness();
  if (!business) redirect("/inicio");

  // Cuenta de correo (tiene User con contraseña) vs. de Google (sin User).
  const user = await prisma.user.findUnique({
    where: { email: business.ownerEmail },
    select: { id: true },
  });
  const hasPassword = Boolean(user);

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
            Perfil
          </h1>
        </header>

        {/* Datos del negocio */}
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-foreground">Tus datos</h2>
          <Card className="mt-3">
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <span className="text-sm font-medium text-foreground">Imagen del negocio</span>
                <BusinessImagePicker initial={business.imageUrl} />
              </div>

              <ProfileForm
                initialName={business.name}
                initialOwnerName={business.ownerName ?? ""}
              />
              <div className="flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
                <Mail className="size-4 shrink-0" />
                <span className="truncate">{business.ownerEmail}</span>
              </div>
            </CardContent>
          </Card>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Tu correo identifica tu cuenta y no se puede cambiar.
          </p>
        </section>

        {/* Seguridad */}
        <section className="mt-6">
          <h2 className="text-sm font-semibold text-foreground">Seguridad</h2>
          <Card className="mt-3">
            <CardContent>
              {hasPassword ? (
                <ChangePasswordForm />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Entras con Google, así que no usas contraseña. Tu acceso lo
                  administra tu cuenta de Google.
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Cerrar sesión */}
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
          className="mt-6"
        >
          <Button type="submit" variant="outline" className="w-full">
            <LogOut />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </main>
  );
}
