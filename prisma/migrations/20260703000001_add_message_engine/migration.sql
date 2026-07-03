-- Motor de mensajes: teléfono opcional + opt-in, intención del recordatorio,
-- y cadencia por (cliente × producto). Migración ADITIVA (sin pérdida de datos).

-- Customer: teléfono opcional + opt-in (dar el número al negocio = consentimiento).
ALTER TABLE "Customer" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "Customer" ADD COLUMN "optInAt" TIMESTAMP(3);

-- Backfill: los clientes que ya tienen teléfono se consideran opt-in desde su alta.
UPDATE "Customer" SET "optInAt" = "createdAt" WHERE "phone" IS NOT NULL;

-- Reminder: intención del motor (RECORDATORIO | CROSS_SELL | FIDELIZACION | ONBOARDING | RECUPERACION).
ALTER TABLE "Reminder" ADD COLUMN "intent" TEXT;

-- ProductCadence: cadencia por (cliente × producto).
CREATE TABLE "ProductCadence" (
    "id" TEXT NOT NULL,
    "avgCycleDays" INTEGER,
    "lastPurchaseAt" TIMESTAMP(3),
    "nextReminderAt" TIMESTAMP(3),
    "intent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "ProductCadence_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductCadence_customerId_productId_key" ON "ProductCadence"("customerId", "productId");
CREATE INDEX "ProductCadence_businessId_idx" ON "ProductCadence"("businessId");
CREATE INDEX "ProductCadence_nextReminderAt_idx" ON "ProductCadence"("nextReminderAt");

ALTER TABLE "ProductCadence" ADD CONSTRAINT "ProductCadence_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductCadence" ADD CONSTRAINT "ProductCadence_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductCadence" ADD CONSTRAINT "ProductCadence_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
