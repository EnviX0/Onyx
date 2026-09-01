import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import { verifyResendWebhook } from "./resend-inbound";

describe("Resend inbound webhook verification", () => {
  const secret = `whsec_${Buffer.from("test-signing-secret").toString("base64")}`;
  const payload = JSON.stringify({ type: "email.received" });
  const id = "evt_test";
  const timestamp = "2000000000";
  const signature = `v1,${createHmac("sha256", Buffer.from("test-signing-secret")).update(`${id}.${timestamp}.${payload}`).digest("base64")}`;

  it("accepts an authentic, current payload", () => assert.equal(verifyResendWebhook({ payload, id, timestamp, signature, secret, now: 2000000000 }), true));
  it("rejects modified and stale payloads", () => {
    assert.equal(verifyResendWebhook({ payload: `${payload}x`, id, timestamp, signature, secret, now: 2000000000 }), false);
    assert.equal(verifyResendWebhook({ payload, id, timestamp, signature, secret, now: 2000001000 }), false);
  });
});
