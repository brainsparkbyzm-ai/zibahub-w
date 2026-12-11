import assert from "node:assert/strict";
import test from "node:test";
import { defaultTradeListingScope } from "../lib/job-scope";

test("the default jobs directory is restricted to classified trade jobs", () => {
  assert.deepEqual(defaultTradeListingScope({}), { tradeId: { not: null } });
  assert.deepEqual(defaultTradeListingScope({ trade: "electrician" }), { tradeId: { not: null } });
});

test("explicit non-trade sector pages can include industry jobs without a trade classification", () => {
  assert.equal(defaultTradeListingScope({ sector: "hotels" }), null);
  assert.equal(defaultTradeListingScope({ sector: "grocery" }), null);
  assert.equal(defaultTradeListingScope({ sector: "trainers" }), null);
});
