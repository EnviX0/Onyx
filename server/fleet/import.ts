import type { ProviderIntegration } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/server/security/encryption";
import { assertSafeOutboundUrl } from "@/server/security/outbound-url";

type JsonObject = Record<string, unknown>;
function path(source: unknown, raw: unknown) {
  if (typeof raw !== "string") return undefined;
  const normalized = raw.replace(/^\$\.?/, "");
  return normalized
    .split(".")
    .filter(Boolean)
    .reduce<unknown>((current, key) => {
      if (Array.isArray(current) && /^\d+$/.test(key))
        return current[Number(key)];
      return current && typeof current === "object"
        ? (current as JsonObject)[key]
        : undefined;
    }, source);
}
function value(
  item: JsonObject,
  mapping: JsonObject,
  field: string,
  aliases: string[],
) {
  const mapped = path(item, mapping[field]);
  if (mapped !== undefined) return mapped;
  for (const alias of aliases)
    if (item[alias] !== undefined) return item[alias];
}
const importedAircraft = z.object({
  externalId: z.coerce.string().min(1).max(200),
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
  manufacturer: z.coerce.string().min(1).max(100),
  model: z.coerce.string().min(1).max(100),
  year: z.coerce
    .number()
    .int()
    .min(1950)
    .max(new Date().getUTCFullYear() + 1)
    .nullable()
    .optional(),
  tailNumber: z.coerce.string().max(30).nullable().optional(),
  passengerCapacity: z.coerce.number().int().min(1).max(500),
  cabinHeight: z.coerce.string().max(100).nullable().optional(),
  baggageCapacity: z.coerce.string().max(500).nullable().optional(),
  wifiAvailable: z.coerce.boolean().nullable().optional(),
  petFriendly: z.coerce.boolean().nullable().optional(),
  homeAirportCode: z.coerce.string().max(4).nullable().optional(),
  active: z.coerce.boolean().default(true),
});

function headersFor(integration: ProviderIntegration) {
  const headers = new Headers({
    Accept: "application/json",
    "User-Agent": "Onyx-Fleet-Importer/1.0",
  });
  if (
    integration.authenticationType === "BEARER_TOKEN" &&
    integration.encryptedApiKey
  )
    headers.set(
      "Authorization",
      `Bearer ${decryptSecret(integration.encryptedApiKey)}`,
    );
  if (
    integration.authenticationType === "API_KEY_HEADER" &&
    integration.encryptedApiKey
  )
    headers.set(
      integration.apiKeyHeaderName || "X-API-Key",
      decryptSecret(integration.encryptedApiKey),
    );
  if (
    integration.authenticationType === "BASIC_AUTH" &&
    integration.encryptedBasicAuthPassword
  )
    headers.set(
      "Authorization",
      `Basic ${Buffer.from(`${integration.basicAuthUsername || ""}:${decryptSecret(integration.encryptedBasicAuthPassword)}`).toString("base64")}`,
    );
  if (integration.customHeadersEncrypted)
    for (const [name, entry] of Object.entries(
      JSON.parse(decryptSecret(integration.customHeadersEncrypted)) as Record<
        string,
        string
      >,
    ))
      headers.set(name, entry);
  return headers;
}

export async function importOperatorFleet(integration: ProviderIntegration) {
  if (!integration.apiBaseUrl || !integration.fleetEndpoint)
    throw new Error("FLEET_API_NOT_CONFIGURED");
  const endpoint = new URL(
    integration.fleetEndpoint,
    integration.apiBaseUrl,
  ).toString();
  const url = await assertSafeOutboundUrl(endpoint);
  const response = await fetch(url, {
    headers: headersFor(integration),
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`FLEET_API_HTTP_${response.status}`);
  const text = await response.text();
  if (Buffer.byteLength(text) > 2_000_000)
    throw new Error("FLEET_RESPONSE_TOO_LARGE");
  const payload: unknown = JSON.parse(text);
  const mapping =
    integration.fleetResponseMapping &&
    typeof integration.fleetResponseMapping === "object" &&
    !Array.isArray(integration.fleetResponseMapping)
      ? (integration.fleetResponseMapping as JsonObject)
      : {};
  const rawItems = mapping.items
    ? path(payload, mapping.items)
    : Array.isArray(payload)
      ? payload
      : ((payload as JsonObject)?.aircraft ?? (payload as JsonObject)?.data);
  if (!Array.isArray(rawItems)) throw new Error("FLEET_ITEMS_NOT_FOUND");
  if (rawItems.length > 500) throw new Error("FLEET_ITEM_LIMIT");
  const parsed = rawItems.map((raw) => {
    if (!raw || typeof raw !== "object")
      throw new Error("FLEET_AIRCRAFT_INVALID");
    const item = raw as JsonObject;
    return importedAircraft.parse({
      externalId: value(item, mapping, "externalId", [
        "id",
        "aircraftId",
        "uuid",
      ]),
      aircraftCategory: value(item, mapping, "aircraftCategory", [
        "aircraftCategory",
        "category",
      ]),
      manufacturer: value(item, mapping, "manufacturer", [
        "manufacturer",
        "make",
      ]),
      model: value(item, mapping, "model", ["model"]),
      year: value(item, mapping, "year", ["year"]),
      tailNumber: value(item, mapping, "tailNumber", [
        "tailNumber",
        "registration",
      ]),
      passengerCapacity: value(item, mapping, "passengerCapacity", [
        "passengerCapacity",
        "capacity",
        "seats",
      ]),
      cabinHeight: value(item, mapping, "cabinHeight", ["cabinHeight"]),
      baggageCapacity: value(item, mapping, "baggageCapacity", [
        "baggageCapacity",
      ]),
      wifiAvailable: value(item, mapping, "wifiAvailable", [
        "wifiAvailable",
        "wifi",
      ]),
      petFriendly: value(item, mapping, "petFriendly", ["petFriendly"]),
      homeAirportCode: value(item, mapping, "homeAirportCode", [
        "homeAirportCode",
        "baseAirport",
      ]),
      active: value(item, mapping, "active", ["active"]) ?? true,
    });
  });
  const syncedAt = new Date();
  await prisma.$transaction(
    parsed.map((aircraft) =>
      prisma.fleetAircraft.upsert({
        where: {
          organizationId_externalId: {
            organizationId: integration.organizationId,
            externalId: aircraft.externalId,
          },
        },
        create: {
          ...aircraft,
          organizationId: integration.organizationId,
          source: "API",
          lastSyncedAt: syncedAt,
        },
        update: { ...aircraft, source: "API", lastSyncedAt: syncedAt },
      }),
    ),
  );
  return parsed.length;
}
