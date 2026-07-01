/**
 * Disparador HTTP del motor automático de avisos.
 *
 * Protegido con `CRON_SECRET` (variable de entorno). En producción lo llama un
 * scheduler externo (Vercel Cron, cron-job.org, etc.) — swappable — que manda
 * `Authorization: Bearer <CRON_SECRET>` (o `?secret=<CRON_SECRET>`).
 *
 * Sin `CRON_SECRET` configurado el endpoint queda CERRADO (401): nunca se
 * dispara por accidente. Acepta GET (Vercel Cron) y POST.
 *
 * `?dryRun=1` corre en simulación (no envía, no escribe).
 */

import { runReminderCron } from "@/lib/reminder-engine";

export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const auth = req.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const query = new URL(req.url).searchParams.get("secret");
  return bearer === secret || query === secret;
}

async function handle(req: Request): Promise<Response> {
  if (!authorized(req)) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }
  const dryRun = ["1", "true"].includes(
    new URL(req.url).searchParams.get("dryRun") ?? ""
  );
  const summary = await runReminderCron({ dryRun });
  return Response.json(summary);
}

export async function GET(req: Request): Promise<Response> {
  return handle(req);
}

export async function POST(req: Request): Promise<Response> {
  return handle(req);
}
