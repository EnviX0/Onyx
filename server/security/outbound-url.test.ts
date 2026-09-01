import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { assertSafeOutboundUrl } from "./outbound-url";
describe("outbound URL protection",()=>{it("blocks loopback and metadata addresses",async()=>{await assert.rejects(assertSafeOutboundUrl("http://127.0.0.1:3000"),/PRIVATE_ADDRESS_BLOCKED/);await assert.rejects(assertSafeOutboundUrl("http://169.254.169.254/latest/meta-data"),/PRIVATE_ADDRESS_BLOCKED/)});it("blocks embedded credentials and non-http protocols",async()=>{await assert.rejects(assertSafeOutboundUrl("https://user:pass@example.com"),/URL_CREDENTIALS_FORBIDDEN/);await assert.rejects(assertSafeOutboundUrl("file:///etc/passwd"),/UNSAFE_PROTOCOL/)})});
