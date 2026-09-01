import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImportedAirportService, estimateRoute } from "./service";

describe("airport service", () => {
  const service = new ImportedAirportService();
  it("searches names, cities, IATA, and ICAO codes", async () => { assert.equal((await service.search("Toronto")).length, 2); assert.equal((await service.search("KTEB"))[0]?.iataCode, "TEB"); });
  it("estimates route distance and clearly separate flight duration", async () => { const yyz = await service.findByCode("YYZ"); const teb = await service.findByCode("TEB"); assert.ok(yyz && teb); const route = estimateRoute(yyz, teb); assert.ok(route.distanceNm > 250 && route.distanceNm < 400); assert.ok(route.estimatedFlightTimeMinutes > 60); });
});
