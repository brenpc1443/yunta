import { writeFile, mkdir, readFile } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";
import { put } from "@vercel/blob";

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

// Producción: Vercel Blob. Guarda en <businessId>/<uuid>.<ext> y devuelve una
// URL pública HTTPS. Es pública a propósito: el navegador la muestra (miniaturas,
// logo) y WhatsApp la descarga al enviar el aviso. El aislamiento por negocio
// vive en la app (solo el negocio gestiona sus registros vía tenantDb); las URLs
// no son adivinables (llevan sufijo aleatorio del store).
class VercelBlobImageStorage implements ImageStorage {
  async save(bytes: Buffer, opts: { businessId: string; ext: string }): Promise<SavedImage> {
    const mime = MIME_BY_EXT[opts.ext] ?? "image/png";
    const key = `${opts.businessId}/${randomUUID()}.${opts.ext}`;
    const { url } = await put(key, bytes, { access: "public", contentType: mime });
    return { url };
  }

  async read(url: string): Promise<{ bytes: Buffer; mime: string }> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`No se pudo leer la imagen (HTTP ${res.status}).`);
    const bytes = Buffer.from(await res.arrayBuffer());
    const ext = (url.split(".").pop() ?? "").toLowerCase().split("?")[0];
    const mime = res.headers.get("content-type") ?? MIME_BY_EXT[ext] ?? "image/png";
    return { bytes, mime };
  }
}

// Selección por entorno: si hay token de Vercel Blob (en producción), usa la nube;
// si no (dev local), guarda en public/uploads. Sin flags que configurar.
export function getImageStorage(): ImageStorage {
  if (process.env.BLOB_READ_WRITE_TOKEN) return new VercelBlobImageStorage();
  return new LocalImageStorage();
}
