import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { calculateCustomerTotal } from "./pricing";

describe("customer quote pricing",()=>{
  it("adds a fixed markup and service fee",()=>assert.equal(calculateCustomerTotal("10000","FIXED","500","250").toString(),"10750"));
  it("calculates percentage markup against the provider total",()=>assert.equal(calculateCustomerTotal("10000","PERCENTAGE","10","250").toString(),"11250"));
  it("rounds monetary results to two decimal places",()=>assert.equal(calculateCustomerTotal("10.01","PERCENTAGE","12.5","0.005").toFixed(2),"11.27"));
  it("rejects negative price inputs",()=>assert.throws(()=>calculateCustomerTotal("100","FIXED","-1","0"),/NEGATIVE_PRICE_NOT_ALLOWED/));
});
