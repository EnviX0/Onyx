-- Existing quotes came from providers directly, so they keep the confirmed default.
CREATE TYPE "QuotePriceBasis" AS ENUM ('ESTIMATE', 'OPERATOR_CONFIRMED');
ALTER TABLE "Quote" ADD COLUMN "priceBasis" "QuotePriceBasis" NOT NULL DEFAULT 'OPERATOR_CONFIRMED',
ADD COLUMN "sourceName" TEXT,
ADD COLUMN "sourceEstimatePrice" DECIMAL(12,2),
ADD COLUMN "operatorConfirmedAt" TIMESTAMP(3);
