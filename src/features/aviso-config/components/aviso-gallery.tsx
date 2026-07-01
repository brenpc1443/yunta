import { Lock } from "lucide-react";
import { WaChat, WaBubble, WaImage, WaButtons } from "@/components/wa-preview";
import {
  TEXT_VARIANTS,
  IMAGE_VARIANTS,
  CAROUSEL_VARIANTS,
  type PreviewData,
} from "@/features/aviso-config/schema";

type Product = { name: string; price: number | null; imageUrl: string | null };

function soles(n: number | null | undefined): string {
  return n == null ? "S/ —" : `S/ ${n.toFixed(2)}`;
}

/** Encabezado de cada ejemplo: formato + tono. */
function Tag({ format, tone }: { format: string; tone: string }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="rounded-full bg-foreground/5 px-2 py-0.5 text-[11px] font-semibold text-foreground">
        {format}
      </span>
      <span className="text-[11px] text-muted-foreground">{tone}</span>
    </div>
  );
}

export function AvisoGallery({
  negocio,
  products,
  businessImage,
}: {
  negocio: string;
  products: Product[];
  businessImage: string | null;
}) {
  const showcase = products[0] ?? null;
  const d: PreviewData = {
    customer: "Rosa",
    business: negocio,
    product: showcase?.name ?? "tu producto",
    price: soles(showcase?.price),
    alt: "una opción más económica",
    couponDetail: "10% de descuento",
    couponCode: "GAS10",
    productImage: showcase?.imageUrl ?? businessImage,
    cards: (products.length
      ? products.slice(0, 3)
      : [{ name: "Tu producto", price: null, imageUrl: null }]
    ).map((p) => ({ product: p.name, price: soles(p.price), imageUrl: p.imageUrl ?? businessImage })),
  };

  const text = TEXT_VARIANTS[0];
  const image = IMAGE_VARIANTS[0];
  const carousel = CAROUSEL_VARIANTS[0];

  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-foreground">
        Ejemplos con tu producto más vendido
      </h2>
      {/* Nota global: no se editan; la IA elige por cliente. */}
      <div className="mt-1 flex items-start gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Estos mensajes no se editan. Yunta elige el formato y el tono para cada
          cliente (hay 3 tonos por formato). Es solo una muestra — cada cliente
          recibe el suyo.
        </span>
      </div>

      <div className="mt-4 space-y-5">
        {/* Texto */}
        <div>
          <Tag format="Texto" tone={text.label} />
          <WaChat>
            <WaBubble sender={d.business}>
              {text.body(d)}
              <WaButtons labels={text.buttons} />
            </WaBubble>
          </WaChat>
        </div>

        {/* Imagen */}
        <div>
          <Tag format="Imagen" tone={image.label} />
          <WaChat>
            <WaBubble sender={d.business}>
              <WaImage url={d.productImage} />
              {image.body(d)}
              <WaButtons labels={image.buttons} />
            </WaBubble>
          </WaChat>
        </div>

        {/* Carrusel */}
        <div>
          <Tag format="Carrusel" tone={carousel.label} />
          <WaChat>
            <WaBubble sender={d.business}>{carousel.bubble(d)}</WaBubble>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {d.cards.map((c, i) => (
                <div
                  key={i}
                  className="w-[150px] shrink-0 rounded-xl bg-white p-2 shadow-sm ring-1 ring-black/5"
                >
                  <WaImage url={c.imageUrl} />
                  <p className="text-[12px] leading-snug text-foreground">
                    {carousel.cardBody(c)}
                  </p>
                  <div className="mt-1.5 rounded-lg bg-white py-1 text-center text-[12px] font-medium text-sky-600 ring-1 ring-black/5">
                    {carousel.button}
                  </div>
                </div>
              ))}
            </div>
          </WaChat>
        </div>
      </div>
    </section>
  );
}
