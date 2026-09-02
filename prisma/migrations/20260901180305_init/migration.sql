-- DropForeignKey
ALTER TABLE "ProviderIntegrationEvent" DROP CONSTRAINT "ProviderIntegrationEvent_requestDistributionId_fkey";

-- RenameIndex
ALTER INDEX "CustomerInteraction_charterRequestId_interactionType_createdAt_" RENAME TO "CustomerInteraction_charterRequestId_interactionType_create_idx";
