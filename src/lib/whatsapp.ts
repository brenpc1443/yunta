/**
 * Cliente mínimo de la WhatsApp Cloud API (Meta).
 *
 * MVP: el remitente es UN solo número del proyecto (tech provider) — Yunta paga
 * los mensajes. Las credenciales viven en variables de entorno, no por negocio.
 * (Configurar el WhatsApp propio de cada negocio queda para una fase posterior.)
 *
 * Dos tipos de envío:
 *  - sendTemplate: mensaje proactivo (plantilla aprobada por Meta). Obligatorio
 *    para iniciar una conversación.
 *  - sendText: texto libre, SOLO válido dentro de la ventana de servicio de 24h
 *    (después de que el cliente respondió). Gratis. Se usará en la fase con IA.
 */

const GRAPH = "https://graph.facebook.com";

function apiVersion() {
  return process.env.WHATSAPP_API_VERSION ?? "v23.0";
}
function phoneNumberId() {
  return process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
}
function accessToken() {
  return process.env.WHATSAPP_ACCESS_TOKEN ?? "";
}

/** Hay credenciales suficientes para enviar. Si es false, el botón de envío se deshabilita. */
export function isWhatsappConfigured(): boolean {
  return Boolean(phoneNumberId() && accessToken());
}

/** Celular peruano (9 dígitos, 9XXXXXXXX) -> formato internacional de WhatsApp (519XXXXXXXX). */
export function toWaId(peruPhone: string): string {
  return `51${peruPhone.trim()}`;
}

export type SendResult =
  | { ok: true; messageId: string | null }
  | { ok: false; error: string };

async function post(payload: object): Promise<SendResult> {
  if (!isWhatsappConfigured()) {
    return { ok: false, error: "WhatsApp no está configurado." };
  }

  try {
    const res = await fetch(`${GRAPH}/${apiVersion()}/${phoneNumberId()}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as
      | { messages?: { id?: string }[]; error?: { message?: string } }
      | null;

    if (!res.ok) {
      return {
        ok: false,
        error: json?.error?.message ?? `Error de WhatsApp (${res.status}).`,
      };
    }

    return { ok: true, messageId: json?.messages?.[0]?.id ?? null };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Fallo de red al enviar el mensaje.",
    };
  }
}

/** Envía una plantilla aprobada. `bodyParams` rellena las variables {{1}}, {{2}}, ... del cuerpo. */
export async function sendTemplate(opts: {
  to: string;
  name: string;
  languageCode: string;
  bodyParams: string[];
}): Promise<SendResult> {
  return post({
    messaging_product: "whatsapp",
    to: opts.to,
    type: "template",
    template: {
      name: opts.name,
      language: { code: opts.languageCode },
      components: opts.bodyParams.length
        ? [
            {
              type: "body",
              parameters: opts.bodyParams.map((text) => ({ type: "text", text })),
            },
          ]
        : [],
    },
  });
}

/** Texto libre. Solo funciona dentro de la ventana de servicio de 24h. */
export async function sendText(opts: { to: string; body: string }): Promise<SendResult> {
  return post({
    messaging_product: "whatsapp",
    to: opts.to,
    type: "text",
    text: { preview_url: false, body: opts.body },
  });
}

/** Envía una plantilla pasando el array `components` ya armado (imagen, carrusel, cupón…). */
export async function sendTemplateComponents(opts: {
  to: string;
  name: string;
  languageCode: string;
  components: Record<string, unknown>[];
}): Promise<SendResult> {
  return post({
    messaging_product: "whatsapp",
    to: opts.to,
    type: "template",
    template: {
      name: opts.name,
      language: { code: opts.languageCode },
      components: opts.components,
    },
  });
}

export type UploadMediaResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

/** Sube una imagen (bytes) a la Media API y devuelve su media ID para usar en plantillas. */
export async function uploadMediaToWhatsapp(
  bytes: Buffer,
  mime: string,
  filename = "image"
): Promise<UploadMediaResult> {
  if (!isWhatsappConfigured()) {
    return { ok: false, error: "WhatsApp no está configurado." };
  }
  try {
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", mime);
    form.append("file", new Blob([new Uint8Array(bytes)], { type: mime }), filename);

    const res = await fetch(`${GRAPH}/${apiVersion()}/${phoneNumberId()}/media`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken()}` },
      body: form,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as
      | { id?: string; error?: { message?: string } }
      | null;
    if (!res.ok || !json?.id) {
      return { ok: false, error: json?.error?.message ?? `Error al subir imagen (${res.status}).` };
    }
    return { ok: true, id: json.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Fallo de red al subir la imagen." };
  }
}
