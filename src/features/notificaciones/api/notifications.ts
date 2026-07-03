import { getTenantContext } from "@/features/negocio/api/business";

/** Notificación para la campana del dueño (hoy: win-back). */
export type NotificationDTO = {
  id: string;
  title: string;
  body: string;
  customerId: string | null;
};

/** Notificaciones PENDIENTES del negocio en sesión (para la campana del inicio). */
export async function getPendingNotifications(): Promise<NotificationDTO[]> {
  const ctx = await getTenantContext();
  if (!ctx) return [];
  return ctx.db.notification.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, title: true, body: true, customerId: true },
  });
}
