-- CreateTable
CREATE TABLE "AvisoConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "format" TEXT NOT NULL DEFAULT 'TEXT_BUTTONS',
    "templateName" TEXT,
    "headerImageUrl" TEXT,
    "data" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "businessId" TEXT NOT NULL,
    CONSTRAINT "AvisoConfig_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
-- CreateIndex
CREATE UNIQUE INDEX "AvisoConfig_businessId_key" ON "AvisoConfig"("businessId");
