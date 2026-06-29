"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

// La app aún no tiene modo oscuro: forzamos tema claro para que el toast no se
// pinte oscuro siguiendo el tema del sistema. Colores suaves (richColors) +
// bordes redondeados y sombra. La animación de entrada/salida es la de sonner.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      toastOptions={{
        classNames: {
          toast: "rounded-xl border shadow-lg",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
