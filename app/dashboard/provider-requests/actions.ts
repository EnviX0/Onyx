"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/server/auth/authorization";
import { quoteInputSchema } from "@/server/quotes/validation";
import { saveProviderQuote } from "@/server/quotes/service";
import {
  imageKey,
  imageStorage,
  malwareScanner,
  validateImage,
} from "@/server/storage/images";
function quotePayload(formData: FormData) {
  const raw = Object.fromEntries(formData);
  return {
    ...raw,
    providerTotalOverridden: formData.has("providerTotalOverridden"),
    accuracyConfirmed: formData.has("accuracyConfirmed"),
    availabilityConfirmed: formData.has("availabilityConfirmed"),
    substitutionTermsConfirmed: formData.has("substitutionTermsConfirmed"),
    authorityConfirmed: formData.has("authorityConfirmed"),
    aircraftYear: formData.get("aircraftYear") || undefined,
    flightTimeMinutes: formData.get("flightTimeMinutes") || undefined,
    validUntil: `${String(formData.get("validUntil") || "")}:00Z`,
  };
}
export async function saveAuthenticatedQuote(formData: FormData) {
  const session = await requireRole("PROVIDER");
  if (!session.user.organizationId)
    throw new Error("PROVIDER_ORGANIZATION_REQUIRED");
  const parsed = quoteInputSchema.safeParse(quotePayload(formData));
  if (!parsed.success)
    redirect(
      `/dashboard/provider-requests/${formData.get("distributionId")}/quotes/${formData.get("quoteId") || "new"}?error=validation`,
    );
  const quote = await saveProviderQuote(parsed.data, {
    organizationId: session.user.organizationId,
    userId: session.user.id,
  });
  redirect(
    `/dashboard/provider-requests/${parsed.data.distributionId}/quotes/${quote.id}?saved=1`,
  );
}
export async function markQuoteUnavailable(formData: FormData) {
  const session = await requireRole("PROVIDER");
  const quoteId = String(formData.get("quoteId") || "");
  if (!session.user.organizationId)
    throw new Error("PROVIDER_ORGANIZATION_REQUIRED");
  const quote = await prisma.quote.findFirst({
    where: {
      id: quoteId,
      organizationId: session.user.organizationId,
      status: { in: ["DRAFT", "SUBMITTED", "UNDER_REVIEW"] },
    },
  });
  if (!quote) return;
  await prisma.$transaction([
    prisma.quote.update({
      where: { id: quote.id },
      data: { status: "UNAVAILABLE" },
    }),
    prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "PROVIDER_QUOTE_UNAVAILABLE",
        entityType: "Quote",
        entityId: quote.id,
      },
    }),
  ]);
  revalidatePath(`/dashboard/provider-requests/${quote.requestDistributionId}`);
}
export async function uploadAircraftImage(formData: FormData) {
  const session = await requireRole("PROVIDER");
  const quoteId = String(formData.get("quoteId") || "");
  const file = formData.get("image");
  if (!session.user.organizationId || !(file instanceof File))
    throw new Error("INVALID_UPLOAD");
  const quote = await prisma.quote.findFirst({
    where: {
      id: quoteId,
      organizationId: session.user.organizationId,
      status: { in: ["DRAFT", "SUBMITTED", "UNDER_REVIEW"] },
    },
    include: { _count: { select: { aircraftImages: true } } },
  });
  if (!quote || quote._count.aircraftImages >= 10)
    throw new Error("IMAGE_LIMIT_REACHED");
  const bytes = await validateImage(file);
  const scan = await malwareScanner.scan(bytes);
  if (!scan.safe) throw new Error("IMAGE_SCAN_REJECTED");
  const stored = await imageStorage.store(
    imageKey(quote.id, file.type),
    bytes,
    file.type,
  );
  await prisma.$transaction([
    prisma.aircraftImage.create({
      data: {
        quoteId: quote.id,
        imageUrl: stored.url,
        storageKey: stored.storageKey,
        imageType: String(formData.get("imageType") || "OTHER") as
          "EXTERIOR" | "CABIN" | "SEAT_MAP" | "OTHER",
        mimeType: file.type,
        sizeBytes: file.size,
        sortOrder: quote._count.aircraftImages,
        scanStatus: scan.status,
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "AIRCRAFT_IMAGE_UPLOADED",
        entityType: "Quote",
        entityId: quote.id,
        newData: {
          mimeType: file.type,
          sizeBytes: file.size,
          scanStatus: scan.status,
        },
      },
    }),
  ]);
  revalidatePath(
    `/dashboard/provider-requests/${quote.requestDistributionId}/quotes/${quote.id}`,
  );
}
export async function deleteAircraftImage(formData: FormData) {
  const session = await requireRole("PROVIDER");
  const imageId = String(formData.get("imageId") || "");
  if (!session.user.organizationId) return;
  const image = await prisma.aircraftImage.findFirst({
    where: {
      id: imageId,
      quote: {
        organizationId: session.user.organizationId,
        status: { in: ["DRAFT", "SUBMITTED", "UNDER_REVIEW"] },
      },
    },
    include: { quote: true },
  });
  if (!image) return;
  await imageStorage.remove(image.storageKey);
  await prisma.$transaction([
    prisma.aircraftImage.delete({ where: { id: image.id } }),
    prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "AIRCRAFT_IMAGE_REMOVED",
        entityType: "Quote",
        entityId: image.quoteId,
      },
    }),
  ]);
  revalidatePath(
    `/dashboard/provider-requests/${image.quote.requestDistributionId}/quotes/${image.quoteId}`,
  );
}
