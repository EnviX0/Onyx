import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
export const fleetAircraftSchema = z.object({
  aircraftId: z.string().max(64).optional().or(z.literal("")),
  aircraftCategory: z.enum(["TURBOPROP","VERY_LIGHT_JET","LIGHT_JET","MIDSIZE_JET","SUPER_MIDSIZE_JET","HEAVY_JET","ULTRA_LONG_RANGE_JET","AIRLINER_GROUP_CHARTER"]),
  manufacturer: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  year: z.coerce.number().int().min(1950).max(new Date().getUTCFullYear() + 1).optional(),
  tailNumber: optionalText(30),
  passengerCapacity: z.coerce.number().int().min(1).max(500),
  cabinHeight: optionalText(100),
  baggageCapacity: optionalText(500),
  wifiAvailable: z.enum(["YES", "NO", "UNKNOWN"]),
  petFriendly: z.enum(["YES", "NO", "UNKNOWN"]),
  homeAirportCode: z.string().trim().toUpperCase().regex(/^([A-Z0-9]{3}|[A-Z0-9]{4})$/).optional().or(z.literal("")),
  notes: optionalText(3000),
  active: z.coerce.boolean(),
});
