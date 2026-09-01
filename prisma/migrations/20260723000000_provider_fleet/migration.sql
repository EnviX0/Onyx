ALTER TABLE "ProviderIntegration" ADD COLUMN "fleetEndpoint" TEXT;
ALTER TABLE "ProviderIntegration" ADD COLUMN "fleetResponseMapping" JSONB;

CREATE TABLE "FleetAircraft" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "externalId" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "aircraftCategory" "AircraftCategory" NOT NULL,
  "manufacturer" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "year" INTEGER,
  "tailNumber" TEXT,
  "passengerCapacity" INTEGER NOT NULL,
  "cabinHeight" TEXT,
  "baggageCapacity" TEXT,
  "wifiAvailable" BOOLEAN,
  "petFriendly" BOOLEAN,
  "homeAirportCode" TEXT,
  "notes" TEXT,
  "source" TEXT NOT NULL DEFAULT 'MANUAL',
  "lastSyncedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FleetAircraft_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Quote" ADD COLUMN "fleetAircraftId" TEXT;
CREATE UNIQUE INDEX "FleetAircraft_organizationId_externalId_key" ON "FleetAircraft"("organizationId", "externalId");
CREATE INDEX "FleetAircraft_organizationId_active_idx" ON "FleetAircraft"("organizationId", "active");
CREATE INDEX "FleetAircraft_organizationId_manufacturer_model_idx" ON "FleetAircraft"("organizationId", "manufacturer", "model");
CREATE INDEX "Quote_fleetAircraftId_idx" ON "Quote"("fleetAircraftId");
ALTER TABLE "FleetAircraft" ADD CONSTRAINT "FleetAircraft_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_fleetAircraftId_fkey" FOREIGN KEY ("fleetAircraftId") REFERENCES "FleetAircraft"("id") ON DELETE SET NULL ON UPDATE CASCADE;
