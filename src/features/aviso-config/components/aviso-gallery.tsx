import NextImage from "next/image";
import { Lock } from "lucide-react";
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

function Seal() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      <Lock className="size-3" /> Ejemplo · no editable
    </span>
  );
}

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-[#e7f3ea] p-3">
      <div className="rounded-lg rounded-tl-sm bg-white p-2.5 shadow-sm ring-1 ring-foreground/5">
        {children}
      </div>
    </div>
  );
}

function HeaderImg({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <div className="mb-1.5 overflow-hidden rounded-md">
      <NextImage
        src={url}
        alt="Ejemplo"
        width={320}
        height={160}
        unoptimized
        className="h-24 w-full bg-foreground/5 object-contain"
      />
    </div>
  );
}

/** Card de ejemplo con etiqueta de formato/tono, el sello y la burbuja. */
function ExampleCard({
  tag,
  children,
}: {
  tag: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-[248px] shrink-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">{tag}</span>
        <Seal />
      </div>
      {children}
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
    cards: (products.length ? products.slice(0, 3) : [{ name: "Tu producto", price: null, imageUrl: null }]).map(
      (p) => ({ product: p.name, price: soles(p.price), imageUrl: p.imageUrl ?? businessImage })
    ),
  };

  const text = TEXT_VARIANTS[0];
  const image = IMAGE_VARIANTS[0];
  const carousel = CAROUSEL_VARIANTS[0];

  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-foreground">
        Ejemplos con tu producto más vendido
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Yunta elige el formato y el tono para cada cliente. Hay 3 tonos por
        formato. Esto es solo una muestra.
      </p>

      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        <ExampleCard tag={`Texto · ${text.label}`}>
          <Bubble>
            <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
            <p className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-foreground">
              {text.body(d)}
            </p>
          </Bubble>
        </ExampleCard>

        <ExampleCard tag={`Imagen · ${image.label}`}>
          <Bubble>
            <HeaderImg url={d.productImage} />
            <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
            <p className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-foreground">
              {image.body(d)}
            </p>
          </Bubble>
        </ExampleCard>

        <ExampleCard tag="Carrusel">
          <Bubble>
            <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-foreground">
              {carousel.bubble(d)}
            </p>
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {d.cards.map((c, i) => (
                <div
                  key={i}
                  className="w-[150px] shrink-0 rounded-lg bg-white p-2 ring-1 ring-foreground/5"
                >
                  <HeaderImg url={c.imageUrl} />
                  <p className="text-[12px] leading-snug text-foreground">
                    {carousel.cardBody(c)}
                  </p>
                </div>
              ))}
            </div>
          </Bubble>
        </ExampleCard>
      </div>

      <p className="mt-1 text-xs text-muted-foreground">
        Cada cliente recibe un mensaje distinto, hecho para él.
      </p>
    </section>
  );
}
