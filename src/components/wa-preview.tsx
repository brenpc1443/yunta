import NextImage from "next/image";
import { Ticket } from "lucide-react";

/**
 * Piezas presentacionales de un chat de WhatsApp (compartidas). Se usan para los
 * ejemplos del apartado WhatsApp y para el preview del cupón. Solo estética.
 */

/** Fondo de conversación de WhatsApp. */
export function WaChat({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#e7f3ea] p-3">
      <div className="space-y-2">{children}</div>
    </div>
  );
}

/** Burbuja recibida (blanca, con nombre del negocio y hora). */
export function WaBubble({
  sender,
  children,
}: {
  sender: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-2.5 shadow-sm ring-1 ring-black/5">
      <p className="text-[11px] font-semibold text-emerald-700">{sender}</p>
      <div className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-foreground">
        {children}
      </div>
      <p className="mt-1 text-right text-[10px] text-muted-foreground">9:24 a. m.</p>
    </div>
  );
}

/** Imagen dentro de una burbuja. */
export function WaImage({ url }: { url: string | null }) {
  if (!url) {
    return (
      <div className="mb-1.5 flex h-28 items-center justify-center rounded-lg bg-black/5 text-[11px] text-muted-foreground">
        Tu imagen aquí
      </div>
    );
  }
  return (
    <div className="mb-1.5 overflow-hidden rounded-lg">
      <NextImage
        src={url}
        alt="Ejemplo"
        width={320}
        height={180}
        unoptimized
        className="h-28 w-full bg-black/5 object-cover"
      />
    </div>
  );
}

/** Botones de respuesta rápida (estilo WhatsApp). */
export function WaButtons({ labels }: { labels: string[] }) {
  return (
    <div className="mt-1.5 space-y-1">
      {labels.map((l) => (
        <div
          key={l}
          className="rounded-lg bg-white py-1.5 text-center text-[12px] font-medium text-sky-600 shadow-sm ring-1 ring-black/5"
        >
          {l}
        </div>
      ))}
    </div>
  );
}

/** Botón "copiar código" de cupón. */
export function WaCoupon({ code }: { code: string }) {
  return (
    <div className="mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-white py-1.5 text-[13px] font-semibold text-sky-600 shadow-sm ring-1 ring-black/5">
      <Ticket className="size-3.5" /> Copiar código: {code}
    </div>
  );
}
