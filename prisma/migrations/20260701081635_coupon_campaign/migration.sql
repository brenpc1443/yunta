-- CreateTable
CREATE TABLE "CouponCampaign" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "couponDetail" TEXT NOT NULL,
    "couponCode" TEXT NOT NULL,
    "expiresAt" DATETIME,
    "scheduledFor" DATETIME,
    "budgetCap" REAL,
    "costPerClient" REAL NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "totalCost" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" DATETIME,
    "businessId" TEXT NOT NULL,
    CONSTRAINT "CouponCampaign_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CouponRecipient" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "campaignId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    CONSTRAINT "CouponRecipient_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CouponRecipient_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CouponCampaign_businessId_idx" ON "CouponCampaign"("businessId");

-- CreateIndex
CREATE INDEX "CouponCampaign_status_idx" ON "CouponCampaign"("status");

-- CreateIndex
CREATE INDEX "CouponRecipient_campaignId_idx" ON "CouponRecipient"("campaignId");

-- CreateIndex
CREATE INDEX "CouponRecipient_customerId_idx" ON "CouponRecipient"("customerId");
