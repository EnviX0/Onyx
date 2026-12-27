import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { jetRestrictedAirport } from "@/lib/avigo-import";
import { requireRole } from "@/server/auth/authorization";
import { canSendQuote, QUICK_QUOTE_SOURCE } from "@/server/quotes/quick-quote";
import { ActionForm } from "@/components/admin/action-form";
import { QuickQuoteForm } from "@/components/admin/quick-quote-form";
import { sendSelectedQuotes } from "./actions";

const amount = (currency: string, value: { toString(): string }) => `${currency} ${Number(value.toString()).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function QuickQuotePage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const request = await prisma.charterRequest.findUnique({
    where: { id },
    include: { flightLegs: { orderBy: { sequence: "asc" } }, quotes: { include: { organization: true }, orderBy: { createdAt: "desc" } } },
  });
  if (!request) notFound();
  const codes = request.flightLegs.flatMap((leg) => [leg.departureAirportCode, leg.arrivalAirportCode]);
  const first = request.flightLegs[0];
  const [airports, lastQuick, past] = await Promise.all([
    prisma.airport.findMany({ where: { OR: [{ iataCode: { in: codes } }, { icaoCode: { in: codes } }] }, select: { iataCode: true, icaoCode: true } }),
    prisma.quote.findFirst({ where: { sourceName: QUICK_QUOTE_SOURCE, markupType: "PERCENTAGE" }, orderBy: { createdAt: "desc" }, select: { markupValue: true, customerServiceFee: true } }),
    first ? prisma.quote.findMany({
      where: { charterRequestId: { not: id }, charterRequest: { tripType: request.tripType, flightLegs: { some: { sequence: 0, departureAirportCode: first.departureAirportCode, arrivalAirportCode: first.arrivalAirportCode } } } },
      include: { organization: true }, orderBy: { createdAt: "desc" }, take: 6,
    }) : [],
  ]);
  const icao = (code: string) => airports.find((airport) => airport.iataCode === code || airport.icaoCode === code)?.icaoCode ?? code;
  const restricted = jetRestrictedAirport(codes);
  const open = !["CLOSED", "CANCELLED"].includes(request.status);
  const sendable = request.quotes.filter(canSendQuote);

  return <>
    <div className="admin-heading"><div>
      <Link className="back-link" href={`/dashboard/requests/${id}`}>← {request.requestNumber}</Link>
      <p className="eyebrow">QUICK QUOTE</p>
      <h1>{request.flightLegs.map((leg) => `${leg.departureAirportCode} → ${leg.arrivalAirportCode}`).join(" · ")}</h1>
      <p>Search on Avi-Go, copy the results, and send priced options to {request.customerFirstName}.</p>
    </div></div>
    <div className="quick-quote">
      <section className="admin-card">
        <div className="section-heading"><div><p className="eyebrow">STEP 1</p><h2>Search Avi-Go</h2></div><a className="button secondary" href="https://avi-go.com" target="_blank" rel="noreferrer">Open Avi-Go</a></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>From</th><th>To</th><th>Departure (local)</th><th>Passengers</th></tr></thead><tbody>
          {request.flightLegs.map((leg) => <tr key={leg.id}><td>{leg.departureCity} ({icao(leg.departureAirportCode)})</td><td>{leg.arrivalCity} ({icao(leg.arrivalAirportCode)})</td><td>{leg.departureDate.toLocaleDateString("en-CA", { timeZone: "UTC", dateStyle: "medium" })}, {leg.departureTime}</td><td>{request.totalPassengers}</td></tr>)}
        </tbody></table></div>
        {restricted && <div className="notice" role="alert"><strong>Jets are restricted at {icao(restricted)}.</strong> Billy Bishop Toronto City Airport bars jet operations, even though Avi-Go may still show jet prices. Quote a turboprop, or ask the customer about Toronto Pearson (CYYZ).</div>}
      </section>
      {open ? <QuickQuoteForm requestId={id} passengers={request.totalPassengers} restrictedAirport={restricted ? icao(restricted) : null} defaultMarkup={lastQuick?.markupValue.toString() ?? ""} defaultFee={lastQuick?.customerServiceFee.toString() ?? "0"} /> : <div className="notice">This request is closed or cancelled, so new options cannot be added.</div>}
      <section className="admin-card">
        <p className="eyebrow">STEP 3</p><h2>Send to customer</h2>
        {request.quotes.length === 0 ? <p className="muted">Saved options will appear here.</p> : <ActionForm action={sendSelectedQuotes}>
          <input type="hidden" name="requestId" value={id} />
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Send</th><th>Aircraft</th><th>Operator</th><th>Cost</th><th>Customer price</th><th>Profit</th><th>Price type</th><th>Status</th></tr></thead><tbody>
            {request.quotes.map((quote) => <tr key={quote.id}>
              <td><input type="checkbox" name="quoteId" value={quote.id} disabled={!open || !sendable.includes(quote)} defaultChecked={quote.status === "PUBLISHED" && sendable.includes(quote)} aria-label={`Send ${quote.aircraftManufacturer} ${quote.aircraftModel}`} /></td>
              <td><Link className="table-link" href={`/dashboard/quotes/${quote.id}`}>{quote.aircraftManufacturer} {quote.aircraftModel}</Link><small>{quote.tailNumber || "Tail not provided"}</small></td>
              <td>{quote.organization.displayName}</td>
              <td>{amount(quote.currency, quote.totalProviderPrice)}</td>
              <td>{quote.customerTotalPrice ? amount(quote.currency, quote.customerTotalPrice) : "Not calculated"}</td>
              <td>{quote.customerTotalPrice ? amount(quote.currency, quote.customerTotalPrice.minus(quote.totalProviderPrice)) : "—"}</td>
              <td>{quote.priceBasis === "ESTIMATE" ? "Estimate" : "Confirmed"}</td>
              <td><span className={`status status-${quote.status.toLowerCase()}`}>{quote.status.replaceAll("_", " ")}</span></td>
            </tr>)}
          </tbody></table></div>
          <p className="muted">Estimates are clearly labelled, and customers can only request a firm quote from them. Open an aircraft to record the operator&apos;s confirmed price.</p>
          {open && sendable.length > 0 && <button>Email selected options to {request.customerFirstName}</button>}
        </ActionForm>}
      </section>
      {past.length > 0 && <section className="admin-card"><p className="eyebrow">PAST PRICES</p><h2>Earlier quotes on this route</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Date</th><th>Aircraft</th><th>Operator</th><th>Cost</th><th>Price type</th></tr></thead><tbody>{past.map((quote) => <tr key={quote.id}><td>{quote.createdAt.toLocaleDateString("en-CA", { timeZone: "America/Toronto" })}</td><td>{quote.aircraftManufacturer} {quote.aircraftModel}</td><td>{quote.organization.displayName}</td><td>{amount(quote.currency, quote.totalProviderPrice)}</td><td>{quote.priceBasis === "ESTIMATE" ? "Estimate" : "Confirmed"}</td></tr>)}</tbody></table></div></section>}
    </div>
  </>;
}
