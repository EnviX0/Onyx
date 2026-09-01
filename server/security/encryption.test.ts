import assert from "node:assert/strict";
import { describe, it } from "node:test";

process.env.DATABASE_URL="postgresql://test:test@localhost:5432/test";
process.env.AUTH_SECRET="test-authentication-secret-at-least-32-characters";
describe("provider credential encryption",()=>{it("round-trips with authenticated encryption and random nonces",async()=>{process.env.PROVIDER_ENCRYPTION_KEY=Buffer.alloc(32,7).toString("base64");const {encryptSecret,decryptSecret}=await import("./encryption");const first=encryptSecret("provider-secret");const second=encryptSecret("provider-secret");assert.notEqual(first,second);assert.equal(decryptSecret(first),"provider-secret");assert.equal(first.includes("provider-secret"),false)});it("rejects modified ciphertext",async()=>{process.env.PROVIDER_ENCRYPTION_KEY=Buffer.alloc(32,7).toString("base64");const {encryptSecret,decryptSecret}=await import("./encryption");const value=encryptSecret("provider-secret");assert.throws(()=>decryptSecret(`${value.slice(0,-2)}AA`))})});
