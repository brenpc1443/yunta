import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createBusiness } from "@/features/negocio/actions";

export function OnboardingModal({ userName }: { userName?: string | null }) {
  const firstName = userName?.split(" ")[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 px-6">
      <div className="w-full max-w-sm rounded-xl bg-card p-7 shadow-2xl ring-1 ring-foreground/10">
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
          <Label htmlFor="name" className="sr-only">
            Nombre del negocio
          </Label>
          <Input
            id="name"
            name="name"
            required
            autoFocus
            maxLength={60}
            placeholder="Ej. Gasería Lima"
            className="h-11"
          />
          <Button type="submit" size="lg" className="h-11 w-full text-base">
            Empezar
          </Button>
        </form>
      </div>
    </div>
  );
}
