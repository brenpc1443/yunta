-- Ventana de servicio de 24h: guardamos cuándo el cliente nos escribió por
-- última vez (lo setea el webhook). Dentro de 24h los mensajes son gratis. Aditiva.

ALTER TABLE "Customer" ADD COLUMN "lastInboundAt" TIMESTAMP(3);
