import assert from "node:assert/strict";
import test from "node:test";
import { findAggregatedJobDuplicates } from "../lib/job-feed-reconciliation";

const base = {
  title: "Journeyman Electrician",
  externalCompanyName: "Northline Electrical Ltd.",
  country: "Canada",
  region: "Ontario",
  city: "Ottawa",
  description: "Install, inspect, maintain and repair commercial electrical systems. Read drawings, complete electrical testing, follow safety requirements and document completed work. Journeyperson certification required.",
  applicationCount: 0,
  savedCount: 0,
};

test("plans expiry only for exact duplicate provider records and keeps the oldest stable record", () => {
  const result = findAggregatedJobDuplicates([
    { ...base, id: "newer", createdAt: new Date("2026-12-10T00:00:00Z") },
    { ...base, id: "older", createdAt: new Date("2026-12-01T00:00:00Z") },
  ]);

  assert.equal(result.duplicateGroups.length, 1);
  assert.equal(result.duplicateGroups[0].keeperId, "older");
  assert.deepEqual(result.duplicateIds, ["newer"]);
  assert.deepEqual(result.protectedDuplicateIds, []);
});

test("prefers the candidate-used record and protects duplicate copies with applications or saves", () => {
  const result = findAggregatedJobDuplicates([
    { ...base, id: "no-activity", createdAt: new Date("2026-12-01T00:00:00Z") },
    { ...base, id: "applied", applicationCount: 1, createdAt: new Date("2026-12-02T00:00:00Z") },
    { ...base, id: "saved", savedCount: 1, createdAt: new Date("2026-12-03T00:00:00Z") },
  ]);

  assert.equal(result.duplicateGroups[0].keeperId, "applied");
  assert.deepEqual(result.duplicateIds, ["no-activity"]);
  assert.deepEqual(new Set(result.protectedDuplicateIds), new Set(["saved"]));
});

test("different employers, locations and descriptions remain separate", () => {
  const result = findAggregatedJobDuplicates([
    { ...base, id: "original", createdAt: new Date("2026-12-01T00:00:00Z") },
    { ...base, id: "other-employer", externalCompanyName: "Other Electrical Ltd.", createdAt: new Date("2026-12-02T00:00:00Z") },
    { ...base, id: "other-city", city: "Toronto", createdAt: new Date("2026-12-03T00:00:00Z") },
    { ...base, id: "other-description", description: base.description + " Weekend shifts may be required.", createdAt: new Date("2026-12-04T00:00:00Z") },
  ]);

  assert.equal(result.duplicateGroups.length, 0);
  assert.deepEqual(result.duplicateIds, []);
});

test("incomplete records without a trustworthy fingerprint are not reconciled as duplicates", () => {
  const result = findAggregatedJobDuplicates([
    { ...base, id: "missing-employer", externalCompanyName: null, createdAt: new Date() },
    { ...base, id: "missing-locality", city: null, region: null, createdAt: new Date() },
    { ...base, id: "thin-description", description: "Electrician wanted.", createdAt: new Date() },
  ]);

  assert.equal(result.duplicateGroups.length, 0);
});
