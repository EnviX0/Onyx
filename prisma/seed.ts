import { PrismaClient, OrganizationType, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { syncGlobalAirports } from "../server/airports/import";

const prisma = new PrismaClient();
async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const providerPassword = process.env.SEED_PROVIDER_PASSWORD;
  const existingUsers = await prisma.user.findMany({ where: { email: { in: ["admin@example.test", "provider1@example.test", "provider2@example.test"] } }, select: { email: true } });
  const existingEmails = new Set(existingUsers.map((user) => user.email));
  if (!existingEmails.has("admin@example.test") && (!adminPassword || adminPassword.length < 12)) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters when creating the test administrator.");
  if ((!existingEmails.has("provider1@example.test") || !existingEmails.has("provider2@example.test")) && (!providerPassword || providerPassword.length < 12)) throw new Error("SEED_PROVIDER_PASSWORD must be at least 12 characters when creating test provider users.");
  const adminOrg = await prisma.organization.upsert({ where: { id: "seed-admin-org" }, update: { legalName: "Onyx Jets Test Administration", displayName: "Onyx Jets Test Admin" }, create: { id: "seed-admin-org", legalName: "Onyx Jets Test Administration", displayName: "Onyx Jets Test Admin", organizationType: OrganizationType.ADMIN, active: true, approved: true } });
  const providers = await Promise.all([
    prisma.organization.upsert({ where: { id: "seed-provider-one" }, update: {}, create: { id: "seed-provider-one", legalName: "Test Northstar Aviation Inc.", displayName: "TEST — Northstar Aviation", organizationType: OrganizationType.OPERATOR, active: true, approved: true } }),
    prisma.organization.upsert({ where: { id: "seed-provider-two" }, update: {}, create: { id: "seed-provider-two", legalName: "Test Meridian Charter Ltd.", displayName: "TEST — Meridian Charter", organizationType: OrganizationType.BROKER, active: true, approved: true } }),
  ]);
  const adminHash = adminPassword && adminPassword.length >= 12 ? await hash(adminPassword, 12) : undefined;
  const providerHash = providerPassword && providerPassword.length >= 12 ? await hash(providerPassword, 12) : undefined;
  await Promise.all([
    prisma.user.upsert({ where: { email: "admin@example.test" }, update: adminHash ? { passwordHash: adminHash } : {}, create: { name: "Test Administrator", email: "admin@example.test", passwordHash: adminHash!, role: UserRole.ADMIN, organizationId: adminOrg.id } }),
    ...providers.map((organization, index) => prisma.user.upsert({ where: { email: `provider${index + 1}@example.test` }, update: providerHash ? { passwordHash: providerHash } : {}, create: { name: `Test Provider ${index + 1}`, email: `provider${index + 1}@example.test`, passwordHash: providerHash!, role: UserRole.PROVIDER, organizationId: organization.id } })),
  ]);
  await syncGlobalAirports(prisma);
  await Promise.all([
    prisma.providerCoverage.upsert({ where: { id: "seed-coverage-one" }, update: {}, create: { id: "seed-coverage-one", organizationId: providers[0].id, homeAirport: "Toronto Pearson International Airport", airportCode: "YYZ", country: "Canada", region: "Greater Toronto Area", maximumRangeNm: 4000, aircraftCategories: ["LIGHT_JET", "MIDSIZE_JET", "SUPER_MIDSIZE_JET"], minimumPassengers: 1, maximumPassengers: 12, domesticFlights: true, internationalFlights: true, active: true } }),
    prisma.providerCoverage.upsert({ where: { id: "seed-coverage-two" }, update: {}, create: { id: "seed-coverage-two", organizationId: providers[1].id, homeAirport: "Teterboro Airport", airportCode: "TEB", country: "United States", region: "New York", maximumRangeNm: 7000, aircraftCategories: ["LIGHT_JET", "MIDSIZE_JET", "SUPER_MIDSIZE_JET", "HEAVY_JET"], minimumPassengers: 1, maximumPassengers: 16, domesticFlights: true, internationalFlights: true, active: true } }),
    prisma.providerIntegration.upsert({ where: { organizationId: providers[0].id }, update: { integrationType: "PROVIDER_PORTAL" }, create: { organizationId: providers[0].id, integrationType: "PROVIDER_PORTAL", status: "CONNECTED" } }),
    prisma.providerIntegration.upsert({ where: { organizationId: providers[1].id }, update: {}, create: { organizationId: providers[1].id, integrationType: "EMAIL", status: "AWAITING_VERIFICATION", requestEmail: "provider2@example.test" } }),
    prisma.matchingConfiguration.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } }),
  ]);
  console.info("Seeded clearly labeled development organizations and users.");
}
main().finally(() => prisma.$disconnect());
