import { getTenantContext } from "@/features/negocio/api/business";
import type { TenantDb } from "@/lib/tenant-db";
import {
  avisoConfigDataSchema,
  type AvisoConfigDTO,
  type AvisoFormat,
} from "@/features/aviso-config/schema";

/**
 * Configuración de aviso de un negocio, dado su cliente Prisma scopeado.
 * La usan tanto la sesión (`getAvisoConfig`) como el motor automático (que no
 * tiene sesión: itera negocios y pasa su propio `tenantDb`).
 */
export async function getAvisoConfigFor(
  db: TenantDb
): Promise<AvisoConfigDTO | null> {
  const row = await db.avisoConfig.findFirst();
  if (!row) return null;

  let raw: unknown = {};
  try {
    raw = row.data ? JSON.parse(row.data) : {};
  } catch {
    raw = {};
  }
  const parsed = avisoConfigDataSchema.safeParse(raw);

  return {
    format: row.format as AvisoFormat,
    templateName: row.templateName,
    headerImageUrl: row.headerImageUrl,
    data: parsed.success ? parsed.data : {},
  };
}

/** Configuración de aviso del negocio en sesión (o null si aún no configuró). */
export async function getAvisoConfig(): Promise<AvisoConfigDTO | null> {
  const ctx = await getTenantContext();
  if (!ctx) return null;
  return getAvisoConfigFor(ctx.db);
}
