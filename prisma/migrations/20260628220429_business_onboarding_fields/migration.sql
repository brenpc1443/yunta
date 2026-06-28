/*
  Warnings:

  - You are about to drop the column `phone` on the `Business` table. All the data in the column will be lost.
  - Added the required column `ownerEmail` to the `Business` table without a default value. This is not possible if the table is not empty.

*/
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
    "rewardsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "rewardThreshold" INTEGER NOT NULL DEFAULT 10,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Business" ("createdAt", "id", "name", "ownerName", "rewardThreshold", "updatedAt") SELECT "createdAt", "id", "name", "ownerName", "rewardThreshold", "updatedAt" FROM "Business";
DROP TABLE "Business";
ALTER TABLE "new_Business" RENAME TO "Business";
CREATE UNIQUE INDEX "Business_ownerEmail_key" ON "Business"("ownerEmail");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
