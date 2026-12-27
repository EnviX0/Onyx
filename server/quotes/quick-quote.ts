import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calculateCustomerTotal } from "@/server/quotes/pricing";
import { normalizeQuoteFields } from "@/server/quotes/normalization";
import { sendCustomerComparisonEmail } from "@/server/quotes/customer-publication";

export const QUICK_QUOTE_SOURCE = "Avi-Go";
const ESTIMATE_TERMS = "Cancellation terms will be provided with the operator's confirmed quote.";
const money = z.coerce.number().finite().positive().max(100_000_000);
const blankToUndefined = (value: unknown) => (value === "" || value === null ? undefined : value);

export const quickQuoteSchema = z.object({
  requestId: z.string().min(1).max(64),
  markupPercent: z.coerce.number().finite().min(0).max(200),
  serviceFee: z.coerce.number().finite().min(0).max(1_000_000),
  validHours: z.coerce.number().int().min(1).max(336),
  options: z.array(z.object({
    operator: z.string().trim().min(2).max(150),
    manufacturer: z.string().trim().min(1).max(100),
    model: z.string().trim().min(1).max(100),
    category: z.enum(["TURBOPROP", "VERY_LIGHT_JET", "LIGHT_JET", "MIDSIZE_JET", "SUPER_MIDSIZE_JET", "HEAVY_JET", "ULTRA_LONG_RANGE_JET", "AIRLINER_GROUP_CHARTER"]),
    tailNumber: z.string().trim().max(30).default(""),
    seats: z.coerce.number().int().min(1).max(500),
    year: z.preprocess(blankToUndefined, z.coerce.number().int().min(1950).max(new Date().getUTCFullYear() + 1).optional()),
    price: money,
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  })).min(1).max(20),
});
export type QuickQuoteInput = z.infer<typeof quickQuoteSchema>;

export const operatorConfirmationSchema = z.object({
  quoteId: z.string().min(1).max(64),
  confirmedPrice: money,
  reference: z.string().trim().max(120).default(""),
  validUntil: z.string().datetime({ offset: true }).refine((value) => new Date(value) > new Date()),
  cancellationPolicy: z.string().trim().min(10).max(5000),
  // Each statement must be ticked; approval already depends on them.
  availabilityConfirmed: z.literal("on"),
  substitutionTermsConfirmed: z.literal("on"),
  authorityConfirmed: z.literal("on"),
});

async function findOrCreateOperator(transaction: Prisma.TransactionClient, name: string) {
  const existing = await transaction.organization.findFirst({
    where: {
      organizationType: { in: ["OPERATOR", "BROKER"] },
      NOT: { id: { startsWith: "demo-org-" } },
      OR: [{ displayName: { equals: name, mode: "insensitive" } }, { legalName: { equals: name, mode: "insensitive" } }],
    },
    include: { providerIntegration: true },
    orderBy: { createdAt: "asc" },
  });
  // Left unapproved so automatic matching never contacts an operator that has not been vetted.
  const organization = existing ?? (await transaction.organization.create({
    data: { legalName: name, displayName: name, organizationType: "OPERATOR", approved: false, internalNotes: `Added from an ${QUICK_QUOTE_SOURCE} quick quote. Not yet vetted.` },
    include: { providerIntegration: true },
  }));
  const integration = organization.providerIntegration ?? (await transaction.providerIntegration.create({
    data: { organizationId: organization.id, integrationType: "MANUAL_LINK", status: "NOT_CONFIGURED" },
  }));
  return { organization, integration };
}

export async function saveQuickQuotes(input: QuickQuoteInput, userId?: string) {
  return prisma.$transaction(async (transaction) => {
    const request = await transaction.charterRequest.findUnique({ where: { id: input.requestId } });
    if (!request || ["CLOSED", "CANCELLED"].includes(request.status)) throw new Error("REQUEST_NOT_OPEN");
    const validUntil = new Date(Date.now() + input.validHours * 3_600_000);
    const ids: string[] = [];
    for (const option of input.options) {
      const { organization, integration } = await findOrCreateOperator(transaction, option.operator);
      const distribution = await transaction.requestDistribution.upsert({
        where: { charterRequestId_organizationId: { charterRequestId: request.id, organizationId: organization.id } },
        update: {},
        create: {
          charterRequestId: request.id, organizationId: organization.id, providerIntegrationId: integration.id,
          status: "AWAITING_MANUAL_SUBMISSION", deliveryMethod: "MANUAL_LINK",
          idempotencyKey: `quick-quote:${request.id}:${organization.id}`, quoteDeadline: validUntil,
        },
      });
      const { warnings, ...normalized } = normalizeQuoteFields({
        currency: option.currency, aircraftCategory: option.category, aircraftManufacturer: option.manufacturer,
        aircraftModel: option.model, tailNumber: option.tailNumber, cancellationPolicy: ESTIMATE_TERMS,
      });
      const quote = await transaction.quote.create({
        data: {
          ...normalized, normalizationWarnings: warnings, normalizationSource: "QUICK_QUOTE", normalizedAt: new Date(),
          charterRequestId: request.id, organizationId: organization.id, requestDistributionId: distribution.id,
          status: "UNDER_REVIEW", submittedAt: new Date(), priceBasis: "ESTIMATE", sourceName: QUICK_QUOTE_SOURCE,
          sourceEstimatePrice: option.price, providerBasePrice: option.price, totalProviderPrice: option.price,
          markupType: "PERCENTAGE", markupValue: input.markupPercent, customerServiceFee: input.serviceFee,
          customerTotalPrice: calculateCustomerTotal(option.price, "PERCENTAGE", input.markupPercent, input.serviceFee),
          aircraftYear: option.year, passengerCapacity: option.seats, validUntil,
        },
      });
      ids.push(quote.id);
      await transaction.auditLog.create({
        data: { userId, action: "QUICK_QUOTE_SAVED", entityType: "Quote", entityId: quote.id, newData: { source: QUICK_QUOTE_SOURCE, operator: organization.displayName, estimate: option.price, currency: option.currency } },
      });
    }
    return ids;
  }, { timeout: 20_000 });
}

