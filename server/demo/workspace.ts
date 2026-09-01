import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { imageStorage } from "@/server/storage/images";

const DEMO_PREFIX = "demo-";

export function isDemoOrganizationId(organizationId: string | null | undefined) {
  return Boolean(organizationId?.startsWith(`${DEMO_PREFIX}org-`));
}

export async function createDemoWorkspace() {
  const key = randomUUID();
  const organizationId = `${DEMO_PREFIX}org-${key}`;
  const userId = `${DEMO_PREFIX}user-${key}`;
  const requestId = `${DEMO_PREFIX}request-${key}`;
  const password = `${randomUUID()}Aa1!`;
  const email = `operator+${key}@demo.onyxjets.com`;
  const now = new Date();
  const departureDate = new Date(now.getTime() + 7 * 24 * 60 * 60_000);

  await prisma.$transaction(async (transaction) => {
    const organization = await transaction.organization.create({
      data: {
        id: organizationId,
        legalName: "Onyx Demo Aviation Inc.",
        displayName: "Onyx Demo Operator",
        organizationType: "OPERATOR",
        website: "https://www.onyxjets.com",
        supportEmail: email,
        quoteEmail: email,
        phone: "+1 416 555 0199",
        country: "Canada",
        active: true,
        approved: true,
        internalNotes: "Ephemeral, session-isolated demonstration workspace.",
      },
    });
    const user = await transaction.user.create({
      data: {
        id: userId,
        name: "Demo Operator",
        email,
        phone: "+1 416 555 0199",
        passwordHash: await hash(password, 10),
        role: "PROVIDER",
        organizationId: organization.id,
      },
    });
    const integration = await transaction.providerIntegration.create({
      data: {
        organizationId: organization.id,
        integrationType: "PROVIDER_PORTAL",
        status: "CONNECTED",
      },
    });
    await transaction.providerCoverage.create({
      data: {
        organizationId: organization.id,
        homeAirport: "Toronto Pearson International Airport",
        airportCode: "YYZ",
        country: "Canada",
        region: "North America",
        maximumRangeNm: 5000,
        aircraftCategories: ["LIGHT_JET", "MIDSIZE_JET", "SUPER_MIDSIZE_JET", "HEAVY_JET"],
        minimumPassengers: 1,
        maximumPassengers: 16,
        domesticFlights: true,
        internationalFlights: true,
      },
    });
    await transaction.fleetAircraft.createMany({
      data: [
        { organizationId: organization.id, aircraftCategory: "MIDSIZE_JET", manufacturer: "Embraer", model: "Praetor 500", year: 2022, tailNumber: "C-ONXD", passengerCapacity: 9, cabinHeight: "6 ft", baggageCapacity: "150 cu ft", wifiAvailable: true, petFriendly: true, homeAirportCode: "YYZ" },
        { organizationId: organization.id, aircraftCategory: "SUPER_MIDSIZE_JET", manufacturer: "Bombardier", model: "Challenger 350", year: 2021, tailNumber: "C-DMO2", passengerCapacity: 10, cabinHeight: "6 ft", baggageCapacity: "106 cu ft", wifiAvailable: true, petFriendly: false, homeAirportCode: "YYZ" },
      ],
    });
    const request = await transaction.charterRequest.create({
      data: {
        id: requestId,
        requestNumber: `DEMO-${key.slice(0, 8).toUpperCase()}`,
        status: "DISTRIBUTED",
        tripType: "ONE_WAY",
        customerFirstName: "Alex",
        customerLastName: "Morgan",
        customerEmail: "traveller@example.test",
        customerPhone: "+1 647 555 0142",
        companyName: "Example Holdings",
        preferredContactMethod: "EMAIL",
        totalPassengers: 6,
        adults: 6,
        aircraftPreference: "MIDSIZE_JET",
        baggageDetails: "Six carry-on bags and four checked bags",
        cateringRequired: true,
        wifiRequired: true,
        groundTransportationRequired: true,
        nearbyAirportsAllowed: true,
        emptyLegAllowed: true,
        specialRequests: "Quiet cabin preferred for an executive team.",
        contactConsent: true,
        termsAcceptedAt: now,
        privacyAcceptedAt: now,
        flightLegs: {
          create: {
            sequence: 0,
            departureInput: "Toronto Pearson International Airport",
            departureAirportCode: "YYZ",
            departureAirportName: "Toronto Pearson International Airport",
            departureCity: "Toronto",
            departureLatitude: 43.6777,
            departureLongitude: -79.6248,
            arrivalInput: "Teterboro Airport",
            arrivalAirportCode: "TEB",
            arrivalAirportName: "Teterboro Airport",
            arrivalCity: "Teterboro",
            arrivalLatitude: 40.8501,
            arrivalLongitude: -74.0608,
            departureDate,
            departureTime: "10:30",
            timeFlexibilityMinutes: 60,
            estimatedDistanceNm: 309,
            estimatedFlightTimeMinutes: 82,
          },
        },
      },
    });
    await transaction.requestDistribution.create({
      data: {
        charterRequestId: request.id,
        organizationId: organization.id,
        providerIntegrationId: integration.id,
        status: "DELIVERED",
        deliveryMethod: "PROVIDER_PORTAL",
        matchingScore: 95,
        matchingReasons: ["Home region match", "Aircraft category match", "Capacity match"],
        idempotencyKey: `demo:${key}`,
        sentAt: now,
        deliveredAt: now,
        quoteDeadline: new Date(now.getTime() + 8 * 60 * 60_000),
        providerReference: `ONYX-DEMO-${key.slice(0, 6).toUpperCase()}`,
      },
    });
    await transaction.auditLog.create({
      data: {
        userId: user.id,
        action: "DEMO_WORKSPACE_CREATED",
        entityType: "Organization",
        entityId: organization.id,
      },
    });
  });

  return { userId, organizationId, email, password };
}

export async function deleteDemoWorkspace(organizationId: string, userId?: string) {
  if (!isDemoOrganizationId(organizationId)) return;
  const distributions = await prisma.requestDistribution.findMany({
    where: { organizationId },
    select: {
      charterRequestId: true,
      quotes: { select: { aircraftImages: { select: { storageKey: true } } } },
    },
  });
  const storageKeys = distributions.flatMap((item) => item.quotes.flatMap((quote) => quote.aircraftImages.map((image) => image.storageKey)));
  await Promise.allSettled(storageKeys.map((key) => imageStorage.remove(key)));
  const requestIds = [...new Set(distributions.map((item) => item.charterRequestId))];

  await prisma.$transaction(async (transaction) => {
    await transaction.quote.deleteMany({ where: { organizationId } });
    await transaction.requestDistribution.deleteMany({ where: { organizationId } });
    if (requestIds.length) await transaction.charterRequest.deleteMany({ where: { id: { in: requestIds } } });
    if (userId) await transaction.user.deleteMany({ where: { id: userId, organizationId } });
    else await transaction.user.deleteMany({ where: { organizationId } });
    await transaction.organization.deleteMany({ where: { id: organizationId } });
  });
}

export async function deleteExpiredDemoWorkspaces() {
  const cutoff = new Date(Date.now() - 12 * 60 * 60_000);
  const expired = await prisma.organization.findMany({
    where: { id: { startsWith: `${DEMO_PREFIX}org-` }, createdAt: { lt: cutoff } },
    select: { id: true },
    take: 20,
  });
  await Promise.allSettled(expired.map((organization) => deleteDemoWorkspace(organization.id)));
}
