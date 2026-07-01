/**
 * Construye los `components` de ENVÍO de una plantilla aprobada (distinto de la
 * creación). Por cada plantilla define el orden exacto de variables y la
 * estructura (header imagen / carrusel / botón de cupón) que espera Meta.
 * Debe coincidir con los moldes aprobados (ver scripts de creación).
 */

export type SendData = {
  customer: string;
  business: string;
  product: string;
  price: string;
  alt: string;
  couponDetail: string;
  // Cada tarjeta puede llevar su propio media id (imagen del producto).
  cards: { product: string; price: string; mediaId?: string }[];
};

type Card = { product: string; price: string; mediaId?: string };

type Spec =
  | { kind: "text"; params: (d: SendData) => string[] }
  | { kind: "image"; params: (d: SendData) => string[] }
  | { kind: "carousel"; bubble: (d: SendData) => string[]; card: (c: Card) => string[] }
  | { kind: "coupon"; image: boolean; params: (d: SendData) => string[] };

// Orden de variables exacto por plantilla (igual al molde aprobado).
const SEND_SPECS: Record<string, Spec> = {
  aviso_info: { kind: "text", params: (d) => [d.customer, d.business, d.product, d.price, d.alt] },
  aviso_simple: { kind: "text", params: (d) => [d.customer, d.business, d.product, d.price] },
  aviso_pregunta: { kind: "text", params: (d) => [d.customer, d.product, d.price] },
  aviso_img_voz: { kind: "image", params: (d) => [d.customer, d.business, d.product, d.price, d.alt] },
  aviso_img_destacado: { kind: "image", params: (d) => [d.customer, d.business, d.product, d.price] },
  aviso_img_casero: { kind: "image", params: (d) => [d.customer, d.business, d.product, d.price, d.alt] },
  aviso_car_siempre: { kind: "carousel", bubble: (d) => [d.customer, d.business], card: (c) => [c.product, c.price] },
  aviso_car_opciones: { kind: "carousel", bubble: (d) => [d.customer, d.business], card: (c) => [c.product, c.price] },
  aviso_car_combos: { kind: "carousel", bubble: (d) => [d.customer, d.business], card: (c) => [c.product, c.price] },
  aviso_cupon_desc: { kind: "coupon", image: false, params: (d) => [d.customer, d.business, d.couponDetail, d.product] },
  aviso_cupon_lto: { kind: "coupon", image: true, params: (d) => [d.customer, d.business, d.product, d.price] },
  aviso_cupon_frecuente: { kind: "coupon", image: false, params: (d) => [d.customer, d.business, d.couponDetail] },
};

export type WaComponent = Record<string, unknown>;

/** ¿La plantilla necesita una imagen (header o tarjetas)? */
export function templateNeedsImage(templateName: string): boolean {
  const spec = SEND_SPECS[templateName];
  if (!spec) return false;
  return spec.kind === "image" || spec.kind === "carousel" || (spec.kind === "coupon" && spec.image);
}

/**
 * Cómo usa la imagen una plantilla:
 *  - "single"  = una imagen de header (formato imagen / cupón con imagen)
 *  - "carousel" = una imagen por tarjeta (un producto por tarjeta)
 *  - "none"    = sin imagen
 */
export function templateImageKind(templateName: string): "none" | "single" | "carousel" {
  const spec = SEND_SPECS[templateName];
  if (!spec) return "none";
  if (spec.kind === "carousel") return "carousel";
  if (spec.kind === "image") return "single";
  if (spec.kind === "coupon" && spec.image) return "single";
  return "none";
}

const body = (vals: string[]): WaComponent => ({
  type: "body",
  parameters: vals.map((text) => ({ type: "text", text })),
});
const imgHeader = (id: string): WaComponent => ({
  type: "header",
  parameters: [{ type: "image", image: { id } }],
});

/**
 * Devuelve el array `components` para enviar la plantilla, o null si no existe.
 * `mediaId` es obligatorio para formatos con imagen; `couponCode` para cupones.
 */
export function buildSendComponents(
  templateName: string,
  d: SendData,
  opts: { mediaId?: string; couponCode?: string } = {}
): WaComponent[] | null {
  const spec = SEND_SPECS[templateName];
  if (!spec) return null;

  switch (spec.kind) {
    case "text":
      return [body(spec.params(d))];
    case "image":
      return [imgHeader(opts.mediaId ?? ""), body(spec.params(d))];
    case "carousel": {
      const cards = d.cards.map((c, i) => ({
        card_index: i,
        // Cada tarjeta usa la imagen de SU producto; si no tiene, cae al respaldo.
        components: [imgHeader(c.mediaId ?? opts.mediaId ?? ""), body(spec.card(c))],
      }));
      return [body(spec.bubble(d)), { type: "carousel", cards }];
    }
    case "coupon": {
      const comps: WaComponent[] = [];
      if (spec.image) comps.push(imgHeader(opts.mediaId ?? ""));
      comps.push(body(spec.params(d)));
      comps.push({
        type: "button",
        sub_type: "copy_code",
        index: "0",
        parameters: [{ type: "coupon_code", coupon_code: opts.couponCode || "PROMO" }],
      });
      return comps;
    }
  }
}
