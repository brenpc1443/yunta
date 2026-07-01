"use client";

import { cn } from "@/lib/utils";

/**
 * Campo de celular peruano: el usuario escribe el número completo (9 dígitos).
 * Solo se aceptan dígitos y hasta 9. La validación de que empiece con 9 vive en
 * `peruPhoneSchema` (cliente + servidor); aquí no se fuerza el prefijo para no
 * confundir al escribir. `value` = el número tal cual lo escribe el usuario.
 */
export function PhoneInput({
  value,
  onChange,
  invalid,
  id,
  className,
}: {
  value: string;
  onChange: (phone: string) => void;
  invalid?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <input
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
      aria-invalid={invalid}
      inputMode="numeric"
      maxLength={9}
      placeholder="987 654 321"
      aria-label="Número de celular"
      className={cn(
        "flex h-10 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-[3px] focus:ring-ring/50",
        invalid && "border-destructive ring-[3px] ring-destructive/20",
        className
      )}
    />
  );
}
