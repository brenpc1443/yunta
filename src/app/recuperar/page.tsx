import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { RequestResetForm } from "@/features/auth/components/request-reset-form";

export default function RecuperarPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-[#FAF7F2] px-6 py-10">
      <div className="flex w-full max-w-md flex-1 flex-col">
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

        <div className="mt-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Recupera tu contraseña
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Escribe tu correo y te enviaremos un enlace para crear una nueva.
          </p>
        </div>

        <Card className="mt-8">
          <CardContent>
            <RequestResetForm />
          </CardContent>
        </Card>

        <p className="mt-auto pt-8 text-center text-sm text-muted-foreground">
          ¿La recordaste?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
