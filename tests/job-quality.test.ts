import assert from "node:assert/strict";
import test from "node:test";
import { isLikelyServiceRequestTitle } from "../lib/job-quality";

test("filters consumer trade-service requests accidentally returned by job search feeds", () => {
  assert.equal(isLikelyServiceRequestTitle("Looking for an electrician to replace a faulty light switch"), true);
  assert.equal(isLikelyServiceRequestTitle("Book a plumber to repair a leaking tap"), true);
  assert.equal(isLikelyServiceRequestTitle("Need an electrician to install new sockets"), true);
});

test("keeps genuine employment vacancy titles", () => {
  assert.equal(isLikelyServiceRequestTitle("Journeyman Electrician"), false);
  assert.equal(isLikelyServiceRequestTitle("Electrician wanted for full-time site work"), false);
  assert.equal(isLikelyServiceRequestTitle("Maintenance Technician - Electrical"), false);
});
