/**
 * Cobro por mensaje (modelo vigente de Yunta). Ver [[yunta-modelo-precios]].
 *
 * El negocio paga un precio fijo por mensaje enviado (IGV incluido); Yunta paga a
 * WhatsApp según la categoría del mensaje. El margen bruto es la diferencia
 * (antes de renta e infraestructura).
 */
import type { Categoria } from "./message-category";
import type { TenantDb } from "./tenant-db";

/** Precio por mensaje que paga el negocio (S/, IGV incluido). */
export const PRECIO_POR_MENSAJE = 1.0;

/** Costo real de Yunta por categoría de WhatsApp (S/, tarifas Perú). */
export const COSTO_WHATSAPP: Record<Categoria, number> = {
  SERVICE: 0,
  UTILITY: 0.0665,
  MARKETING: 0.2339,
};

export type ConteoCategoria = Record<Categoria, number>;

export type ResumenCobro = {
  mensajes: number;
  porCategoria: ConteoCategoria;
  pagaNegocio: number; // mensajes * precio
  costoWhatsapp: number; // suma por categoría
  margenBruto: number; // paga - costo (antes de renta/sistema)
};

/** Cálculo puro del cobro a partir de los conteos por categoría. */
export function calcularCobro(porCategoria: ConteoCategoria): ResumenCobro {
  const mensajes =
    porCategoria.SERVICE + porCategoria.UTILITY + porCategoria.MARKETING;
  const pagaNegocio = mensajes * PRECIO_POR_MENSAJE;
  const costoWhatsapp =
    porCategoria.SERVICE * COSTO_WHATSAPP.SERVICE +
    porCategoria.UTILITY * COSTO_WHATSAPP.UTILITY +
    porCategoria.MARKETING * COSTO_WHATSAPP.MARKETING;
  return {
    mensajes,
    porCategoria,
    pagaNegocio,
    costoWhatsapp,
    margenBruto: pagaNegocio - costoWhatsapp,
  };
}

/** Resumen de cobro de un negocio en un rango (avisos ENVIADOS, por categoría). */
export async function resumenCobro(
  db: TenantDb,
  rango: { desde: Date; hasta: Date }
): Promise<ResumenCobro> {
  const enviados = await db.reminder.findMany({
    where: { status: "SENT", sentAt: { gte: rango.desde, lt: rango.hasta } },
    select: { whatsappCategory: true },
  });

  const porCategoria: ConteoCategoria = { SERVICE: 0, UTILITY: 0, MARKETING: 0 };
  for (const r of enviados) {
    const cat = r.whatsappCategory;
    if (cat === "SERVICE" || cat === "UTILITY" || cat === "MARKETING") {
      porCategoria[cat] += 1;
    } else {
      // Otras categorías (ej. AUTHENTICATION) no se usan en el flujo; contarlas como marketing.
      porCategoria.MARKETING += 1;
    }
  }
  return calcularCobro(porCategoria);
}
