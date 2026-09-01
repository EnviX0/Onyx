import { z } from "zod";
const money = z.coerce.number().finite().min(0).max(100_000_000);
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));
export const quoteInputSchema = z
  .object({
    distributionId: z.string().min(1).max(64),
    quoteId: z.string().max(64).optional().or(z.literal("")),
    fleetAircraftId: z.string().max(64).optional().or(z.literal("")),
    providerQuoteReference: optionalText(120),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/),
    providerBasePrice: money,
    taxes: money,
    fees: money,
    positioningFees: money,
    deicingEstimate: money,
    cateringEstimate: money,
    totalProviderPrice: money.optional(),
    providerTotalOverridden: z.coerce.boolean(),
    aircraftCategory: z.enum([
      "TURBOPROP",
      "VERY_LIGHT_JET",
      "LIGHT_JET",
      "MIDSIZE_JET",
      "SUPER_MIDSIZE_JET",
      "HEAVY_JET",
      "ULTRA_LONG_RANGE_JET",
      "AIRLINER_GROUP_CHARTER",
    ]),
    aircraftManufacturer: z.string().trim().min(1).max(100),
    aircraftModel: z.string().trim().min(1).max(100),
    aircraftYear: z.coerce
      .number()
      .int()
      .min(1950)
      .max(new Date().getUTCFullYear() + 1)
      .optional(),
    tailNumber: optionalText(30),
    passengerCapacity: z.coerce.number().int().min(1).max(500),
    cabinHeight: optionalText(100),
    baggageCapacity: optionalText(500),
    wifiAvailable: z.enum(["YES", "NO", "UNKNOWN"]),
    petFriendly: z.enum(["YES", "NO", "UNKNOWN"]),
    flightTimeMinutes: z.coerce.number().int().positive().max(10000).optional(),
    numberOfStops: z.coerce.number().int().min(0).max(20),
    fuelStopDetails: optionalText(1000),
    cancellationPolicy: z.string().trim().min(10).max(5000),
    includedServices: optionalText(3000),
    excludedServices: optionalText(3000),
    providerNotes: optionalText(3000),
    validUntil: z.string().datetime({ offset: true }),
    accuracyConfirmed: z.coerce.boolean(),
    availabilityConfirmed: z.coerce.boolean(),
    substitutionTermsConfirmed: z.coerce.boolean(),
    authorityConfirmed: z.coerce.boolean(),
    intent: z.enum(["DRAFT", "SUBMIT"]),
  })
  .superRefine((value, context) => {
    if (value.intent === "SUBMIT") {
      for (const field of [
        "accuracyConfirmed",
        "availabilityConfirmed",
        "substitutionTermsConfirmed",
        "authorityConfirmed",
      ] as const)
        if (!value[field])
          context.addIssue({
            code: "custom",
            path: [field],
            message: "Confirmation is required to submit.",
          });
    }
    if (new Date(value.validUntil) <= new Date())
      context.addIssue({
        code: "custom",
        path: ["validUntil"],
        message: "Expiration must be in the future.",
      });
    if (value.numberOfStops > 0 && !value.fuelStopDetails)
      context.addIssue({
        code: "custom",
        path: ["fuelStopDetails"],
        message: "Provide stop details.",
      });
  });
export type QuoteInput = z.infer<typeof quoteInputSchema>;
export function computedProviderTotal(input: QuoteInput) {
  return Number(
    (
      input.providerBasePrice +
      input.taxes +
      input.fees +
      input.positioningFees +
      input.deicingEstimate +
      input.cateringEstimate
    ).toFixed(2),
  );
}
