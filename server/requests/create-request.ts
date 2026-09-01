import { createHash, randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { airportService, estimateRoute } from "@/server/airports/service";
import type { CharterRequestInput } from "@/lib/validation/charter-request";

function requestNumber() { return `ONX-${new Date().getUTCFullYear()}-${randomInt(0, 1_000_000).toString().padStart(6, "0")}`; }
export function hashSubmissionAddress(address: string) { return env.SUBMISSION_HASH_SECRET ? createHash("sha256").update(`${env.SUBMISSION_HASH_SECRET}:${address}`).digest("hex") : undefined; }

export async function createCharterRequest(input: CharterRequestInput, ipHash?: string) {
  const legs = await Promise.all(input.legs.map(async (leg, sequence) => {
    const departure = await airportService.findByCode(leg.departure.code); const arrival = await airportService.findByCode(leg.arrival.code);
    if (!departure || !arrival) throw new Error("AIRPORT_NOT_FOUND");
    const estimate = estimateRoute(departure, arrival);
    return { sequence, departureInput: leg.departure.originalInput, departureAirportCode: departure.iataCode || departure.icaoCode, departureAirportName: departure.name, departureCity: departure.city, departureLatitude: departure.latitude, departureLongitude: departure.longitude, arrivalInput: leg.arrival.originalInput, arrivalAirportCode: arrival.iataCode || arrival.icaoCode, arrivalAirportName: arrival.name, arrivalCity: arrival.city, arrivalLatitude: arrival.latitude, arrivalLongitude: arrival.longitude, departureDate: new Date(`${leg.departureDate}T12:00:00Z`), departureTime: leg.departureTime, timeFlexibilityMinutes: leg.timeFlexibilityMinutes, estimatedDistanceNm: estimate.distanceNm, estimatedFlightTimeMinutes: estimate.estimatedFlightTimeMinutes };
  }));
  const now = new Date();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const number = requestNumber();
    try {
      return await prisma.$transaction(async (transaction) => {
        const created = await transaction.charterRequest.create({ data: {
        requestNumber: number, status: "AWAITING_REVIEW", tripType: input.tripType, customerFirstName: input.firstName, customerLastName: input.lastName, customerEmail: input.email, customerPhone: input.phone, companyName: input.companyName || null, preferredContactMethod: input.preferredContactMethod,
        totalPassengers: input.adults + input.children + input.infants, adults: input.adults, children: input.children, infants: input.infants, aircraftPreference: input.aircraftPreference, baggageDetails: input.baggageDetails || null, oversizedBaggage: input.oversizedBaggage, sportsEquipment: input.sportsEquipment || null, petDetails: input.petDetails || null, cateringRequired: input.cateringRequired, wifiRequired: input.wifiRequired, groundTransportationRequired: input.groundTransportationRequired, accessibilityDetails: input.accessibilityDetails || null,
        budgetMinimum: input.budgetMinimum, budgetMaximum: input.budgetMaximum, nearbyAirportsAllowed: input.nearbyAirportsAllowed, emptyLegAllowed: input.emptyLegAllowed, specialRequests: input.specialRequests || null, marketingConsent: input.marketingConsent, contactConsent: input.contactConsent, termsAcceptedAt: now, privacyAcceptedAt: now, submissionIpHash: ipHash,
        flightLegs: { create: legs }, consentRecords: { create: [{ consentType: "TERMS", granted: true, policyVersion: "2026-07-01" }, { consentType: "PRIVACY", granted: true, policyVersion: "2026-07-01" }, { consentType: "CONTACT", granted: true, policyVersion: "2026-07-01" }, { consentType: "MARKETING", granted: input.marketingConsent, policyVersion: "2026-07-01" }] },
        }, include: { flightLegs: { orderBy: { sequence: "asc" } } } });
        await transaction.job.create({ data: { type: "PROVIDER_MATCHING_REQUESTED", payload: { charterRequestId: created.id }, idempotencyKey: `provider-matching:${created.id}` } });
        return created;
      });
    } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue; throw error; }
  }
  throw new Error("REQUEST_NUMBER_GENERATION_FAILED");
}
