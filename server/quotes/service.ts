import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computedProviderTotal, type QuoteInput } from "./validation";
export async function saveProviderQuote(
  input: QuoteInput,
  scope: { organizationId: string; userId?: string },
) {
  const distribution = await prisma.requestDistribution.findFirst({
    where: {
      id: input.distributionId,
      organizationId: scope.organizationId,
      status: { notIn: ["CANCELLED", "DECLINED", "EXPIRED"] },
    },
    include: { charterRequest: true },
  });
  if (!distribution) throw new Error("DISTRIBUTION_NOT_AVAILABLE");
  if (distribution.quoteDeadline <= new Date())
    throw new Error("DISTRIBUTION_EXPIRED");
  const existing = input.quoteId
    ? await prisma.quote.findFirst({
        where: {
          id: input.quoteId,
          requestDistributionId: distribution.id,
          organizationId: scope.organizationId,
        },
      })
    : null;
  if (input.quoteId && !existing) throw new Error("QUOTE_NOT_FOUND");
  if (
    existing &&
    !["DRAFT", "SUBMITTED", "UNDER_REVIEW"].includes(existing.status)
  )
    throw new Error("QUOTE_LOCKED");
  if (existing && existing.validUntil <= new Date())
    throw new Error("QUOTE_EXPIRED");
  const fleetAircraft = input.fleetAircraftId
    ? await prisma.fleetAircraft.findFirst({
        where: {
          id: input.fleetAircraftId,
          organizationId: scope.organizationId,
          active: true,
        },
      })
    : null;
  if (input.fleetAircraftId && !fleetAircraft)
    throw new Error("FLEET_AIRCRAFT_NOT_FOUND");
  const computed = computedProviderTotal(input);
  const total =
    input.providerTotalOverridden && input.totalProviderPrice !== undefined
      ? input.totalProviderPrice
      : computed;
  const status =
    input.intent === "SUBMIT" ? ("UNDER_REVIEW" as const) : ("DRAFT" as const);
  return prisma.$transaction(async (transaction) => {
    const data = {
      providerQuoteReference: input.providerQuoteReference || null,
      fleetAircraftId: fleetAircraft?.id || null,
      status,
      currency: input.currency,
      providerBasePrice: new Prisma.Decimal(input.providerBasePrice),
      taxes: new Prisma.Decimal(input.taxes),
      fees: new Prisma.Decimal(input.fees),
      positioningFees: new Prisma.Decimal(input.positioningFees),
      deicingEstimate: new Prisma.Decimal(input.deicingEstimate),
      cateringEstimate: new Prisma.Decimal(input.cateringEstimate),
      totalProviderPrice: new Prisma.Decimal(total),
      providerTotalOverridden: input.providerTotalOverridden,
      aircraftCategory: input.aircraftCategory,
      aircraftManufacturer: input.aircraftManufacturer,
      aircraftModel: input.aircraftModel,
      aircraftYear: input.aircraftYear,
      tailNumber: input.tailNumber || null,
      passengerCapacity: input.passengerCapacity,
      cabinHeight: input.cabinHeight || null,
      baggageCapacity: input.baggageCapacity || null,
      wifiAvailable:
        input.wifiAvailable === "UNKNOWN"
          ? null
          : input.wifiAvailable === "YES",
      petFriendly:
        input.petFriendly === "UNKNOWN" ? null : input.petFriendly === "YES",
      flightTimeMinutes: input.flightTimeMinutes,
      numberOfStops: input.numberOfStops,
      fuelStopDetails: input.fuelStopDetails || null,
      cancellationPolicy: input.cancellationPolicy,
      includedServices: input.includedServices || null,
      excludedServices: input.excludedServices || null,
      providerNotes: input.providerNotes || null,
      validUntil: new Date(input.validUntil),
      availabilitySubjectToConfirmation: true,
      accuracyConfirmed: input.accuracyConfirmed,
      substitutionTermsConfirmed: input.substitutionTermsConfirmed,
      authorityConfirmed: input.authorityConfirmed,
      submittedAt:
        input.intent === "SUBMIT" ? new Date() : existing?.submittedAt,
    };
    const quote = existing
      ? await transaction.quote.update({ where: { id: existing.id }, data })
      : await transaction.quote.create({
          data: {
            ...data,
            charterRequestId: distribution.charterRequestId,
            organizationId: scope.organizationId,
            requestDistributionId: distribution.id,
          },
        });
    if (input.intent === "SUBMIT")
      await transaction.requestDistribution.update({
        where: { id: distribution.id },
        data: { status: "RESPONDED", respondedAt: new Date() },
      });
    await transaction.auditLog.create({
      data: {
        userId: scope.userId,
        action: existing
          ? "PROVIDER_QUOTE_UPDATED"
          : input.intent === "SUBMIT"
            ? "PROVIDER_QUOTE_SUBMITTED"
            : "PROVIDER_QUOTE_DRAFTED",
        entityType: "Quote",
        entityId: quote.id,
        previousData: existing
          ? {
              status: existing.status,
              totalProviderPrice: existing.totalProviderPrice.toString(),
            }
          : undefined,
        newData: {
          status: quote.status,
          totalProviderPrice: quote.totalProviderPrice.toString(),
          providerTotalOverridden: quote.providerTotalOverridden,
          organizationId: scope.organizationId,
        },
      },
    });
    return quote;
  });
}
