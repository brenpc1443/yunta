/**
 * Política del motor de mensajes (lógica pura): dado el segmento del cliente y el
 * ritmo del producto, decide QUÉ intención enviar y SI se envía. Ver
 * [[yunta-motor-mensajes]].
 *
 * Reglas clave:
 *  - EN_RIESGO → win-back, pero requiere aprobación del dueño (humano en el bucle).
 *  - NUEVO     → onboarding/cupón (aquí el marketing sí paga).
 *  - FIEL + FRECUENTE (agua) → cross-sell SOLO por ventana gratis de 24h.
 *  - FIEL + REORDER (gas)    → recordatorio solo cuando toca; si no, silencio.
 */
import type { Segmento } from "./segments";
import type { RitmoProducto } from "./product-rhythm";

export type Intencion =
  | "RECORDATORIO"
  | "CROSS_SELL"
  | "FIDELIZACION"
  | "ONBOARDING"
  | "RECUPERACION"
  | "NINGUNA";

export interface DecisionMensaje {
  intencion: Intencion;
  enviar: boolean;
  /** Cross-sell: no gastar marketing; enviar solo si hay ventana de 24h gratis. */
  soloSiVentanaGratis?: boolean;
  /** Win-back: requiere que el dueño lo apruebe (campana); no se envía solo. */
  requiereAprobacionDueno?: boolean;
}

export interface DatosDecision {
  segmento: Segmento;
  ritmo: RitmoProducto;
  /** El recordatorio de recompra ya toca (nextReminderAt <= hoy) para REORDER. */
  vencido: boolean;
}

const NO_ENVIAR: DecisionMensaje = { intencion: "NINGUNA", enviar: false };

export function elegirIntencion({
  segmento,
  ritmo,
  vencido,
}: DatosDecision): DecisionMensaje {
  // En riesgo manda sobre todo: win-back con aprobación del dueño.
  if (segmento === "EN_RIESGO") {
    return {
      intencion: "RECUPERACION",
      enviar: true,
      requiereAprobacionDueno: true,
    };
  }

  // Nuevo: engancharlo/convertirlo (onboarding + cupón). Aquí el marketing paga.
  if (segmento === "NUEVO") {
    return { intencion: "ONBOARDING", enviar: true };
  }

  // Fiel: casi mudo.
  if (segmento === "FIEL") {
    // Frecuente (agua): nada de recordatorio; cross-sell solo por ventana gratis.
    if (ritmo === "FRECUENTE") {
      return { intencion: "CROSS_SELL", enviar: true, soloSiVentanaGratis: true };
    }
    // Reorder (gas): recordatorio solo cuando toca; si no, silencio.
    if (vencido) return { intencion: "RECORDATORIO", enviar: true };
    return NO_ENVIAR;
  }

  return NO_ENVIAR;
}
