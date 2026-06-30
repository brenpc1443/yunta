"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Sparkles, MessageCircle, Check } from "lucide-react";
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import Autoplay from "embla-carousel-autoplay";
import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { setAvisoMode } from "@/features/negocio/actions";
import type { AvisoMode } from "@/features/negocio/schema";

const GOLD = "#C9A227";
const TEAL = "var(--primary)";
const MUTED = "var(--muted-foreground)";

// Recompra (0-100): recurrentes recompran 60-70%; los recordatorios de reposición
// suben la retención 10-25% sobre la línea base de "sin aviso".
const RECOMPRA = { sinAviso: 30, UTILITY: 55, MARKETING: 72 };

const OPTIONS: Record<
  AvisoMode,
  {
    title: string;
    tagline: string;
    slide1Title: string;
    slide1Text: string;
    icon: typeof Sparkles;
  }
> = {
  MARKETING: {
    title: "Aviso con precios y opciones",
    tagline: "El que más vende",
    slide1Title: "Tu vendedor que nunca descansa",
    slide1Text:
      "Le recuerda a cada cliente lo que vendes, con precio y una opción — sin que muevas un dedo. El que más vende.",
    icon: Sparkles,
  },
  UTILITY: {
    title: "Aviso de cercanía",
    tagline: "Máxima cercanía",
    slide1Title: "Así de simple",
    slide1Text:
      "Un saludo mensual que mantiene tu negocio presente y abre conversación, en el momento justo según su ritmo de compra.",
    icon: MessageCircle,
  },
};

function mensajeEjemplo(mode: AvisoMode, negocio: string): string {
  return mode === "MARKETING"
    ? `Hola Juan 👋 Te saluda ${negocio}. Te paso la voz: tenemos tu balón de gas a S/ 38, y también una opción más económica por si este mes quieres probar. Cualquier cosa, escríbeme y te lo dejo listo.`
    : `Hola Juan 👋 Soy ${negocio}, tu tienda de confianza. Aquí estamos por si necesitas algo. Escríbeme cuando quieras y lo coordinamos.`;
}

const chartConfig = { value: { label: "Recompra" } } satisfies ChartConfig;

function RecompraChart({ mode }: { mode: AvisoMode }) {
  const data = [
    { name: "Sin aviso", value: RECOMPRA.sinAviso, fill: MUTED, op: 0.45 },
    { name: "Cercanía", value: RECOMPRA.UTILITY, fill: TEAL, op: mode === "UTILITY" ? 1 : 0.3 },
    { name: "Con precios", value: RECOMPRA.MARKETING, fill: GOLD, op: mode === "MARKETING" ? 1 : 0.3 },
  ];
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-28 w-full">
      <BarChart accessibilityLayer data={data} layout="vertical" margin={{ left: 4, right: 34, top: 4, bottom: 4 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={78} tick={{ fontSize: 12 }} />
        <Bar dataKey="value" radius={5} barSize={16}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.fill} fillOpacity={d.op} />
          ))}
          <LabelList dataKey="value" position="right" className="fill-foreground" fontSize={12} formatter={(v) => `${v}%`} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function WhatsAppBubble({ negocio, text }: { negocio: string; text: string }) {
  return (
    <div className="rounded-xl bg-[#e7f3ea] p-3">
      <div className="max-w-[92%] rounded-lg rounded-tl-sm bg-white p-2.5 shadow-sm ring-1 ring-foreground/5">
        <p className="text-[11px] font-semibold text-emerald-700">{negocio}</p>
        <p className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-foreground">
          {text}
        </p>
        <p className="mt-1 text-right text-[10px] text-muted-foreground">9:24 a. m.</p>
      </div>
    </div>
  );
}

const SLIDE_WRAP =
  "flex min-h-[210px] flex-col justify-center gap-2 px-1";

