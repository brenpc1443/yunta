-- Cadencia por (cliente × CATEGORÍA): el modelo vigente del motor. La marca es
-- intercambiable, así que la cadencia se aprende por categoría ("gas", "agua"),
-- no por producto. Guarda también la desviación estándar del intervalo
-- (regularidad del cliente). Reemplaza en uso a ProductCadence (que queda por
-- ahora en la BD, sin uso, para borrar en una migración posterior). Aditiva.

CREATE TABLE "CategoryCadence" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "avgCycleDays" INTEGER,
    "cycleStdDev" INTEGER,
    "lastPurchaseAt" TIMESTAMP(3),
    "nextReminderAt" TIMESTAMP(3),
    "intent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,

    CONSTRAINT "CategoryCadence_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CategoryCadence_customerId_category_key" ON "CategoryCadence"("customerId", "category");
CREATE INDEX "CategoryCadence_businessId_idx" ON "CategoryCadence"("businessId");
CREATE INDEX "CategoryCadence_nextReminderAt_idx" ON "CategoryCadence"("nextReminderAt");

ALTER TABLE "CategoryCadence" ADD CONSTRAINT "CategoryCadence_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CategoryCadence" ADD CONSTRAINT "CategoryCadence_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
