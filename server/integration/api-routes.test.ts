import assert from "node:assert/strict";
import { after,describe,it } from "node:test";
import { prisma } from "@/lib/prisma";
import { GET as health } from "@/app/api/health/route";
import { GET as airports } from "@/app/api/airports/route";
import { POST as charterRequests } from "@/app/api/charter-requests/route";

describe("API routes",()=>{
  after(()=>prisma.$disconnect());
  it("reports database, queue, and email readiness without secrets",async()=>{const response=await health();assert.equal(response.status,200);const body=await response.json();assert.ok(["healthy","degraded"].includes(body.status));assert.equal(body.checks.database,"healthy");assert.equal(JSON.stringify(body).includes(process.env.DATABASE_URL||"never-match"),false)});
  it("returns an empty airport result for invalid search input",async()=>{const response=await airports(new Request("http://localhost/api/airports?q=x"));assert.deepEqual(await response.json(),{airports:[]})});
  it("searches the global airport database by city and operational code",async()=>{const byCode=await airports(new Request("http://localhost/api/airports?q=RJTT"));const codeBody=await byCode.json();assert.equal(codeBody.airports[0]?.iataCode,"HND");const byCity=await airports(new Request("http://localhost/api/airports?q=Johannesburg"));const cityBody=await byCity.json();assert.ok(cityBody.airports.some((airport:{country:string})=>airport.country==="South Africa"))});
  it("rejects malformed charter requests consistently",async()=>{const response=await charterRequests(new Request("http://localhost/api/charter-requests",{method:"POST",headers:{"content-type":"application/json","x-forwarded-for":`phase10-${Date.now()}`},body:"{}"}));assert.equal(response.status,400);assert.equal(typeof(await response.json()).error,"string")});
});