function DetalleCarousel({
  mode,
  price,
  numClientes,
  negocio,
}: {
  mode: AvisoMode;
  price: string;
  numClientes: number;
  negocio: string;
}) {
  const [autoplay] = useState(() =>
    Autoplay({ delay: 4500, stopOnInteraction: false, stopOnMouseEnter: true })
  );
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const opt = OPTIONS[mode];
  const Icon = opt.icon;

  useEffect(() => {
    if (!api) return;
    const onSel = () => setCurrent(api.selectedScrollSnap());
    api.on("select", onSel);
    api.on("reInit", onSel);
    return () => {
      api.off("select", onSel);
      api.off("reInit", onSel);
    };
  }, [api]);

  const slides = [
    // 1. Cómo funciona
    <div key="como" className={SLIDE_WRAP}>
      <Icon className="size-6" style={{ color: mode === "MARKETING" ? GOLD : TEAL }} />
      <p
        className="text-base font-semibold"
        style={{ color: mode === "MARKETING" ? GOLD : "var(--foreground)" }}
      >
        {opt.slide1Title}
      </p>
      <p className="text-sm text-muted-foreground">{opt.slide1Text}</p>
    </div>,
    // 2. Recompra (dato)
    <div key="dato" className={SLIDE_WRAP}>
      <div>
        <p className="text-sm font-semibold text-foreground">
          Clientes que vuelven a comprar
        </p>
        <p className="text-xs text-muted-foreground">
          Frente a no enviar nada — así se nota la diferencia.
        </p>
      </div>
      <RecompraChart mode={mode} />
    </div>,
    // 3. Ejemplo del mensaje
    <div key="msg" className={SLIDE_WRAP}>
      <p className="text-sm font-semibold text-foreground">
        Así le llega a tu cliente
      </p>
      <WhatsAppBubble negocio={negocio} text={mensajeEjemplo(mode, negocio)} />
    </div>,
    // 4. Precio
    <div key="precio" className={SLIDE_WRAP}>
      <p className="text-sm font-semibold text-foreground">Tu precio</p>
      <p className="text-foreground">
        <span className="text-3xl font-bold">{price}</span>{" "}
        <span className="text-xs text-muted-foreground">por cliente al mes</span>
      </p>
      {mode === "MARKETING" && (
        <p
          className="flex items-center gap-1.5 text-xs font-medium"
          style={{ color: GOLD }}
        >
          <Sparkles className="size-3.5 shrink-0" />
          Incluye mensajes personalizados para cada cliente
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {numClientes > 0
          ? `Es tu precio con ${numClientes} ${numClientes === 1 ? "cliente" : "clientes"}. A más clientes, menos pagas por cada uno.`
          : "A más clientes, menos pagas por cada uno."}
      </p>
    </div>,
  ];

  return (
    <Card size="sm" className="mt-2">
      <CardContent>
        <Carousel setApi={setApi} opts={{ loop: true }} plugins={[autoplay]}>
          <CarouselContent>
            {slides.map((node, i) => (
              <CarouselItem key={i}>{node}</CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {/* Puntos */}
        <div className="mt-1 flex justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ir al ítem ${i + 1}`}
              onClick={() => api?.scrollTo(i)}
              className="size-1.5 rounded-full transition-all"
              style={{
                backgroundColor: i === current ? "var(--primary)" : "var(--border)",
                width: i === current ? 14 : 6,
              }}
            />
          ))}
        </div>

        <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
          Cifras referenciales basadas en estudios de recompra y recordatorios de
          reposición por WhatsApp (2024-2025).
        </p>
      </CardContent>
    </Card>
  );
}

function OptionCard({
  mode,
  active,
  pending,
  premium,
  price,
  onChoose,
}: {
  mode: AvisoMode;
  active: boolean;
  pending: boolean;
  premium: boolean;
  price: string;
  onChoose: (m: AvisoMode) => void;
}) {
  const opt = OPTIONS[mode];
  const Icon = opt.icon;
  const accent = premium ? GOLD : TEAL;

  return (
    <Card
      size="sm"
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={() => onChoose(mode)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onChoose(mode);
        }
      }}
      className={[
        "relative cursor-pointer overflow-hidden outline-none transition-all",
        pending ? "pointer-events-none opacity-70" : "",
      ].join(" ")}
      style={{
        boxShadow: active ? `0 0 0 2px ${accent}` : undefined,
        ...(premium
          ? {
              border: `1px solid ${GOLD}55`,
              background: `linear-gradient(180deg, ${GOLD}14, transparent 60%)`,
            }
          : {}),
      }}
    >
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          <Icon
            className="size-4 shrink-0"
            style={{ color: active || premium ? accent : "var(--muted-foreground)" }}
          />
          {premium ? (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white"
              style={{ backgroundColor: GOLD }}
            >
              MÁS VENTAS
            </span>
          ) : (
            <span className="text-[10px] font-semibold tracking-wide text-muted-foreground">
              {opt.tagline.toUpperCase()}
            </span>
          )}
          {active && <Check className="ml-auto size-4 shrink-0" style={{ color: accent }} />}
        </div>

        <p className="text-sm font-medium leading-snug text-foreground">
          {opt.title}
        </p>

        <p className="text-foreground">
          <span className="text-lg font-bold">{price}</span>{" "}
          <span className="text-xs text-muted-foreground">por cliente al mes</span>
        </p>
      </CardContent>
    </Card>
  );
}

export function AvisoModeSelector({
  mode: initial,
  numClientes,
  precios,
  negocio,
}: {
  mode: AvisoMode;
  numClientes: number;
  precios: Record<AvisoMode, string>;
  negocio: string;
}) {
  const [mode, setMode] = useState<AvisoMode>(initial);
  const [pending, startTransition] = useTransition();

  function choose(next: AvisoMode) {
    if (next === mode || pending) return;
    const prev = mode;
    setMode(next);
    startTransition(async () => {
      const res = await setAvisoMode({ avisoMode: next });
      if (res.ok) {
        toast.success(
          next === "MARKETING"
            ? "Usarás el aviso con precios"
            : "Usarás el aviso de cercanía"
        );
      } else {
        setMode(prev);
        toast.error(res.error);
      }
    });
  }

  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-foreground">Tu estilo de aviso</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Elige cómo le llega el mensaje a tus clientes.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <OptionCard
          mode="MARKETING"
          active={mode === "MARKETING"}
          pending={pending}
          premium
          price={precios.MARKETING}
          onChoose={choose}
        />
        <OptionCard
          mode="UTILITY"
          active={mode === "UTILITY"}
          pending={pending}
          premium={false}
          price={precios.UTILITY}
          onChoose={choose}
        />
      </div>

      <DetalleCarousel
        key={mode}
        mode={mode}
        price={precios[mode]}
        numClientes={numClientes}
        negocio={negocio}
      />
    </section>
  );
}
