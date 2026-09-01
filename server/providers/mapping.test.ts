import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { applyFieldMapping,mapProviderResponse } from "./mapping";
describe("provider field mapping",()=>{it("maps nested request fields and arrays without executing code",()=>{const template={reference:"$.request.requestNumber",legs:["$.request.flightLegs.0.departure"]};assert.deepEqual(applyFieldMapping(template,{request:{requestNumber:"ONX-TEST",flightLegs:[{departure:"YYZ"}]}}),{reference:"ONX-TEST",legs:["YYZ"]})});it("fails when configured source data is missing",()=>assert.throws(()=>applyFieldMapping({price:"$.quote.missing"},{quote:{}}),/MAPPING_VALUE_MISSING/));it("requires response mappings to be objects",()=>assert.throws(()=>mapProviderResponse(null,{}),/RESPONSE_MAPPING_NOT_CONFIGURED/))});
