import assert from "node:assert/strict";
import test from "node:test";
import { paymentsConfigured } from "../lib/payments";

test("live checkout stays disabled until secrets and the Stripe owner readiness flag are present", () => {
  const keys = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_LIVE_CHARGES_ENABLED"] as const;
  const previous = new Map(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.STRIPE_SECRET_KEY = "sk_live_test-placeholder";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test-placeholder";
    delete process.env.STRIPE_LIVE_CHARGES_ENABLED;
    assert.equal(paymentsConfigured(), false);
    process.env.STRIPE_LIVE_CHARGES_ENABLED = "false";
    assert.equal(paymentsConfigured(), false);
    process.env.STRIPE_LIVE_CHARGES_ENABLED = "true";
    assert.equal(paymentsConfigured(), true);
    delete process.env.STRIPE_SECRET_KEY;
    assert.equal(paymentsConfigured(), false);
  } finally {
    for (const key of keys) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
