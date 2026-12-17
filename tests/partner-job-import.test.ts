import assert from "node:assert/strict";
import test from "node:test";
import { isFreshPartnerJobDate, partnerJobExternalId } from "../lib/partner-job-feed";

test("partner job IDs are stable within one key and namespaced across partners", () => {
  const first = partnerJobExternalId("client-a", "provider-job-42");
  assert.equal(first, partnerJobExternalId("client-a", "provider-job-42"));
  assert.notEqual(first, partnerJobExternalId("client-b", "provider-job-42"));
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("partner job freshness allows recent and near-future posting timestamps only", () => {
  const now = new Date("2026-12-17T12:00:00.000Z");
  assert.equal(isFreshPartnerJobDate(new Date("2026-12-01T12:00:00.000Z"), now), true);
  assert.equal(isFreshPartnerJobDate(new Date("2026-12-18T12:00:00.000Z"), now), true);
  assert.equal(isFreshPartnerJobDate(new Date("2026-09-01T12:00:00.000Z"), now), false);
  assert.equal(isFreshPartnerJobDate(new Date("2026-12-20T12:00:00.000Z"), now), false);
});
