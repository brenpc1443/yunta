import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { signIn } from "@/auth";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { nuevo } = await searchParams;
  const isNew = nuevo === "1";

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
            className="h-auto w-1/4"
          />
        </div>

        {/* Encabezado */}
        <div className="mt-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isNew ? "Crea tu negocio" : "Hola de nuevo"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isNew
              ? "Empieza en segundos con tu cuenta de Google."
              : "Entra para ver a tus clientes y registrar tus ventas."}
          </p>
        </div>

        {/* Opciones de acceso */}
        <Card className="mt-8">
          <CardContent className="space-y-5">
            {/* Continuar con Google */}
            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: "/inicio" });
              }}
            >
              <Button
                type="submit"
                variant="outline"
                size="lg"
                className="h-11 w-full gap-3 text-base"
              >
                <GoogleIcon className="size-5" />
                Continuar con Google
              </Button>
            </form>

            {/* Divisor */}
            <div className="relative">
              <Separator />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
                o con tu correo
              </span>
            </div>

            {/* Formulario */}
            <form className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Correo</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tucorreo@ejemplo.com"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Contraseña</Label>
                  {!isNew && (
                    <Link
                      href="#"
                      className="text-xs text-primary hover:underline"
                    >
                      ¿La olvidaste?
                    </Link>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="h-11"
                />
              </div>

              <Button type="button" size="lg" className="h-11 w-full text-base">
                {isNew ? "Crear cuenta" : "Ingresar"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Pie */}
        <p className="mt-auto pt-8 text-center text-sm text-muted-foreground">
          {isNew ? (
            <>
              ¿Ya tienes cuenta?{" "}
              <Link
                href="/login"
                className="font-medium text-primary hover:underline"
              >
                Inicia sesión
              </Link>
            </>
          ) : (
            <>
              ¿No tienes cuenta?{" "}
              <Link
                href="/login?nuevo=1"
                className="font-medium text-primary hover:underline"
              >
                Crea tu negocio
              </Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
