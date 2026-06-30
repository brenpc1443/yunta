import { writeFile, mkdir, readFile } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

/**
 * Almacenamiento de imágenes que sube el negocio (encabezados de avisos, etc.).
 *
 * Abstraído a propósito: en dev se guarda local (public/uploads); en producción
 * se enchufa un adaptador de nube (Supabase Storage / S3) con sus keys, sin tocar
 * el resto del código. Al enviar por WhatsApp, la URL se usa para subir la imagen
 * a la Media API de Meta. Ver [[yunta-infraestructura]].
 */

export type SavedImage = { url: string };

export interface ImageStorage {
  /** Guarda los bytes de una imagen y devuelve su URL pública. */
  save(bytes: Buffer, opts: { businessId: string; ext: string }): Promise<SavedImage>;
  /** Lee una imagen por su URL (para subirla a WhatsApp al enviar). */
  read(url: string): Promise<{ bytes: Buffer; mime: string }>;
}

// Dev: escribe en public/uploads/<businessId>/<uuid>.<ext>.
class LocalImageStorage implements ImageStorage {
  async save(bytes: Buffer, opts: { businessId: string; ext: string }): Promise<SavedImage> {
    const dir = path.join(process.cwd(), "public", "uploads", opts.businessId);
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${opts.ext}`;
    await writeFile(path.join(dir, name), bytes);
    return { url: `/uploads/${opts.businessId}/${name}` };
  }

  async read(url: string): Promise<{ bytes: Buffer; mime: string }> {
    const rel = url.replace(/^\//, ""); // "/uploads/.." -> "uploads/.."
    const bytes = await readFile(path.join(process.cwd(), "public", rel));
    const ext = (url.split(".").pop() ?? "").toLowerCase();
    return { bytes, mime: MIME_BY_EXT[ext] ?? "image/png" };
  }
}

// TODO (producción): SupabaseImageStorage / S3ImageStorage leyendo keys del .env.
// Se selecciona aquí según STORAGE_PROVIDER cuando se configure el despliegue.
export function getImageStorage(): ImageStorage {
  return new LocalImageStorage();
}
