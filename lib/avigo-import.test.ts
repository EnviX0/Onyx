import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { jetRestrictedAirport, parseAviGoText } from "./avigo-import";

describe("Avi-Go pasted results", () => {
  it("reads several aircraft from the results list", () => {
    const parsed = parseAviGoText(`Remaining Search Credits: 9
Total Aircraft: 3520
Prices are AI estimates
Sort by: Recommended
Citation V
Light Jet
•
•
7
•
YOM 1997
•
Chartright Air Group
9,070 USD
Challenger 300
Midsize Jet
CYQR
9
YOM 2012
Chartright Air Group
22,450 USD
Challenger 650
Heavy Jet
2026-12-27 08:05:28 Take off from
12
YOM 2022
Execaire
23,100 USD
Challenger 850
Heavy Jet
MYNN
15
YOM 2007
YOR 2015
Flyxcite
27,540 USD`);
    assert.deepEqual(parsed.map((a) => [a.manufacturer, a.model, a.category, a.seats, a.year, a.operator, a.price, a.currency]), [
      ["Cessna", "Citation V", "LIGHT_JET", 7, 1997, "Chartright Air Group", 9070, "USD"],
      ["Bombardier", "Challenger 300", "MIDSIZE_JET", 9, 2012, "Chartright Air Group", 22450, "USD"],
      ["Bombardier", "Challenger 650", "HEAVY_JET", 12, 2022, "Execaire", 23100, "USD"],
      ["Bombardier", "Challenger 850", "HEAVY_JET", 15, 2007, "Flyxcite", 27540, "USD"],
    ]);
  });
  it("reads a results row copied onto one line", () => {
    const [a] = parseAviGoText("Citation X • Midsize Jet • 8 • YOM 2006 • Chartright Air Group • 17,470 USD");
    assert.deepEqual([a.model, a.seats, a.year, a.operator, a.price], ["Citation X", 8, 2006, "Chartright Air Group", 17470]);
  });
  it("adds the tail number from an expanded aircraft", () => {
    const parsed = parseAviGoText(`Citation V
Light Jet
7
YOM 1997
Chartright Air Group
9,070 USD
Aircraft
Operator
Trip
Aircraft Information
Aircraft: Citation V
Category: Light Jet
Reg. Nr.:
C-FREQ
Seat: 7
YOM: 1997
Homebase: CYYZ
Services
1 lavatory
Challenger 300
Midsize Jet
9
YOM 2012
Chartright Air Group
22,450 USD`);
    assert.equal(parsed.length, 2);
    assert.deepEqual([parsed[0].tailNumber, parsed[0].price, parsed[0].operator], ["C-FREQ", 9070, "Chartright Air Group"]);
    assert.deepEqual([parsed[1].model, parsed[1].tailNumber], ["Challenger 300", ""]);
  });
  it("reads the Submit Request window grouped by operator", () => {
    const parsed = parseAviGoText(`Submit Request
Toronto (CYTZ)
Chicago (KMDW)
Jan 15, 2027 · 1 leg · 4 PAX
Chartright Air Group (2)
C-FREQ | Citation V
Seat: 7  YOM: 1997  Price: 9,070 USD
C-GABC | Citation X
Seat: 8  YOM: 2006  Price: 17,470 USD
Message
0/1000
Post to Trip Board
Submit Requests`);
    assert.deepEqual(parsed.map((a) => [a.operator, a.tailNumber, a.model, a.seats, a.year, a.price]), [
      ["Chartright Air Group", "C-FREQ", "Citation V", 7, 1997, 9070],
      ["Chartright Air Group", "C-GABC", "Citation X", 8, 2006, 17470],
    ]);
  });
  it("leaves missing details blank instead of guessing", () => {
    const [a] = parseAviGoText("Mystery Jet 9\nLight Jet\nSome Operator");
    assert.deepEqual([a.manufacturer, a.price, a.seats, a.year], ["", null, null, null]);
    assert.deepEqual(parseAviGoText("hello there"), []);
  });
  it("flags airports that do not accept jets", () => {
    assert.equal(jetRestrictedAirport(["CYTZ", "KMDW"]), "CYTZ");
    assert.equal(jetRestrictedAirport(["YYZ", "MDW"]), null);
  });
});
