/**
 * Entrega del enlace de recuperación de contraseña.
 *
 * Abstraído a propósito (mismo patrón que storage.ts): hoy no hay proveedor de
 * correo, así que en dev se registra el enlace en consola y se devuelve para
 * mostrarlo en pantalla. En producción se enchufa un email (Resend/SMTP) que
 * devuelva `{}` (sin `devUrl`), sin tocar el resto del código.
 * Ver [[yunta-infraestructura]].
 */

export interface ResetDelivery {
  /** Entrega el enlace. Devuelve `devUrl` solo si es seguro mostrarlo (dev). */
  send(opts: { email: string; resetUrl: string }): Promise<{ devUrl?: string }>;
}

// Dev: no envía nada real; registra el enlace y lo devuelve para mostrarlo.
class ConsoleResetDelivery implements ResetDelivery {
  async send({ email, resetUrl }: { email: string; resetUrl: string }) {
    console.log(`[reset] Enlace de recuperación para ${email}: ${resetUrl}`);
    return { devUrl: resetUrl };
  }
}

// TODO (producción): EmailResetDelivery (Resend/SMTP) leyendo keys del .env.
// Se selecciona aquí según el proveedor cuando se configure el despliegue.
export function getResetDelivery(): ResetDelivery {
  return new ConsoleResetDelivery();
}
