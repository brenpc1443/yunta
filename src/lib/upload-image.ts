import { getImageStorage } from "@/lib/storage";

/**
 * Validación + guardado de una imagen subida por el negocio (producto o imagen
 * de respaldo del aviso). Devuelve la URL en el storage. Compartido para no
 * duplicar las reglas de formato/tamaño.
 */

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const ALLOWED = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB: bajo el límite real de subida de Vercel (4.5 MB)

export async function saveUploadedImage(
  file: unknown,
  businessId: string
): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No llegó la imagen." };
  }
  if (!ALLOWED.includes(file.type)) {
    return { ok: false, error: "Formato no válido. Usa PNG, JPG o WEBP." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "La imagen pesa demasiado (máx. 4 MB)." };
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const bytes = Buffer.from(await file.arrayBuffer());
  const { url } = await getImageStorage().save(bytes, { businessId, ext });
  return { ok: true, url };
}
