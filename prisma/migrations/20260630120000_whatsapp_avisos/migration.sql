-- DropIndex
DROP INDEX "Reminder_customerId_idx";
-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN "whatsappMessageId" TEXT;
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Business" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "ownerEmail" TEXT NOT NULL,
    "ownerName" TEXT,
    "whatsappNumber" TEXT,
    "reminderLeadDays" INTEGER NOT NULL DEFAULT 3,
    "avisoMode" TEXT NOT NULL DEFAULT 'MARKETING',
    "rewardsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "rewardThreshold" INTEGER NOT NULL DEFAULT 10,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Business" ("createdAt", "id", "name", "ownerEmail", "ownerName", "reminderLeadDays", "rewardThreshold", "rewardsEnabled", "updatedAt", "whatsappNumber") SELECT "createdAt", "id", "name", "ownerEmail", "ownerName", "reminderLeadDays", "rewardThreshold", "rewardsEnabled", "updatedAt", "whatsappNumber" FROM "Business";
DROP TABLE "Business";
ALTER TABLE "new_Business" RENAME TO "Business";
CREATE UNIQUE INDEX "Business_ownerEmail_key" ON "Business"("ownerEmail");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
-- CreateIndex
CREATE UNIQUE INDEX "Reminder_customerId_scheduledFor_key" ON "Reminder"("customerId", "scheduledFor");
