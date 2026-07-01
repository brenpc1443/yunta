import { z } from "zod";
import { idSchema } from "@/lib/validation";

/**
 * Registro de formatos y variantes de aviso (los moldes aprobados en Meta).
 * El negocio elige formato + variante (tono) + sube su imagen / llena campos;
 * las variables (cliente, producto, precio) se rellenan al enviar. Aquí solo
 * vive lo necesario para el PREVIEW y para guardar la config.
 */

export type AvisoFormat = "TEXT_BUTTONS" | "IMAGE_BUTTONS" | "CAROUSEL" | "COUPON";

export const avisoFormatSchema = z.enum([
  "TEXT_BUTTONS",
  "IMAGE_BUTTONS",
  "CAROUSEL",
  "COUPON",
]);

// Datos de muestra para el preview (el negocio ve cómo se vería con su info).
export type PreviewData = {
  customer: string;
  business: string;
  product: string;
  price: string;
  alt: string;
  couponDetail: string;
  couponCode: string;
  // Imagen del producto del mensaje (o respaldo del negocio); null = sin imagen.
  productImage: string | null;
  cards: { product: string; price: string; imageUrl: string | null }[];
};

type SimpleVariant = {
  key: string; // nombre de la plantilla en Meta
  label: string; // tono, para el negocio
  body: (d: PreviewData) => string;
  buttons: string[];
};

type CarouselVariant = {
  key: string;
  label: string;
  bubble: (d: PreviewData) => string;
  cardBody: (c: { product: string; price: string }) => string;
  button: string;
};

type CouponVariant = {
  key: string;
  label: string;
  body: (d: PreviewData) => string;
  needsImage: boolean;
};

export const TEXT_VARIANTS: SimpleVariant[] = [
  {
    key: "aviso_info",
    label: "Te paso la voz",
    body: (d) =>
      `Hola ${d.customer} 👋 Te saluda ${d.business}. ${d.product} está a ${d.price} y tengo ${d.alt}. ¿Te lo aparto?`,
    buttons: ["Sí, apártalo", "Ver opciones"],
  },
  {
    key: "aviso_simple",
    label: "Valor simple",
    body: (d) =>
      `Hola ${d.customer} 👋 En ${d.business} seguimos con ${d.product} a ${d.price}. Escríbeme y coordinamos.`,
    buttons: ["Quiero info", "Resérvalo"],
  },
  {
    key: "aviso_pregunta",
    label: "Pregunta directa",
    body: (d) =>
      `Hola ${d.customer} 👋 ¿Te llevo ${d.product} este mes? Te lo dejo a ${d.price}, escríbeme y lo coordinamos.`,
    buttons: ["Sí", "Este mes no"],
  },
];

export const IMAGE_VARIANTS: SimpleVariant[] = [
  {
    key: "aviso_img_voz",
    label: "Te paso la voz",
    body: (d) =>
      `Hola ${d.customer} 👋 Te saluda ${d.business}. Tengo ${d.product} a ${d.price}, y ${d.alt} por si quieres. Aquí estoy cuando lo necesites.`,
    buttons: ["Quiero el mío", "Ver más"],
  },
  {
    key: "aviso_img_destacado",
    label: "Destacado del mes",
    body: (d) =>
      `Hola ${d.customer} 👋 En ${d.business} este mes tengo ${d.product} a ${d.price}. Escríbeme y te lo dejo listo, o te lo llevo a casa.`,
    buttons: ["Resérvalo", "Más info"],
  },
  {
    key: "aviso_img_casero",
    label: "Tu casero de siempre",
    body: (d) =>
      `Hola ${d.customer} 👋 Soy ${d.business}, tu casero de siempre. Por si te sirve: ${d.product} está a ${d.price} y tengo ${d.alt}. Escríbeme cuando quieras.`,
    buttons: ["Sí, cuéntame", "Ahora no"],
  },
];

export const CAROUSEL_VARIANTS: CarouselVariant[] = [
  {
    key: "aviso_car_siempre",
    label: "Tus productos de siempre",
    bubble: (d) => `Hola ${d.customer} 👋 En ${d.business} tenemos listo lo que sueles llevar:`,
    cardBody: (c) => `Llévate ${c.product} a ${c.price}, te lo dejo listo.`,
    button: "Quiero este",
  },
  {
    key: "aviso_car_opciones",
    label: "Opciones para ti",
    bubble: (d) => `Hola ${d.customer} 👋 En ${d.business} elige la opción que más te convenga hoy:`,
    cardBody: (c) => `Te ofrezco ${c.product} a ${c.price}, escríbeme y lo coordinamos.`,
    button: "Resérvalo",
  },
  {
    key: "aviso_car_combos",
    label: "Combos del mes",
    bubble: (d) => `Hola ${d.customer} 👋 Este mes en ${d.business}, combos que te convienen:`,
    cardBody: (c) => `Combo ${c.product} por ${c.price}, aprovéchalo este mes.`,
    button: "Lo quiero",
  },
];

export const COUPON_VARIANTS: CouponVariant[] = [
  {
    key: "aviso_cupon_desc",
    label: "Cupón de descuento",
    body: (d) =>
      `Hola ${d.customer} 👋 De parte de ${d.business}: ${d.couponDetail} en ${d.product}. Muestra este código al pedir.`,
    needsImage: false,
  },
  {
    key: "aviso_cupon_lto",
    label: "Oferta por tiempo limitado",
    body: (d) =>
      `Hola ${d.customer} 👋 Solo por pocos días en ${d.business}: ${d.product} a ${d.price}. No te quedes sin el tuyo.`,
    needsImage: true,
  },
  {
    key: "aviso_cupon_frecuente",
    label: "Premio por cliente frecuente",
    body: (d) =>
      `Hola ${d.customer} 👋 Por seguir con ${d.business}, te ganaste ${d.couponDetail}. Solo muestra tu código al pedir.`,
    needsImage: false,
  },
];

export const FORMATS: {
  key: AvisoFormat;
  label: string;
  desc: string;
  needsImage: boolean;
}[] = [
  { key: "TEXT_BUTTONS", label: "Texto + botones", desc: "Lo más simple y directo.", needsImage: false },
  { key: "IMAGE_BUTTONS", label: "Imagen + botones", desc: "Con foto de tu producto.", needsImage: true },
  { key: "CAROUSEL", label: "Carrusel", desc: "Varios productos en un mensaje.", needsImage: true },
  { key: "COUPON", label: "Cupón / oferta", desc: "Un código o promoción.", needsImage: false },
];

// Datos editables guardados (JSON). Hoy lo único que edita el negocio es el
// cupón; el resto (formato/tono/variables) lo decide la IA por cliente.
// `variant`/`featuredProductIds` quedan por compatibilidad de datos previos.
export const avisoConfigDataSchema = z.object({
  variant: z.string().optional(),
  couponCode: z.string().trim().max(20).optional(),
  couponDetail: z.string().trim().max(60).optional(),
  couponActive: z.boolean().optional(),
  featuredProductIds: z.array(idSchema).max(10).optional(),
});
export type AvisoConfigData = z.infer<typeof avisoConfigDataSchema>;

// DTO de lectura.
export type AvisoConfigDTO = {
  format: AvisoFormat;
  templateName: string | null;
  headerImageUrl: string | null;
  data: AvisoConfigData;
};
