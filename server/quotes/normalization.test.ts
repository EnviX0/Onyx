import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { normalizeAircraftCategory,normalizeQuoteFields } from "./normalization";

const input={currency:" cad ",aircraftCategory:"VLJ",aircraftManufacturer:"  cessna ",aircraftModel:" Citation   M2 ",cancellationPolicy:"  Refundable until 72 hours before departure.  "};

describe("quote normalization",()=>{
  it("maps common categories and canonical manufacturer names",()=>{const result=normalizeQuoteFields(input);assert.equal(result.currency,"CAD");assert.equal(result.aircraftCategory,"VERY_LIGHT_JET");assert.equal(result.aircraftManufacturer,"Cessna");assert.equal(result.aircraftModel,"Citation M2")});
  it("preserves missing optional values as null and reports them",()=>{const result=normalizeQuoteFields(input);assert.equal(result.baggageCapacity,null);assert.equal(result.includedServices,null);assert.equal(result.excludedServices,null);assert.equal(result.warnings.length,3)});
  it("retains an unknown manufacturer without inventing a replacement",()=>{const result=normalizeQuoteFields({...input,aircraftManufacturer:"Acme Airframes"});assert.equal(result.aircraftManufacturer,"Acme Airframes");assert.match(result.warnings[0],/not recognized/)});
  it("rejects an unknown aircraft category",()=>assert.throws(()=>normalizeAircraftCategory("flying yacht"),/AIRCRAFT_CATEGORY_UNKNOWN/));
});
