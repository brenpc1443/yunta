import Image from "next/image";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createBusiness } from "@/features/negocio/actions";

export function OnboardingModal({ userName }: { userName?: string | null }) {
  const firstName = userName?.split(" ")[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 px-6 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-black/5 bg-white p-7 shadow-2xl">
        <Image
          src="/yunta-logo-transparent.png"
          alt="Yunta"
          width={533}
          height={117}
          className="h-7 w-auto"
        />

        <h2 className="mt-6 text-xl font-bold tracking-tight text-foreground">
          {firstName ? `Bienvenido, ${firstName}` : "Bienvenido"}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Para empezar, ¿cómo se llama tu negocio?
        </p>

        <form action={createBusiness} className="mt-6 space-y-3">
          <Input
            name="name"
            required
            autoFocus
            maxLength={60}
            placeholder="Ej. Gasería Lima"
            className="h-12 rounded-xl"
          />
          <button
            type="submit"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 w-full rounded-full text-base"
            )}
          >
            Empezar
          </button>
        </form>
      </div>
    </div>
  );
}
