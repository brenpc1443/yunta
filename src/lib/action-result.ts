/**
 * Resultado estándar de una Server Action: éxito, o error con mensaje para
 * mostrarle al usuario (toast). Compartido por todas las features.
 */
export type ActionResult = { ok: true } | { ok: false; error: string };
