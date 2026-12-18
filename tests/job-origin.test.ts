import assert from "node:assert/strict";
import test from "node:test";
import { jobOriginScope } from "../lib/job-scope";

test("direct employer listings and external feed listings have independent scopes", () => {
  assert.deepEqual(jobOriginScope("employer"), { companyId: { not: null } });
  assert.deepEqual(jobOriginScope("external"), { companyId: null, source: { not: null } });
  assert.equal(jobOriginScope(undefined), null);
  assert.equal(jobOriginScope("other"), null);
});
