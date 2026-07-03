/**
 * Parsing puro del payload del webhook de WhatsApp (sin dependencias), para
 * poder testearlo aislado. La ruta (`/api/whatsapp/webhook`) usa esto.
 */

/** Teléfonos peruanos (9 dígitos) de los mensajes ENTRANTES del payload de Meta. */
export function extraerTelefonosEntrantes(payload: unknown): string[] {
  const phones = new Set<string>();
  const p = payload as {
    entry?: { changes?: { value?: { messages?: { from?: string }[] } }[] }[];
  };
  for (const entry of p?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      for (const msg of change?.value?.messages ?? []) {
        const from = msg?.from; // wa_id, ej. "51916519756"
        if (from && from.startsWith("51") && from.length === 11) {
          phones.add(from.slice(2)); // -> 9 dígitos (nuestro Customer.phone)
        }
      }
    }
  }
  return [...phones];
}
