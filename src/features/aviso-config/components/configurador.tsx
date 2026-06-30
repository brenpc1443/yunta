"use client";

import { useRef, useState, useTransition } from "react";
import NextImage from "next/image";
import { toast } from "sonner";
import {
  Sparkles,
  Image as ImageIcon,
  Images,
  Ticket,
  Check,
  Upload,
  ImagePlus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadHeaderImage, saveAvisoConfig } from "@/features/aviso-config/actions";
import {
  FORMATS,
  TEXT_VARIANTS,
  IMAGE_VARIANTS,
  CAROUSEL_VARIANTS,
  COUPON_VARIANTS,
  type AvisoFormat,
  type AvisoConfigDTO,
  type PreviewData,
} from "@/features/aviso-config/schema";

type Product = { id: string; name: string; price: number | null };

const FORMAT_ICONS = {
  TEXT_BUTTONS: Sparkles,
  IMAGE_BUTTONS: ImageIcon,
  CAROUSEL: Images,
  COUPON: Ticket,
} as const;

function soles(n: number | null | undefined): string {
  return n == null ? "S/ —" : `S/ ${n.toFixed(2)}`;
}

function variantMeta(format: AvisoFormat): { key: string; label: string }[] {
  const map = {
    TEXT_BUTTONS: TEXT_VARIANTS,
    IMAGE_BUTTONS: IMAGE_VARIANTS,
    CAROUSEL: CAROUSEL_VARIANTS,
    COUPON: COUPON_VARIANTS,
  } as const;
  return map[format].map((v) => ({ key: v.key, label: v.label }));
}

function needsImage(format: AvisoFormat, variantKey: string): boolean {
  if (format === "IMAGE_BUTTONS" || format === "CAROUSEL") return true;
  if (format === "COUPON") {
    return COUPON_VARIANTS.find((v) => v.key === variantKey)?.needsImage ?? false;
  }
  return false;
}

/* ---------- Preview tipo chat ---------- */

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-[92%] rounded-lg rounded-tl-sm bg-white p-2.5 shadow-sm ring-1 ring-foreground/5">
      {children}
    </div>
  );
}

function ReplyButtons({ labels }: { labels: string[] }) {
  return (
    <div className="mt-1.5 space-y-1">
      {labels.map((l) => (
        <div
          key={l}
          className="rounded-md bg-white py-1.5 text-center text-[13px] font-medium text-sky-600 shadow-sm ring-1 ring-foreground/5"
        >
          {l}
        </div>
      ))}
    </div>
  );
}

function HeaderImg({ url }: { url: string | null }) {
  if (!url) {
    return (
      <div className="mb-1.5 flex h-28 items-center justify-center rounded-md border border-dashed border-foreground/20 bg-foreground/5 text-xs text-muted-foreground">
        <ImagePlus className="mr-1 size-4" /> Tu imagen aquí
      </div>
    );
  }
  return (
    <div className="mb-1.5 overflow-hidden rounded-md">
      <NextImage
        src={url}
        alt="Imagen del aviso"
        width={320}
        height={180}
        unoptimized
        className="h-28 w-full object-contain bg-foreground/5"
      />
    </div>
  );
}

