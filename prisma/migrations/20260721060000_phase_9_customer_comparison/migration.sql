ALTER TABLE "Quote" ADD COLUMN "customerOptionCode" TEXT;
UPDATE "Quote" SET "customerOptionCode" = md5(random()::text || clock_timestamp()::text || "id") WHERE "customerOptionCode" IS NULL;
ALTER TABLE "Quote" ALTER COLUMN "customerOptionCode" SET NOT NULL;
CREATE UNIQUE INDEX "Quote_customerOptionCode_key" ON "Quote"("customerOptionCode");

CREATE TABLE "CustomerAccessToken" (
  "id" TEXT NOT NULL,
  "charterRequestId" TEXT NOT NULL,
  "hashedToken" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "lastAccessedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerAccessToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomerAccessToken_hashedToken_key" ON "CustomerAccessToken"("hashedToken");
CREATE INDEX "CustomerAccessToken_charterRequestId_expiresAt_idx" ON "CustomerAccessToken"("charterRequestId", "expiresAt");
CREATE INDEX "CustomerAccessToken_expiresAt_idx" ON "CustomerAccessToken"("expiresAt");
ALTER TABLE "CustomerAccessToken" ADD CONSTRAINT "CustomerAccessToken_charterRequestId_fkey" FOREIGN KEY ("charterRequestId") REFERENCES "CharterRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CustomerInteraction" (
  "id" TEXT NOT NULL,
  "charterRequestId" TEXT NOT NULL,
  "quoteId" TEXT,
  "interactionType" TEXT NOT NULL,
  "additionalDetails" TEXT,
  "ipAddressHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerInteraction_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CustomerInteraction_charterRequestId_interactionType_createdAt_idx" ON "CustomerInteraction"("charterRequestId", "interactionType", "createdAt");
CREATE INDEX "CustomerInteraction_quoteId_idx" ON "CustomerInteraction"("quoteId");
ALTER TABLE "CustomerInteraction" ADD CONSTRAINT "CustomerInteraction_charterRequestId_fkey" FOREIGN KEY ("charterRequestId") REFERENCES "CharterRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CustomerInteraction" ADD CONSTRAINT "CustomerInteraction_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;
