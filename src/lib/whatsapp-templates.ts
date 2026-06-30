/**
 * Registro de plantillas de aviso de Yunta — ÚNICA FUENTE DE VERDAD.
 *
 * Los nombres y el cuerpo deben coincidir EXACTAMENTE con las plantillas que se
 * aprueban en el Administrador de WhatsApp (Meta). Si cambias el texto aquí,
 * cambia también la plantilla en Meta (y al revés).
 *
 * Concepto: es un AVISO DE VALOR, no un recordatorio de recompra. El texto nunca
 * delata que rastreamos el consumo del cliente (nada de "ya se te acaba" / "tu
 * fecha"); se lee como un comerciante que pasa la voz de sus precios. La cadencia
 * decide CUÁNDO enviar, de forma invisible.
 *
 * Emojis: permitidos en el mensaje AL CLIENTE (no en la app).
 */

export type AvisoMode = "MARKETING" | "UTILITY";

export const AVISO_LANGUAGE = "es";

export type AvisoTemplate = {
  name: string;
  category: AvisoMode;
  languageCode: string;
};

export const TEMPLATES: Record<AvisoMode, AvisoTemplate> = {
  // Recomendada: con precios y opciones. Costo marketing.
  MARKETING: { name: "aviso_valor", category: "MARKETING", languageCode: AVISO_LANGUAGE },
  // Opción barata (sin precios). Costo utility. Menos efectiva.
  UTILITY: { name: "aviso_recordatorio", category: "UTILITY", languageCode: AVISO_LANGUAGE },
};

export type AvisoData = {
  customerName: string; // ya resuelto (con fallback si no hay nombre)
  businessName: string;
  productName: string | null; // última compra; requerido para MARKETING
  priceLabel: string | null; // ej. "S/ 38.00"; requerido para MARKETING
};

export type BuiltAviso =
  | {
      ok: true;
      template: AvisoTemplate;
      category: AvisoMode;
      bodyParams: string[];
      messageText: string;
    }
  | { ok: false; error: string };

/**
 * Arma las variables y el texto de un aviso según el modo del negocio.
 * Devuelve error con mensaje para el usuario si faltan datos (ej. precio).
 */
export function buildAviso(mode: AvisoMode, data: AvisoData): BuiltAviso {
  const template = TEMPLATES[mode];

  if (mode === "MARKETING") {
    if (!data.productName) {
      return {
        ok: false,
        error: "Este cliente aún no tiene una compra registrada para saber qué ofrecerle.",
      };
    }
    if (!data.priceLabel) {
      return {
        ok: false,
        error: `Define el precio de "${data.productName}" en Productos para enviar el aviso con precios.`,
      };
    }

    const bodyParams = [
      data.customerName,
      data.businessName,
      data.productName,
      data.priceLabel,
    ];
    const messageText =
      `Hola ${data.customerName} 👋 Te saluda ${data.businessName}. ` +
      `Te paso la voz: tenemos ${data.productName} a ${data.priceLabel}, y también ` +
      `una opción más económica por si este mes quieres probar. ` +
      `Cualquier cosa, escríbeme y te lo dejo listo.`;

    return { ok: true, template, category: "MARKETING", bodyParams, messageText };
  }

  // UTILITY: sin precios ni producto, solo un "aquí estamos".
  const bodyParams = [data.customerName, data.businessName];
  const messageText =
    `Hola ${data.customerName} 👋 Soy ${data.businessName}, tu tienda de confianza. ` +
    `Aquí estamos por si necesitas algo. Escríbeme cuando quieras y lo coordinamos.`;

  return { ok: true, template, category: "UTILITY", bodyParams, messageText };
}
