"use client";
import { startTransition, useActionState, useState } from "react";
import type { AdminActionState } from "@/app/dashboard/actions";
import { saveQuickQuoteOptions } from "@/app/dashboard/requests/[id]/quick-quote/actions";
import { parseAviGoText } from "@/lib/avigo-import";

type Row = { key: number; operator: string; manufacturer: string; model: string; category: string; tailNumber: string; seats: string; year: string; price: string; currency: string };
const categories = ["TURBOPROP", "VERY_LIGHT_JET", "LIGHT_JET", "MIDSIZE_JET", "SUPER_MIDSIZE_JET", "HEAVY_JET", "ULTRA_LONG_RANGE_JET", "AIRLINER_GROUP_CHARTER"];
let nextKey = 0;
const emptyRow = (): Row => ({ key: nextKey++, operator: "", manufacturer: "", model: "", category: "", tailNumber: "", seats: "", year: "", price: "", currency: "USD" });

export function QuickQuoteForm({ requestId, passengers, restrictedAirport, defaultMarkup, defaultFee }: { requestId: string; passengers: number; restrictedAirport: string | null; defaultMarkup: string; defaultFee: string }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [markup, setMarkup] = useState(defaultMarkup);
  const [fee, setFee] = useState(defaultFee);
  const [state, action, pending] = useActionState(async (previous: AdminActionState, formData: FormData) => {
    const result = await saveQuickQuoteOptions(previous, formData);
    if (result.ok) { setRows([]); setText(""); setMessage(""); }
    return result;
  }, {});

  function read() {
    const found = parseAviGoText(text);
    if (!found.length) { setMessage("No aircraft found in that text. Copy a full result, or add an aircraft by hand."); return; }
    setRows((current) => [...current, ...found.map((item) => ({ ...item, key: nextKey++, seats: item.seats?.toString() ?? "", year: item.year?.toString() ?? "", price: item.price?.toString() ?? "", currency: item.currency || "USD" }))]);
    setText("");
    setMessage(`${found.length} aircraft found. Check the details, remove any you don't want, then save.`);
  }
  const update = (key: number, field: keyof Row, value: string) => setRows((current) => current.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  const customerPrice = (row: Row) => Number(row.price) * (1 + Number(markup || 0) / 100) + Number(fee || 0);

  return <section className="admin-card">
    <p className="eyebrow">STEP 2</p><h2>Paste the results</h2>
    <label>Copied Avi-Go text<textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Select the aircraft you want on Avi-Go, copy, and paste here." /></label>
    <div className="quick-quote-actions"><button type="button" onClick={read} disabled={!text.trim()}>Read aircraft</button><button type="button" className="secondary" onClick={() => setRows((current) => [...current, emptyRow()])}>Add by hand</button></div>
    <p aria-live="polite" className="muted">{message}</p>
    <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); startTransition(() => action(data)); }}>
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="options" value={JSON.stringify(rows.map(({ key: _key, ...row }) => row))} />
      {rows.map((row, index) => <fieldset className="quick-quote-row" key={row.key}>
        <legend>Aircraft {index + 1}</legend>
        <div className="quick-quote-fields">
          <label>Operator<input value={row.operator} onChange={(event) => update(row.key, "operator", event.target.value)} required minLength={2} maxLength={150} /></label>
          <label>Manufacturer<input value={row.manufacturer} onChange={(event) => update(row.key, "manufacturer", event.target.value)} required maxLength={100} /></label>
          <label>Model<input value={row.model} onChange={(event) => update(row.key, "model", event.target.value)} required maxLength={100} /></label>
          <label>Category<select value={row.category} onChange={(event) => update(row.key, "category", event.target.value)} required><option value="" disabled>Choose</option>{categories.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
          <label>Tail number<input value={row.tailNumber} onChange={(event) => update(row.key, "tailNumber", event.target.value)} maxLength={30} placeholder="Optional" /></label>
          <label>Seats<input type="number" min="1" max="500" value={row.seats} onChange={(event) => update(row.key, "seats", event.target.value)} required /></label>
          <label>Year<input type="number" min="1950" value={row.year} onChange={(event) => update(row.key, "year", event.target.value)} placeholder="Optional" /></label>
          <label>Estimated cost<input type="number" min="1" step="0.01" value={row.price} onChange={(event) => update(row.key, "price", event.target.value)} required /></label>
          <label>Currency<input value={row.currency} onChange={(event) => update(row.key, "currency", event.target.value.toUpperCase())} required pattern="[A-Z]{3}" maxLength={3} /></label>
        </div>
        {row.seats && Number(row.seats) < passengers && <p className="error">Only {row.seats} seats for {passengers} passengers.</p>}
        {restrictedAirport && row.category && row.category !== "TURBOPROP" && <p className="error">This is a jet, and {restrictedAirport} restricts jets.</p>}
        <div className="quick-quote-total"><span>Customer price <strong>{row.price ? `${row.currency} ${customerPrice(row).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}</strong></span><button type="button" className="secondary" onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}>Remove</button></div>
      </fieldset>)}
      {rows.length > 0 && <>
        <div className="form-grid three">
          <label>Your markup (%)<input name="markupPercent" type="number" min="0" max="200" step="0.01" value={markup} onChange={(event) => setMarkup(event.target.value)} required /></label>
          <label>Service fee per option<input name="serviceFee" type="number" min="0" step="0.01" value={fee} onChange={(event) => setFee(event.target.value)} /></label>
          <label>Estimate valid for<select name="validHours" defaultValue="48"><option value="24">24 hours</option><option value="48">48 hours</option><option value="72">3 days</option><option value="168">7 days</option></select></label>
        </div>
        <button disabled={pending}>{pending ? "Saving…" : `Save ${rows.length} option${rows.length === 1 ? "" : "s"}`}</button>
      </>}
      <p aria-live="polite">{!pending && (state.error ? <span className="error">{state.error}</span> : state.ok && rows.length === 0 ? <span className="success">Saved. Choose which options to send below.</span> : null)}</p>
    </form>
  </section>;
}
