import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allowedRequestTransitions, assertRequestTransition } from "./admin";

describe("admin request workflow", () => {
  it("allows review to proceed to distribution readiness", () => assert.doesNotThrow(() => assertRequestTransition("AWAITING_REVIEW", "READY_FOR_DISTRIBUTION")));
  it("blocks skipping directly from review to quote receipt", () => assert.throws(() => assertRequestTransition("AWAITING_REVIEW", "QUOTES_RECEIVED"), /INVALID_STATUS_TRANSITION/));
  it("keeps terminal statuses terminal", () => { assert.deepEqual(allowedRequestTransitions("CLOSED"), []); assert.deepEqual(allowedRequestTransitions("CANCELLED"), []); });
});
