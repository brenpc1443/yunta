import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createBusiness } from "@/features/negocio/actions";

export function OnboardingModal({ userName }: { userName?: string | null }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-bold text-foreground">
          ¡Bienvenido{userName ? `, ${userName.split(" ")[0]}` : ""}! 🤝
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Para empezar, ¿cómo se llama tu negocio?
        </p>

        <form action={createBusiness} className="mt-5 space-y-3">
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
