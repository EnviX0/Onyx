// Reads text copied by hand from Avi-Go search results, aircraft details, or the
// "Submit Request" window. Anything it cannot identify is left blank for the admin
// to complete; it never guesses a price, seat count, or operator.

export type QuickQuoteCategory = "TURBOPROP" | "VERY_LIGHT_JET" | "LIGHT_JET" | "MIDSIZE_JET" | "SUPER_MIDSIZE_JET" | "HEAVY_JET" | "ULTRA_LONG_RANGE_JET" | "AIRLINER_GROUP_CHARTER";
export type ParsedAircraft = {
  operator: string;
  manufacturer: string;
  model: string;
  category: QuickQuoteCategory | "";
  tailNumber: string;
  seats: number | null;
  year: number | null;
  price: number | null;
  currency: string;
};

const categories: Record<string, QuickQuoteCategory> = {
  turboprop: "TURBOPROP",
  "turbo prop": "TURBOPROP",
  "very light jet": "VERY_LIGHT_JET",
  "entry level jet": "VERY_LIGHT_JET",
  "light jet": "LIGHT_JET",
  "super light jet": "LIGHT_JET",
  "midsize jet": "MIDSIZE_JET",
  "super midsize jet": "SUPER_MIDSIZE_JET",
  "super mid jet": "SUPER_MIDSIZE_JET",
  "heavy jet": "HEAVY_JET",
  "ultra long range": "ULTRA_LONG_RANGE_JET",
  "ultra long range jet": "ULTRA_LONG_RANGE_JET",
  airliner: "AIRLINER_GROUP_CHARTER",
  "vip airliner": "AIRLINER_GROUP_CHARTER",
};
const manufacturers: [RegExp, string][] = [
  [/\bcitation\b/i, "Cessna"],
  [/\b(challenger|global)\b/i, "Bombardier"],
  [/\blearjet\b/i, "Learjet"],
  [/\bgulfstream\b|^g-?(?:100|150|200|280|300|350|400|450|500|550|600|650|700|800)/i, "Gulfstream"],
  [/\bfalcon\b/i, "Dassault"],
  [/\b(phenom|praetor|legacy|lineage)\b/i, "Embraer"],
  [/\bhawker\b/i, "Hawker"],
  [/\b(king air|beechjet|premier)\b/i, "Beechcraft"],
  [/\bpc-?(?:12|24)\b/i, "Pilatus"],
  [/\bhondajet\b/i, "Honda"],
];
export function manufacturerFor(model: string) {
  return manufacturers.find(([pattern]) => pattern.test(model))?.[1] ?? "";
}

const price = /^(?:price:?\s*)?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(USD|CAD|EUR|GBP|CHF|AED|AUD)$/i;
const tail = /^(?:[A-Z]{1,2}-[A-Z0-9]{3,5}|[A-Z]\d-[A-Z0-9]{3,4}|\d[A-Z]-[A-Z0-9]{3,4}|N\d{1,5}[A-Z]{0,2})$/;
const label = /^(aircraft|category|reg\. ?nr\.?|seats?|yom|yor|homebase|price):?\s*(.*)$/i;
const noise = /^(?:ai|p|m|r|parking|aircraft|operator|trip|aircraft information|services?|message|extra details for operators|submit requests?|post to trip board|prices are ai estimates|featured|direct flights|view report|take off from|total aircraft:.*|sort by:.*|remaining search credits.*|get more searches|\d+\/\d+|\d+ (?:lavator(?:y|ies)|beds?|legs?)|wi-?fi.*|pets?.*|smoking.*|\d{4}-\d{2}-\d{2}.*|[A-Z]{4})$/i;
const airportCode = /^[A-Z]{4}$/;

const blank = (operator = ""): ParsedAircraft => ({ operator, manufacturer: "", model: "", category: "", tailNumber: "", seats: null, year: null, price: null, currency: "" });

export function parseAviGoText(text: string): ParsedAircraft[] {
  const tokens = text
    .slice(0, 50_000)
    .replace(/\u00a0/g, " ")
    // Labels copied onto one line ("Seat: 7  YOM: 1997  Price: 9,070 USD") become separate lines.
    .replace(/[ \t]+(?=(?:Category|Reg\. ?Nr\.?|Seats?|YOM|YOR|Homebase|Price):)/gi, "\n")
    .split(/[\n\r\t|•·]+/)
    .map((token) => token.replace(/[^\p{L}\p{N}\p{P}\p{Zs}+]/gu, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const results: ParsedAircraft[] = [];
  let groupOperator = "";
  let current = blank();
  let priced = false;
  let started = false;
  let awaiting = "";
  const finish = () => {
    if (started && current.model) results.push({ ...current, manufacturer: manufacturerFor(current.model) });
    current = blank(groupOperator);
    priced = false;
    started = false;
  };
  const setLabelled = (name: string, value: string) => {
    if (name.startsWith("aircraft")) current.model = value;
    else if (name.startsWith("category")) current.category = categories[value.toLowerCase()] ?? current.category;
    else if (name.startsWith("reg")) current.tailNumber = value.toUpperCase();
    else if (name.startsWith("seat")) current.seats = /^\d{1,3}$/.test(value) ? Number(value) : current.seats;
    else if (name === "yom") current.year = /^(?:19|20)\d{2}$/.test(value) ? Number(value) : current.year;
    started = true;
  };

  for (const token of tokens) {
    if (awaiting) {
      const name = awaiting;
      awaiting = "";
      if (!label.test(token)) {
        if (name !== "price") { setLabelled(name, token); continue; }
      }
    }
    const amount = token.match(price);
    if (amount) {
      // A second price without a new aircraft name would be ambiguous, so keep the first.
      if (!priced && started) {
        current.price = Number(amount[1].replace(/,/g, ""));
        current.currency = amount[2].toUpperCase();
        priced = true;
      }
      continue;
    }
    const group = token.match(/^(.+?) \(\d+\)$/);
    if (group && !/\([A-Z]{4}\)/.test(token)) {
      finish();
      groupOperator = group[1];
      current = blank(groupOperator);
      continue;
    }
    const labelled = token.match(label);
    if (labelled && (token.includes(":") || /^yo[mr] /i.test(token))) {
      const name = labelled[1].toLowerCase();
      if (labelled[2]) setLabelled(name, labelled[2]);
      else awaiting = name;
      continue;
    }
    if (tail.test(token)) {
      if (priced) finish();
      current.tailNumber = token;
      started = true;
      continue;
    }
    const category = categories[token.toLowerCase()];
    if (category) { current.category = category; continue; }
    if (/^\d{1,3}$/.test(token)) { if (started && !priced && current.seats === null) current.seats = Number(token); continue; }
    if (noise.test(token) && (token.length !== 4 || airportCode.test(token) || /^trip$/i.test(token))) continue;
    if (/\([A-Z]{4}\)/.test(token) || token.length < 2 || token.length > 100) continue;

    const name = token.replace(/\s+AI$/, "");
    if (priced) finish();
    if (!current.model) { current.model = name; started = true; }
    else if (!current.operator) current.operator = name;
  }
  finish();
  return results.filter((item) => item.price !== null || item.tailNumber || item.category).slice(0, 20);
}

// Billy Bishop (CYTZ) bars jets under the Tripartite Agreement. This is an advisory
// prompt for the admin, not authoritative operational data.
const noJetAirports = new Set(["YTZ", "CYTZ"]);
export function jetRestrictedAirport(codes: string[]) {
  return codes.find((code) => noJetAirports.has(code.toUpperCase())) ?? null;
}
