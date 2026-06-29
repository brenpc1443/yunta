"use client";

import { cn } from "@/lib/utils";

/**
 * Campo de celular peruano: el "9" es un prefijo fijo y solo se escriben los 8
 * dígitos restantes (imposible registrar un número que no empiece con 9).
 * `value` = los 8 dígitos; el padre arma el número completo con `9${value}`.
 */
export function PhoneInput({
  value,
  onChange,
  invalid,
  id,
  className,
}: {
  value: string;
  onChange: (rest: string) => void;
  invalid?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-10 items-center rounded-lg border border-input bg-transparent text-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        invalid && "border-destructive ring-[3px] ring-destructive/20",
        className
      )}
    >
      <span className="select-none pl-3 text-muted-foreground">9</span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 8))}
        aria-invalid={invalid}
        inputMode="numeric"
        maxLength={8}
        placeholder="87 654 321"
        aria-label="Número de celular"
        className="h-full w-full min-w-0 rounded-r-lg bg-transparent pl-1 pr-3 outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
