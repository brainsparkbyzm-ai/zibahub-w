import assert from "node:assert/strict";
import test from "node:test";
import { defaultTradeListingScope } from "../lib/job-scope";

test("the default jobs directory is restricted to classified trade jobs", () => {
  assert.deepEqual(defaultTradeListingScope({}), { tradeId: { not: null } });
  assert.deepEqual(defaultTradeListingScope({ trade: "electrician" }), { tradeId: { not: null } });
});

test("recognized non-trade sector pages can include industry jobs", () => {
  assert.equal(defaultTradeListingScope({ sector: "hotels" }), null);
  assert.equal(defaultTradeListingScope({ sector: "grocery" }), null);
  assert.equal(defaultTradeListingScope({ sector: "trainers" }), null);
});

test("unknown sector values cannot bypass the default trade-only scope", () => {
  assert.deepEqual(defaultTradeListingScope({ sector: "random" }), { tradeId: { not: null } });
  assert.deepEqual(defaultTradeListingScope({ sector: "" }), { tradeId: { not: null } });
});
