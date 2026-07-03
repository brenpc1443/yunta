/**
 * Webhook de WhatsApp (Meta). Dos cosas:
 *  - GET: verificación del webhook (Meta manda hub.challenge al suscribirlo).
 *  - POST: eventos entrantes. Cuando un cliente NOS escribe, marcamos
 *    `Customer.lastInboundAt` → abre la ventana de servicio de 24h.
 *
 * Seguridad: endpoint público. El GET valida `WHATSAPP_WEBHOOK_VERIFY_TOKEN`; el
 * POST valida la firma `X-Hub-Signature-256` (HMAC con `WHATSAPP_APP_SECRET`) si
 * está configurada. Ver [[yunta-seguridad-datos]].
 *
 * Falta (config externa): suscribir esta URL en el panel de Meta y setear las dos
 * variables de entorno. El código ya queda listo.
 */
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";
import { extraerTelefonosEntrantes } from "@/lib/whatsapp-webhook";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, {
      status: 200,
      headers: { "content-type": "text/plain" },
    });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();

  // Verificación de firma (protege el endpoint público) si hay APP_SECRET.
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (appSecret) {
    const sig = req.headers.get("x-hub-signature-256") ?? "";
    if (!firmaValida(raw, sig, appSecret)) {
      return new Response("Invalid signature", { status: 401 });
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const phones = extraerTelefonosEntrantes(payload);
  if (phones.length > 0) {
    // Un teléfono puede existir en varios negocios (único por negocio, no global):
    // abrimos la ventana en todas sus copias. Operación de sistema (sin tenant).
    await prisma.customer.updateMany({
      where: { phone: { in: phones } },
      data: { lastInboundAt: new Date() },
    });
  }

  // Meta exige un 200 rápido.
  return new Response("OK", { status: 200 });
}

function firmaValida(raw: string, header: string, secret: string): boolean {
  const esperado =
    "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(header);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}