export async function confirmOperatorPrice(input: z.infer<typeof operatorConfirmationSchema>, userId?: string) {
  return prisma.$transaction(async (transaction) => {
    const quote = await transaction.quote.findUnique({ where: { id: input.quoteId } });
    if (!quote || quote.priceBasis !== "ESTIMATE" || ["DECLINED", "UNAVAILABLE", "SELECTED"].includes(quote.status)) throw new Error("QUOTE_NOT_CONFIRMABLE");
    const updated = await transaction.quote.update({
      where: { id: quote.id },
      data: {
        priceBasis: "OPERATOR_CONFIRMED", operatorConfirmedAt: new Date(), providerQuoteReference: input.reference || quote.providerQuoteReference,
        providerBasePrice: input.confirmedPrice, totalProviderPrice: input.confirmedPrice,
        customerTotalPrice: calculateCustomerTotal(input.confirmedPrice, quote.markupType, quote.markupValue, quote.customerServiceFee),
        cancellationPolicy: input.cancellationPolicy, validUntil: new Date(input.validUntil),
        accuracyConfirmed: true, substitutionTermsConfirmed: true, authorityConfirmed: true,
        status: "UNDER_REVIEW", approvedAt: null, publishedAt: null,
      },
    });
    await transaction.auditLog.create({
      data: {
        userId, action: "OPERATOR_PRICE_CONFIRMED", entityType: "Quote", entityId: quote.id,
        previousData: { status: quote.status, totalProviderPrice: quote.totalProviderPrice.toString() },
        newData: { totalProviderPrice: updated.totalProviderPrice.toString(), customerTotalPrice: updated.customerTotalPrice?.toString() },
      },
    });
    return updated;
  });
}

/** An estimate may be sent, clearly labelled. A price presented as confirmed needs every confirmation. */
export function canSendQuote(quote: { status: string; validUntil: Date; customerTotalPrice: unknown; priceBasis: string; accuracyConfirmed: boolean; substitutionTermsConfirmed: boolean; authorityConfirmed: boolean }) {
  return ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "PUBLISHED"].includes(quote.status) && quote.validUntil > new Date() && quote.customerTotalPrice != null &&
    (quote.priceBasis === "ESTIMATE" || (quote.accuracyConfirmed && quote.substitutionTermsConfirmed && quote.authorityConfirmed));
}

/** Publishes the chosen options together so the customer receives a single email. */
export async function sendQuotesToCustomer(requestId: string, quoteIds: string[], userId?: string) {
  await prisma.$transaction(async (transaction) => {
    const request = await transaction.charterRequest.findUnique({ where: { id: requestId } });
    if (!request || ["CLOSED", "CANCELLED"].includes(request.status)) throw new Error("REQUEST_NOT_OPEN");
    const quotes = await transaction.quote.findMany({ where: { id: { in: quoteIds }, charterRequestId: requestId } });
    if (!quotes.length || quotes.length !== quoteIds.length || !quotes.every(canSendQuote)) throw new Error("QUOTES_NOT_SENDABLE");
    const now = new Date();
    for (const quote of quotes.filter((item) => item.status !== "PUBLISHED")) {
      await transaction.quote.update({ where: { id: quote.id }, data: { status: "PUBLISHED", approvedAt: quote.approvedAt ?? now, publishedAt: now, rejectionReason: null } });
      await transaction.auditLog.create({ data: { userId, action: "QUOTE_PUBLISHED", entityType: "Quote", entityId: quote.id, newData: { customerTotalPrice: quote.customerTotalPrice!.toString(), priceBasis: quote.priceBasis } } });
    }
    await transaction.charterRequest.update({ where: { id: requestId }, data: { status: "QUOTES_RECEIVED" } });
  });
  const sent = await sendCustomerComparisonEmail(requestId);
  return sent.result;
}
