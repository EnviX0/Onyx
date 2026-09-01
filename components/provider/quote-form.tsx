"use client";
import type { FleetAircraft, Quote } from "@prisma/client";
const categories = [
  "TURBOPROP",
  "VERY_LIGHT_JET",
  "LIGHT_JET",
  "MIDSIZE_JET",
  "SUPER_MIDSIZE_JET",
  "HEAVY_JET",
  "ULTRA_LONG_RANGE_JET",
  "AIRLINER_GROUP_CHARTER",
];
const money = (value: unknown) => (value ? String(value) : "0");
export function QuoteForm({
  distributionId,
  quote,
  fleet = [],
  token,
  action,
}: {
  distributionId: string;
  quote?: Quote;
  fleet?: FleetAircraft[];
  token?: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const validUntil =
    quote?.validUntil.toISOString().slice(0, 16) ||
    new Date(Date.now() + 24 * 60 * 60_000).toISOString().slice(0, 16);
  function loadFleetAircraft(event: React.ChangeEvent<HTMLSelectElement>) {
    const selected = fleet.find((item) => item.id === event.target.value);
    const form = event.currentTarget.form;
    if (!selected || !form) return;
    const set = (name: string, value: string | number | null | undefined) => {
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
      if (field) field.value = value == null ? "" : String(value);
    };
    set("aircraftCategory", selected.aircraftCategory);
    set("aircraftManufacturer", selected.manufacturer);
    set("aircraftModel", selected.model);
    set("aircraftYear", selected.year);
    set("tailNumber", selected.tailNumber);
    set("passengerCapacity", selected.passengerCapacity);
    set("cabinHeight", selected.cabinHeight);
    set("baggageCapacity", selected.baggageCapacity);
    set("wifiAvailable", selected.wifiAvailable == null ? "UNKNOWN" : selected.wifiAvailable ? "YES" : "NO");
    set("petFriendly", selected.petFriendly == null ? "UNKNOWN" : selected.petFriendly ? "YES" : "NO");
  }
  return (
    <form action={action} className="quote-form">
      <input type="hidden" name="distributionId" value={distributionId} />
      {quote && <input type="hidden" name="quoteId" value={quote.id} />}{" "}
      {token && <input type="hidden" name="token" value={token} />}
      {fleet.length > 0 && (
        <section className="fleet-quote-picker">
          <p className="eyebrow">SAVED FLEET</p>
          <h2>Select an aircraft</h2>
          <label>
            Reuse aircraft details
            <select name="fleetAircraftId" defaultValue={quote?.fleetAircraftId || ""} onChange={loadFleetAircraft}>
              <option value="">Enter aircraft manually</option>
              {fleet.map((item) => <option value={item.id} key={item.id}>{item.manufacturer} {item.model}{item.tailNumber ? ` · ${item.tailNumber}` : ""}</option>)}
            </select>
          </label>
          <p className="muted">Selecting an aircraft fills its saved specifications below. You can adjust this quote without changing the fleet record.</p>
        </section>
      )}
      <section>
        <p className="eyebrow">PRICING</p>
        <h2>Quote components</h2>
        <div className="form-grid three">
          <label>
            Currency
            <input
              name="currency"
              defaultValue={quote?.currency || "CAD"}
              pattern="[A-Za-z]{3}"
              maxLength={3}
              required
            />
          </label>
          <label>
            Base charter price
            <input
              name="providerBasePrice"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.providerBasePrice)}
              required
            />
          </label>
          <label>
            Taxes
            <input
              name="taxes"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.taxes)}
            />
          </label>
          <label>
            Fees
            <input
              name="fees"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.fees)}
            />
          </label>
          <label>
            Positioning fees
            <input
              name="positioningFees"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.positioningFees)}
            />
          </label>
          <label>
            Deicing estimate
            <input
              name="deicingEstimate"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.deicingEstimate)}
            />
          </label>
          <label>
            Catering estimate
            <input
              name="cateringEstimate"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.cateringEstimate)}
            />
          </label>
          <label>
            Provider total
            <input
              name="totalProviderPrice"
              type="number"
              min="0"
              step="0.01"
              defaultValue={money(quote?.totalProviderPrice)}
            />
          </label>
          <label className="inline-check">
            <input
              name="providerTotalOverridden"
              type="checkbox"
              defaultChecked={quote?.providerTotalOverridden}
            />{" "}
            Authorized total override
          </label>
        </div>
        <p className="muted">
          The total is calculated from components unless an authorized override
          is selected. Every override is audited.
        </p>
      </section>
      <section>
        <p className="eyebrow">AIRCRAFT</p>
        <h2>Aircraft option</h2>
        <div className="form-grid">
          <label>
            Category
            <select
              name="aircraftCategory"
              defaultValue={quote?.aircraftCategory || "LIGHT_JET"}
            >
              {categories.map((category) => (
                <option value={category} key={category}>
                  {category.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Manufacturer
            <input
              name="aircraftManufacturer"
              defaultValue={quote?.aircraftManufacturer || ""}
              required
            />
          </label>
          <label>
            Model
            <input
              name="aircraftModel"
              defaultValue={quote?.aircraftModel || ""}
              required
            />
          </label>
          <label>
            Year (optional)
            <input
              name="aircraftYear"
              type="number"
              min="1950"
              max={new Date().getUTCFullYear() + 1}
              defaultValue={quote?.aircraftYear || ""}
            />
          </label>
          <label>
            Tail number (optional)
            <input name="tailNumber" defaultValue={quote?.tailNumber || ""} />
          </label>
          <label>
            Passenger capacity
            <input
              name="passengerCapacity"
              type="number"
              min="1"
              max="500"
              defaultValue={quote?.passengerCapacity || 1}
              required
            />
          </label>
          <label>
            Cabin height
            <input name="cabinHeight" defaultValue={quote?.cabinHeight || ""} />
          </label>
          <label>
            Baggage capacity
            <input
              name="baggageCapacity"
              defaultValue={quote?.baggageCapacity || ""}
            />
          </label>
          <label>
            Wi-Fi
            <select
              name="wifiAvailable"
              defaultValue={
                quote?.wifiAvailable == null
                  ? "UNKNOWN"
                  : quote.wifiAvailable
                    ? "YES"
                    : "NO"
              }
            >
              <option value="UNKNOWN">Not provided</option>
              <option value="YES">Available</option>
              <option value="NO">Not available</option>
            </select>
          </label>
          <label>
            Pet policy
            <select
              name="petFriendly"
              defaultValue={
                quote?.petFriendly == null
                  ? "UNKNOWN"
                  : quote.petFriendly
                    ? "YES"
                    : "NO"
              }
            >
              <option value="UNKNOWN">Not provided</option>
              <option value="YES">Pet friendly</option>
              <option value="NO">Not pet friendly</option>
            </select>
          </label>
        </div>
      </section>
      <section>
        <p className="eyebrow">FLIGHT & TERMS</p>
        <h2>Operating details</h2>
        <div className="form-grid">
          <label>
            Estimated flight time (minutes)
            <input
              name="flightTimeMinutes"
              type="number"
              min="1"
              defaultValue={quote?.flightTimeMinutes || ""}
            />
          </label>
          <label>
            Number of stops
            <input
              name="numberOfStops"
              type="number"
              min="0"
              defaultValue={quote?.numberOfStops || 0}
            />
          </label>
          <label>
            Quote expiration (UTC)
            <input
              name="validUntil"
              type="datetime-local"
              defaultValue={validUntil}
              required
            />
          </label>
          <label>
            Provider quote reference
            <input
              name="providerQuoteReference"
              defaultValue={quote?.providerQuoteReference || ""}
            />
          </label>
        </div>
        <label>
          Fuel-stop details
          <textarea
            name="fuelStopDetails"
            defaultValue={quote?.fuelStopDetails || ""}
          />
        </label>
        <label>
          Included services
          <textarea
            name="includedServices"
            defaultValue={quote?.includedServices || ""}
          />
        </label>
        <label>
          Excluded services
          <textarea
            name="excludedServices"
            defaultValue={quote?.excludedServices || ""}
          />
        </label>
        <label>
          Cancellation policy
          <textarea
            name="cancellationPolicy"
            defaultValue={quote?.cancellationPolicy || ""}
            required
            minLength={10}
          />
        </label>
        <label>
          Operator notes
          <textarea
            name="providerNotes"
            defaultValue={quote?.providerNotes || ""}
          />
        </label>
      </section>
      <section className="quote-confirmations">
        <p className="eyebrow">CONFIRMATIONS</p>
        <label>
          <input
            name="accuracyConfirmed"
            type="checkbox"
            defaultChecked={quote?.accuracyConfirmed}
          />{" "}
          Information is accurate to the best of my knowledge.
        </label>
        <label>
          <input
            name="availabilityConfirmed"
            type="checkbox"
            defaultChecked={quote?.availabilitySubjectToConfirmation}
          />{" "}
          This quote remains subject to final aircraft availability.
        </label>
        <label>
          <input
            name="substitutionTermsConfirmed"
            type="checkbox"
            defaultChecked={quote?.substitutionTermsConfirmed}
          />{" "}
          Aircraft substitution will occur only under agreed contractual terms.
        </label>
        <label>
          <input
            name="authorityConfirmed"
            type="checkbox"
            defaultChecked={quote?.authorityConfirmed}
          />{" "}
          I am authorized to submit this quote.
        </label>
      </section>
      <div className="quote-actions">
        <button name="intent" value="DRAFT" className="secondary">
          Save draft
        </button>
        <button name="intent" value="SUBMIT">
          Submit for review
        </button>
      </div>
      <p className="disclaimer">
        Submitting a quote does not guarantee aircraft availability or create a
        booking.
      </p>
    </form>
  );
}
