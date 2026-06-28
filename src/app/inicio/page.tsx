import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function Inicio() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-[#FAF7F2] px-6 py-10 text-center">
      <div className="w-full max-w-md">
        {session.user.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={session.user.image}
            alt=""
            className="mx-auto size-16 rounded-full"
          />
        )}
        <h1 className="mt-4 text-2xl font-bold text-foreground">
          ¡Hola, {session.user.name}! 🤝
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {session.user.email}
        </p>
        <p className="mt-6 text-muted-foreground">
          Tu sesión con Google funciona. Aquí irá el inicio de Yunta.
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
          className="mt-8"
        >
          <button
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 rounded-full px-6"
            )}
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </main>
  );
}
