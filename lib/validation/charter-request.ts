import { z } from "zod";

export const airportSelectionSchema = z.object({
  originalInput: z.string().trim().min(2).max(120), code: z.string().trim().min(3).max(4), name: z.string().trim().min(2).max(160), city: z.string().trim().min(1).max(100), latitude: z.number().finite(), longitude: z.number().finite(),
});
export const flightLegSchema = z.object({
  departure: airportSelectionSchema, arrival: airportSelectionSchema,
  departureDate: z.string().date(), departureTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), timeFlexibilityMinutes: z.coerce.number().int().min(0).max(1440),
}).refine((leg) => leg.departure.code !== leg.arrival.code, { message: "Departure and arrival must be different.", path: ["arrival"] });

const optionalText = (maximum: number) => z.string().trim().max(maximum).optional().or(z.literal(""));
export const charterRequestSchema = z.object({
  firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), email: z.string().trim().toLowerCase().email().max(254), phone: z.string().trim().min(7).max(30), companyName: optionalText(120), preferredContactMethod: z.enum(["EMAIL", "PHONE", "TEXT"]),
  tripType: z.enum(["ONE_WAY", "ROUND_TRIP", "MULTI_CITY"]), legs: z.array(flightLegSchema).min(1).max(8),
  adults: z.coerce.number().int().min(1).max(200), children: z.coerce.number().int().min(0).max(200), infants: z.coerce.number().int().min(0).max(50),
  aircraftPreference: z.enum(["NO_PREFERENCE","TURBOPROP","VERY_LIGHT_JET","LIGHT_JET","MIDSIZE_JET","SUPER_MIDSIZE_JET","HEAVY_JET","ULTRA_LONG_RANGE_JET","AIRLINER_GROUP_CHARTER"]),
  baggageDetails: optionalText(500), oversizedBaggage: z.boolean(), sportsEquipment: optionalText(300), petDetails: optionalText(500), cateringRequired: z.boolean(), wifiRequired: z.boolean(), groundTransportationRequired: z.boolean(), accessibilityDetails: optionalText(500),
  budgetMinimum: z.coerce.number().nonnegative().max(100000000).optional(), budgetMaximum: z.coerce.number().positive().max(100000000).optional(), nearbyAirportsAllowed: z.boolean(), emptyLegAllowed: z.boolean(), specialRequests: optionalText(2000),
  termsAccepted: z.boolean().refine(Boolean, "You must accept the terms."), privacyAccepted: z.boolean().refine(Boolean, "You must accept the privacy policy."), contactConsent: z.boolean().refine(Boolean, "Contact consent is required."), marketingConsent: z.boolean(), honeypot: z.string().max(0),
}).superRefine((data, context) => {
  if (data.tripType === "ONE_WAY" && data.legs.length !== 1) context.addIssue({ code: "custom", path: ["legs"], message: "One-way trips require one leg." });
  if (data.tripType === "ROUND_TRIP" && data.legs.length !== 2) context.addIssue({ code: "custom", path: ["legs"], message: "Round trips require two legs." });
  if (data.budgetMinimum && data.budgetMaximum && data.budgetMinimum > data.budgetMaximum) context.addIssue({ code: "custom", path: ["budgetMaximum"], message: "Maximum budget must exceed minimum budget." });
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  data.legs.forEach((leg, index) => { if (new Date(`${leg.departureDate}T00:00:00Z`) < today) context.addIssue({ code: "custom", path: ["legs", index, "departureDate"], message: "Departure date cannot be in the past." }); });
});
export type CharterRequestInput = z.infer<typeof charterRequestSchema>;
