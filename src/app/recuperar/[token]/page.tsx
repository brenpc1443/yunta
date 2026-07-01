import Image from "next/image";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isResetTokenValid } from "@/features/auth/api/reset-token";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export default async function ResetTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const valid = await isResetTokenValid(token);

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

        {valid ? (
          <>
            <div className="mt-10 text-center">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Crea tu nueva contraseña
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Elige una contraseña y entrarás automáticamente.
              </p>
            </div>
            <Card className="mt-8">
              <CardContent>
                <ResetPasswordForm token={token} />
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <div className="mt-10 text-center">
              <div className="flex justify-center">
                <AlertCircle className="size-10 text-muted-foreground" />
              </div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
                Enlace no válido
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Este enlace ya venció o se usó. Pide uno nuevo para continuar.
              </p>
            </div>
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/recuperar" />}
              className="mt-8 h-11 w-full text-base"
            >
              Pedir un enlace nuevo
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
