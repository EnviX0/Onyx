"use client";
import { useEffect, useId, useState } from "react";
import type { AirportRecord } from "@/server/airports/data";
import type { CharterRequestInput } from "@/lib/validation/charter-request";

type Selection = CharterRequestInput["legs"][number]["departure"];
export function AirportSearch({ label, value, onChange }: { label: string; value?: Selection; onChange: (airport: Selection) => void }) {
  const id = useId(); const [query, setQuery] = useState(value?.originalInput || ""); const [results, setResults] = useState<AirportRecord[]>([]); const [open, setOpen] = useState(false);
  useEffect(() => { if (query.length < 2 || value?.originalInput === query) { setResults([]); return; } const controller = new AbortController(); const timer = setTimeout(async () => { const response = await fetch(`/api/airports?q=${encodeURIComponent(query)}`, { signal: controller.signal }); if (response.ok) { setResults((await response.json()).airports); setOpen(true); } }, 250); return () => { clearTimeout(timer); controller.abort(); }; }, [query, value?.originalInput]);
  return <label className="airport-field" htmlFor={id}>{label}<input id={id} value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder="City, airport, IATA or ICAO" autoComplete="off" required />{open && results.length > 0 && <div className="airport-results">{results.map((airport) => {const displayCode=airport.iataCode||airport.icaoCode;return <button type="button" key={airport.icaoCode} onClick={() => { const originalInput = `${airport.city} (${displayCode})`; setQuery(originalInput); setOpen(false); onChange({ originalInput, code: displayCode, name: airport.name, city: airport.city, latitude: airport.latitude, longitude: airport.longitude }); }}><strong>{airport.city} · {displayCode}</strong><span>{airport.name} · {airport.icaoCode}</span></button>})}</div>}</label>;
}
