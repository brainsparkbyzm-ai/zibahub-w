import assert from "node:assert/strict";
import test from "node:test";
import { defaultTradeListingScope, jobOriginScope } from "../lib/job-scope";

test("the default jobs directory is restricted to classified trade jobs", () => {
  assert.deepEqual(defaultTradeListingScope({}), { tradeId: { not: null } });
  assert.deepEqual(defaultTradeListingScope({ trade: "electrician" }), { tradeId: { not: null } });
});

test("explicit non-trade sector pages can include industry jobs without a trade classification", () => {
  assert.equal(defaultTradeListingScope({ sector: "hotels" }), null);
  assert.equal(defaultTradeListingScope({ sector: "grocery" }), null);
  assert.equal(defaultTradeListingScope({ sector: "trainers" }), null);
});


test("keeps expanded public YubHub sectors outside the trade-only default scope", () => {
  for (const sector of ["warehousing", "manufacturing", "engineering", "maintenance", "operations"]) {
    assert.equal(defaultTradeListingScope({ sector }), null);
  }
});

test("employer and external feeds can be browsed separately", () => {
  assert.deepEqual(jobOriginScope("employer"), { companyId: { not: null } });
  assert.deepEqual(jobOriginScope("external"), { companyId: null, source: { not: null } });
  assert.equal(jobOriginScope(undefined), null);
  assert.equal(jobOriginScope("unknown"), null);
});