function Preview({
  format,
  variantKey,
  imageUrl,
  d,
}: {
  format: AvisoFormat;
  variantKey: string;
  imageUrl: string | null;
  d: PreviewData;
}) {
  return (
    <div className="rounded-xl bg-[#e7f3ea] p-3">
      {(format === "TEXT_BUTTONS" || format === "IMAGE_BUTTONS") && (() => {
        const reg = format === "TEXT_BUTTONS" ? TEXT_VARIANTS : IMAGE_VARIANTS;
        const v = reg.find((x) => x.key === variantKey) ?? reg[0];
        return (
          <Bubble>
            {format === "IMAGE_BUTTONS" && <HeaderImg url={imageUrl} />}
            <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
            <p className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-foreground">
              {v.body(d)}
            </p>
            <ReplyButtons labels={v.buttons} />
          </Bubble>
        );
      })()}

      {format === "CAROUSEL" && (() => {
        const v = CAROUSEL_VARIANTS.find((x) => x.key === variantKey) ?? CAROUSEL_VARIANTS[0];
        const cards = d.cards.length ? d.cards : [{ product: "Tu producto", price: "S/ —" }];
        return (
          <div className="space-y-2">
            <Bubble>
              <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-foreground">{v.bubble(d)}</p>
            </Bubble>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {cards.map((c, i) => (
                <div
                  key={i}
                  className="w-[160px] shrink-0 rounded-lg bg-white p-2 shadow-sm ring-1 ring-foreground/5"
                >
                  <HeaderImg url={imageUrl} />
                  <p className="text-[12px] leading-snug text-foreground">{v.cardBody(c)}</p>
                  <div className="mt-1.5 rounded-md py-1 text-center text-[12px] font-medium text-sky-600 ring-1 ring-foreground/10">
                    {v.button}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {format === "COUPON" && (() => {
        const v = COUPON_VARIANTS.find((x) => x.key === variantKey) ?? COUPON_VARIANTS[0];
        return (
          <Bubble>
            {v.needsImage && <HeaderImg url={imageUrl} />}
            <p className="text-[11px] font-semibold text-emerald-700">{d.business}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-foreground">{v.body(d)}</p>
            <div className="mt-1.5 flex items-center justify-center gap-1.5 rounded-md bg-white py-1.5 text-[13px] font-semibold text-sky-600 shadow-sm ring-1 ring-foreground/5">
              <Ticket className="size-3.5" /> Copiar código: {d.couponCode}
            </div>
          </Bubble>
        );
      })()}
    </div>
  );
}

/* ---------- Configurador ---------- */

export function Configurador({
  negocio,
  products,
  initial,
}: {
  negocio: string;
  products: Product[];
  initial: AvisoConfigDTO | null;
}) {
  const [format, setFormat] = useState<AvisoFormat>(initial?.format ?? "TEXT_BUTTONS");
  const [variantKey, setVariantKey] = useState<string>(
    initial?.data.variant ?? variantMeta(initial?.format ?? "TEXT_BUTTONS")[0].key
  );
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.headerImageUrl ?? null);
  const [couponDetail, setCouponDetail] = useState(initial?.data.couponDetail ?? "");
  const [couponCode, setCouponCode] = useState(initial?.data.couponCode ?? "");
  const [featured, setFeatured] = useState<string[]>(
    initial?.data.featuredProductIds ?? products.slice(0, 3).map((p) => p.id)
  );

  const [uploading, startUpload] = useTransition();
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function pickFormat(f: AvisoFormat) {
    setFormat(f);
    setVariantKey(variantMeta(f)[0].key);
  }

  function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    startUpload(async () => {
      const res = await uploadHeaderImage(fd);
      if (res.ok) {
        setImageUrl(res.url);
        toast.success("Imagen subida");
      } else {
        toast.error(res.error);
      }
    });
    e.target.value = "";
  }

  function toggleFeatured(id: string) {
    setFeatured((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(0, 10)
    );
  }

  function onSave() {
    startSave(async () => {
      const res = await saveAvisoConfig({
        format,
        templateName: variantKey,
        headerImageUrl: imageUrl,
        data: {
          variant: variantKey,
          couponCode: couponCode.trim() || undefined,
          couponDetail: couponDetail.trim() || undefined,
          featuredProductIds: featured.length ? featured : undefined,
        },
      });
      if (res.ok) toast.success("Aviso guardado");
      else toast.error(res.error);
    });
  }

  // Datos de muestra para el preview.
  const featuredProducts = featured
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  const showcase = featuredProducts[0] ?? products[0] ?? null;
  const d: PreviewData = {
    customer: "Rosa",
    business: negocio,
    product: showcase?.name ?? "tu producto",
    price: soles(showcase?.price),
    alt: "una opción más económica",
    couponDetail: couponDetail.trim() || "10% de descuento",
    couponCode: couponCode.trim() || "PROMO",
    cards: (featuredProducts.length ? featuredProducts : products.slice(0, 3)).map((p) => ({
      product: p.name,
      price: soles(p.price),
    })),
  };

  const showImage = needsImage(format, variantKey);

  return (
    <div className="space-y-5">
      {/* 1. Formato */}
      <div>
        <Label className="text-sm font-semibold">1. Elige el formato</Label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {FORMATS.map((f) => {
            const Icon = FORMAT_ICONS[f.key];
            const active = f.key === format;
            return (
              <Card
                key={f.key}
                size="sm"
                role="button"
                tabIndex={0}
                aria-pressed={active}
                onClick={() => pickFormat(f.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pickFormat(f.key);
                  }
                }}
                className={`cursor-pointer outline-none transition-all ${
                  active ? "ring-2 ring-primary" : "ring-1 ring-foreground/10 hover:ring-foreground/25"
                }`}
              >
                <CardContent className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Icon className={`size-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
                    {active && <Check className="ml-auto size-4 text-primary" />}
                  </div>
                  <p className="text-[13px] font-medium leading-tight text-foreground">{f.label}</p>
                  <p className="text-[11px] leading-tight text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* 2. Variante / tono */}
      <div>
        <Label className="text-sm font-semibold">2. Elige el tono</Label>
        <div className="mt-2 space-y-1.5">
          {variantMeta(format).map((v) => {
            const active = v.key === variantKey;
            return (
              <button
                key={v.key}
                type="button"
                onClick={() => setVariantKey(v.key)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-all ${
                  active
                    ? "bg-primary/10 text-foreground ring-2 ring-primary"
                    : "bg-card text-foreground ring-1 ring-foreground/10 hover:ring-foreground/25"
                }`}
              >
                {active ? (
                  <Check className="size-4 shrink-0 text-primary" />
                ) : (
                  <span className="size-4 shrink-0" />
                )}
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Imagen (si aplica) */}
      {showImage && (
        <div>
          <Label className="text-sm font-semibold">3. Sube tu imagen</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">PNG, JPG o WEBP. Máx. 5 MB.</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={onPickImage}
          />
          <Button
            type="button"
            variant="outline"
            className="mt-2 w-full"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            <Upload />
            {uploading ? "Subiendo…" : imageUrl ? "Cambiar imagen" : "Subir imagen"}
          </Button>
        </div>
      )}

      {/* 3/4. Campos del cupón */}
      {format === "COUPON" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="couponDetail" className="text-sm font-semibold">
              Beneficio
            </Label>
            <Input
              id="couponDetail"
              value={couponDetail}
              maxLength={60}
              onChange={(e) => setCouponDetail(e.target.value)}
              placeholder="Ej. 10% de descuento / un balón gratis"
              className="h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="couponCode" className="text-sm font-semibold">
              Código
            </Label>
            <Input
              id="couponCode"
              value={couponCode}
              maxLength={20}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Ej. GAS10"
              className="h-11"
            />
          </div>
        </div>
      )}

      {/* Productos del carrusel */}
      {format === "CAROUSEL" && (
        <div>
          <Label className="text-sm font-semibold">Productos a mostrar</Label>
          {products.length === 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Aún no tienes productos. Agrégalos para mostrarlos en el carrusel.
            </p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {products.map((p) => {
                const on = featured.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleFeatured(p.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-all ${
                      on ? "bg-primary/10 ring-2 ring-primary" : "bg-card ring-1 ring-foreground/10"
                    }`}
                  >
                    <span
                      className={`flex size-4 shrink-0 items-center justify-center rounded-sm ${
                        on ? "bg-primary text-primary-foreground" : "ring-1 ring-foreground/25"
                      }`}
                    >
                      {on && <Check className="size-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-foreground">{p.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{soles(p.price)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      <div>
        <Label className="text-sm font-semibold">Vista previa</Label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Así le llegaría a tu cliente (con tus datos de ejemplo).
        </p>
        <div className="mt-2">
          <Preview format={format} variantKey={variantKey} imageUrl={imageUrl} d={d} />
        </div>
      </div>

      <Button type="button" size="lg" className="w-full" disabled={saving} onClick={onSave}>
        {saving ? "Guardando…" : "Guardar aviso"}
      </Button>
    </div>
  );
}
