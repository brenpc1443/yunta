import { getTenantContext } from "@/features/negocio/api/business";
import {
  avisoConfigDataSchema,
  type AvisoConfigDTO,
  type AvisoFormat,
} from "@/features/aviso-config/schema";

/** Configuración de aviso del negocio en sesión (o null si aún no configuró). */
export async function getAvisoConfig(): Promise<AvisoConfigDTO | null> {
  const ctx = await getTenantContext();
  if (!ctx) return null;

  const row = await ctx.db.avisoConfig.findFirst();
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
