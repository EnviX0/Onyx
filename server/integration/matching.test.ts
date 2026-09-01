import assert from "node:assert/strict";
import { after,describe,it } from "node:test";
import { prisma } from "@/lib/prisma";
import { matchProviders } from "@/server/providers/matching";
describe("provider matching integration",()=>{after(()=>prisma.$disconnect());it("ranks eligible seeded providers with transparent reasons",async()=>{const request=await prisma.charterRequest.findFirstOrThrow({orderBy:{createdAt:"desc"},include:{flightLegs:true}});const matches=await matchProviders(request);assert.ok(matches.length>=1);assert.ok(matches[0].score>=30);assert.ok(matches[0].reasons.length>=2);assert.ok(matches.every((match)=>["EMAIL","MANUAL_LINK","PROVIDER_PORTAL","API","WEBHOOK"].includes(match.integrationType)))})});
