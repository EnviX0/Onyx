"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { fleetAircraftSchema } from "@/server/fleet/validation";
import { importOperatorFleet } from "@/server/fleet/import";
import { encryptSecret } from "@/server/security/encryption";
import { z } from "zod";

const apiConfigurationSchema = z.object({
  apiBaseUrl: z.string().url().max(500),
  fleetEndpoint: z.string().trim().min(1).max(500),
  authenticationType: z.enum([
    "NONE",
    "BEARER_TOKEN",
    "API_KEY_HEADER",
    "BASIC_AUTH",
  ]),
  apiKeyHeaderName: z.string().trim().max(100).optional().or(z.literal("")),
  basicAuthUsername: z.string().trim().max(200).optional().or(z.literal("")),
  apiKey: z.string().max(2000).optional().or(z.literal("")),
  basicAuthPassword: z.string().max(2000).optional().or(z.literal("")),
  fleetResponseMapping: z.string().max(20000).optional().or(z.literal("")),
});

const optional = (value: string | undefined) => value || null;
export async function saveFleetAircraft(formData: FormData) {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId)
    throw new Error("Provider organization required");
  const parsed = fleetAircraftSchema.safeParse({
    ...Object.fromEntries(formData),
    active: formData.has("active"),
    year: formData.get("year") || undefined,
  });
  if (!parsed.success) redirect("/dashboard/fleet?error=validation");
  const { aircraftId, wifiAvailable, petFriendly, ...values } = parsed.data;
  const data = {
    ...values,
    tailNumber: optional(values.tailNumber),
    cabinHeight: optional(values.cabinHeight),
    baggageCapacity: optional(values.baggageCapacity),
    homeAirportCode: optional(values.homeAirportCode),
    notes: optional(values.notes),
    wifiAvailable: wifiAvailable === "UNKNOWN" ? null : wifiAvailable === "YES",
    petFriendly: petFriendly === "UNKNOWN" ? null : petFriendly === "YES",
  };
  if (aircraftId) {
    const existing = await prisma.fleetAircraft.findFirst({
      where: { id: aircraftId, organizationId: session.user.organizationId },
    });
    if (!existing) redirect("/dashboard/fleet?error=not-found");
    await prisma.fleetAircraft.update({ where: { id: existing.id }, data });
  } else
    await prisma.fleetAircraft.create({
      data: { ...data, organizationId: session.user.organizationId },
    });
  revalidatePath("/dashboard/fleet");
  redirect("/dashboard/fleet?saved=1");
}
export async function deleteFleetAircraft(formData: FormData) {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId) return;
  await prisma.fleetAircraft.deleteMany({
    where: {
      id: String(formData.get("aircraftId") || ""),
      organizationId: session.user.organizationId,
    },
  });
  revalidatePath("/dashboard/fleet");
}
export async function importFleet() {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId)
    throw new Error("Provider organization required");
  const integration = await prisma.providerIntegration.findUnique({
    where: { organizationId: session.user.organizationId },
  });
  if (!integration) redirect("/dashboard/fleet?error=not-configured");
  try {
    const count = await importOperatorFleet(integration);
    revalidatePath("/dashboard/fleet");
    redirect(`/dashboard/fleet?imported=${count}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    redirect("/dashboard/fleet?error=import");
  }
}
export async function configureFleetApi(formData: FormData) {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId)
    throw new Error("Provider organization required");
  const parsed = apiConfigurationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/dashboard/fleet?error=configuration");
  let mapping: object | undefined;
  try {
    mapping = parsed.data.fleetResponseMapping
      ? JSON.parse(parsed.data.fleetResponseMapping)
      : undefined;
    if ((mapping && typeof mapping !== "object") || Array.isArray(mapping))
      throw new Error();
  } catch {
    redirect("/dashboard/fleet?error=configuration");
  }
  const data = parsed.data;
  try {
    await prisma.providerIntegration.upsert({
      where: { organizationId: session.user.organizationId },
      create: {
        organizationId: session.user.organizationId,
        integrationType: "API",
        status: "AWAITING_VERIFICATION",
        apiBaseUrl: data.apiBaseUrl,
        fleetEndpoint: data.fleetEndpoint,
        fleetResponseMapping: mapping,
        authenticationType: data.authenticationType,
        apiKeyHeaderName: data.apiKeyHeaderName || null,
        basicAuthUsername: data.basicAuthUsername || null,
        encryptedApiKey: data.apiKey ? encryptSecret(data.apiKey) : null,
        encryptedBasicAuthPassword: data.basicAuthPassword
          ? encryptSecret(data.basicAuthPassword)
          : null,
      },
      update: {
        apiBaseUrl: data.apiBaseUrl,
        fleetEndpoint: data.fleetEndpoint,
        fleetResponseMapping: mapping,
        authenticationType: data.authenticationType,
        apiKeyHeaderName: data.apiKeyHeaderName || null,
        basicAuthUsername: data.basicAuthUsername || null,
        ...(data.apiKey ? { encryptedApiKey: encryptSecret(data.apiKey) } : {}),
        ...(data.basicAuthPassword
          ? {
              encryptedBasicAuthPassword: encryptSecret(data.basicAuthPassword),
            }
          : {}),
      },
    });
  } catch {
    redirect("/dashboard/fleet?error=configuration");
  }
  revalidatePath("/dashboard/fleet");
  redirect("/dashboard/fleet?configured=1");
}
