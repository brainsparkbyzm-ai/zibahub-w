import assert from "node:assert/strict";
import test from "node:test";
import { jobFingerprint } from "../lib/job-fingerprint";
import { findAggregatedJobDuplicates } from "../lib/job-feed-reconciliation";

const baseJob = {
  title: "Journeyman Electrician",
  externalCompanyName: "Northline Electrical Ltd.",
  country: "Canada",
  region: "Ontario",
  city: "Ottawa",
  description: "Install, inspect, maintain and repair commercial electrical systems. Read and interpret drawings, complete electrical testing, follow safety requirements and document completed work. Journeyperson certification required.",
};

test("does not create a new identity when a provider refreshes the posting timestamp", () => {
  const first = jobFingerprint({ ...baseJob, postedAt: "2026-12-01T09:00:00.000Z" });
  const refreshed = jobFingerprint({ ...baseJob, postedAt: "2026-12-14T09:00:00.000Z" });
  assert.ok(first);
  assert.equal(refreshed, first);
});

test("normalizes punctuation, accents and case before fingerprinting", () => {
  const first = jobFingerprint({ ...baseJob, title: "Électricien", externalCompanyName: "Northline Électrical, Ltd." });
  const normalized = jobFingerprint({ ...baseJob, title: "electricien", externalCompanyName: "northline electrical ltd" });
  assert.ok(first);
  assert.equal(normalized, first);
});

test("keeps different employers, locations and vacancy descriptions separate", () => {
  const original = jobFingerprint(baseJob);
  assert.ok(original);
  assert.notEqual(jobFingerprint({ ...baseJob, externalCompanyName: "Other Electrical Ltd." }), original);
  assert.notEqual(jobFingerprint({ ...baseJob, city: "Toronto" }), original);
  assert.notEqual(jobFingerprint({ ...baseJob, description: baseJob.description + " Night shift rotation." }), original);
});

test("does not fingerprint snippets without a reliable employer, locality or enough detail", () => {
  assert.equal(jobFingerprint({ ...baseJob, externalCompanyName: null }), null);
  assert.equal(jobFingerprint({ ...baseJob, city: null, region: null }), null);
  assert.equal(jobFingerprint({ ...baseJob, description: "Electrician wanted." }), null);
});

type ReconciliationCandidate = Parameters<typeof findAggregatedJobDuplicates>[0][number];

const reconciliationJob = (overrides: Partial<ReconciliationCandidate> = {}): ReconciliationCandidate => ({
  id: "job-a",
  ...baseJob,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  applicationCount: 0,
  savedCount: 0,
  ...overrides,
});

test("reconciliation expires only exact fingerprint copies with no candidate activity", () => {
  const result = findAggregatedJobDuplicates([
    reconciliationJob({ id: "older" }),
    reconciliationJob({ id: "newer", createdAt: new Date("2026-12-05T00:00:00.000Z") }),
    reconciliationJob({ id: "different-description", description: baseJob.description + " Night shift." }),
  ]);
  assert.deepEqual(result.duplicateGroups, [{
    keeperId: "older",
    duplicateIds: ["newer"],
    protectedDuplicateIds: [],
  }]);
  assert.deepEqual(result.duplicateIds, ["newer"]);
  assert.deepEqual(result.protectedDuplicateIds, []);
});

test("candidate-referenced duplicates are protected while inactive copies can expire", () => {
  const result = findAggregatedJobDuplicates([
    reconciliationJob({ id: "saved", savedCount: 3 }),
    reconciliationJob({ id: "applied", applicationCount: 1 }),
    reconciliationJob({ id: "unused" }),
  ]);
  assert.deepEqual(result.duplicateGroups, [{
    keeperId: "saved",
    duplicateIds: ["unused"],
    protectedDuplicateIds: ["applied"],
  }]);
  assert.deepEqual(result.duplicateIds, ["unused"]);
  assert.deepEqual(result.protectedDuplicateIds, ["applied"]);
});

test("reconciliation does not collapse different employers or locations", () => {
  const result = findAggregatedJobDuplicates([
    reconciliationJob({ id: "a" }),
    reconciliationJob({ id: "b", externalCompanyName: "Another employer" }),
    reconciliationJob({ id: "c", city: "Toronto" }),
  ]);
  assert.deepEqual(result.duplicateGroups, []);
  assert.deepEqual(result.duplicateIds, []);
  assert.deepEqual(result.protectedDuplicateIds, []);
});

