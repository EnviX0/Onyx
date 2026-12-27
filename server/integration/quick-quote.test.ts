import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { prisma } from "@/lib/prisma";
import { createCharterRequest } from "@/server/requests/create-request";
import { loadCustomerComparison } from "@/server/quotes/comparison";
import { canSendQuote, confirmOperatorPrice, operatorConfirmationSchema, quickQuoteSchema, saveQuickQuotes, sendQuotesToCustomer } from "@/server/quotes/quick-quote";

const operator = `QUICK QUOTE TEST ${Date.now()}`;
const option = { operator, manufacturer: "Cessna", model: "Citation V", category: "LIGHT_JET", tailNumber: "C-TEST", seats: 7, year: 1997, price: 9070, currency: "USD" };
describe("quick quotes", () => {
  let requestId = "";
  let quoteIds: string[] = [];
  before(async () => {
    const airport = (code: string) => ({ originalInput: code, code, name: code, city: code, latitude: 0, longitude: 0 });
    const request = await createCharterRequest({ firstName: "QUICK", lastName: "TEST", email: "quick@example.test", phone: "+1 416 555 0100", companyName: "", preferredContactMethod: "EMAIL", tripType: "ONE_WAY", legs: [{ departure: airport("YYZ"), arrival: airport("MDW"), departureDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), departureTime: "11:00", timeFlexibilityMinutes: 60 }], adults: 4, children: 0, infants: 0, aircraftPreference: "NO_PREFERENCE", baggageDetails: "", oversizedBaggage: false, sportsEquipment: "", petDetails: "", cateringRequired: false, wifiRequired: false, groundTransportationRequired: false, accessibilityDetails: "", nearbyAirportsAllowed: false, emptyLegAllowed: false, specialRequests: "", termsAccepted: true, privacyAccepted: true, contactConsent: true, marketingConsent: false, honeypot: "" });
    requestId = request.id;
  });
  after(async () => {
    await prisma.auditLog.deleteMany({ where: { entityId: { in: quoteIds } } });
    await prisma.job.deleteMany({ where: { idempotencyKey: `provider-matching:${requestId}` } });
    await prisma.charterRequest.deleteMany({ where: { id: requestId } });
    await prisma.organization.deleteMany({ where: { displayName: operator } });
    await prisma.$disconnect();
  });
  it("saves priced estimates and reuses one unapproved operator", async () => {
    quoteIds = await saveQuickQuotes(quickQuoteSchema.parse({ requestId, markupPercent: "10", serviceFee: "200", validHours: "48", options: [option, { ...option, operator: operator.toLowerCase(), model: "Citation X", price: 17470, year: "" }] }));
    const quotes = await prisma.quote.findMany({ where: { id: { in: quoteIds } }, orderBy: { totalProviderPrice: "asc" } });
    assert.deepEqual(quotes.map((q) => [q.priceBasis, q.status, q.customerTotalPrice?.toString()]), [["ESTIMATE", "UNDER_REVIEW", "10177"], ["ESTIMATE", "UNDER_REVIEW", "19417"]]);
    const organizations = await prisma.organization.findMany({ where: { displayName: { equals: operator, mode: "insensitive" } } });
    assert.equal(organizations.length, 1);
    assert.equal(organizations[0].approved, false);
  });
  it("sends several options with one email and labels them as estimates", async () => {
    await sendQuotesToCustomer(requestId, quoteIds);
    assert.equal(await prisma.emailLog.count({ where: { charterRequestId: requestId } }), 1);
    const comparison = await loadCustomerComparison(requestId);
    assert.deepEqual(comparison.options.map((o) => [o.isEstimate, o.providerName]), [[true, null], [true, null]]);
    assert.ok(!JSON.stringify(comparison).includes("9070"), "operator cost must stay private");
  });
  it("requires every confirmation, then reprices and withdraws the estimate", async () => {
    const [first] = quoteIds;
    const input = { quoteId: first, confirmedPrice: "10000", validUntil: new Date(Date.now() + 86400000).toISOString(), cancellationPolicy: "Non-refundable within 72 hours.", availabilityConfirmed: "on", substitutionTermsConfirmed: "on", authorityConfirmed: "on" };
    assert.equal(operatorConfirmationSchema.safeParse({ ...input, authorityConfirmed: undefined }).success, false);
    const quote = await confirmOperatorPrice(operatorConfirmationSchema.parse(input));
    assert.deepEqual([quote.priceBasis, quote.status, quote.customerTotalPrice?.toString(), quote.sourceEstimatePrice?.toString()], ["OPERATOR_CONFIRMED", "UNDER_REVIEW", "11200", "9070"]);
    assert.equal((await loadCustomerComparison(requestId)).options.length, 1);
    assert.equal(canSendQuote({ ...quote, accuracyConfirmed: false }), false);
    await sendQuotesToCustomer(requestId, [first]);
    assert.equal((await loadCustomerComparison(requestId)).options.filter((o) => !o.isEstimate).length, 1);
    await assert.rejects(confirmOperatorPrice(operatorConfirmationSchema.parse(input)), /QUOTE_NOT_CONFIRMABLE/);
  });
  it("refuses options from another request and closed requests", async () => {
    await assert.rejects(sendQuotesToCustomer(requestId, ["not-a-quote"]), /QUOTES_NOT_SENDABLE/);
    await prisma.charterRequest.update({ where: { id: requestId }, data: { status: "CLOSED" } });
    await assert.rejects(sendQuotesToCustomer(requestId, quoteIds), /REQUEST_NOT_OPEN/);
  });
});
