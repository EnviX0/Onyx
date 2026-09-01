import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
describe("environment validation", () => {
  const original = { ...process.env };
  afterEach(() => { process.env = { ...original }; });
  it("accepts a valid Phase 1 environment", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/onyx";
    process.env.AUTH_SECRET = "a-secure-test-secret-that-is-long-enough"; process.env.AUTH_TRUST_HOST = "true";
    assert.ok((await import(`./env.ts?valid=${Date.now()}`)).env);
  });
  it("rejects a short authentication secret", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/onyx"; process.env.AUTH_SECRET = "short";
    await assert.rejects(import(`./env.ts?invalid=${Date.now()}`));
  });
});
