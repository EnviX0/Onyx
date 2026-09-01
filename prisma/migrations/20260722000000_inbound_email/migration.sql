CREATE TABLE "InboundEmail" (
  "id" TEXT NOT NULL,
  "resendEmailId" TEXT NOT NULL,
  "resendEventId" TEXT NOT NULL,
  "sender" TEXT NOT NULL,
  "recipients" TEXT[],
  "cc" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "bcc" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "replyTo" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "subject" TEXT NOT NULL,
  "textBody" TEXT,
  "htmlBody" TEXT,
  "headers" JSONB,
  "attachments" JSONB,
  "receivedAt" TIMESTAMP(3) NOT NULL,
  "readAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "InboundEmail_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "InboundEmail_resendEmailId_key" ON "InboundEmail"("resendEmailId");
CREATE UNIQUE INDEX "InboundEmail_resendEventId_key" ON "InboundEmail"("resendEventId");
CREATE INDEX "InboundEmail_archivedAt_receivedAt_idx" ON "InboundEmail"("archivedAt", "receivedAt");
CREATE INDEX "InboundEmail_readAt_receivedAt_idx" ON "InboundEmail"("readAt", "receivedAt");
