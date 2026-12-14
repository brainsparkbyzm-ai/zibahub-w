import assert from "node:assert/strict";
import test from "node:test";
import { jobFingerprint } from "../lib/job-fingerprint";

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
  const first = jobFingerprint({ ...baseJob, title: "Électricien - JOURNEYMAN", externalCompanyName: "Northline Électrical, Ltd." });
  const normalized = jobFingerprint({ ...baseJob, title: "electricien journeyman", externalCompanyName: "northline electrical ltd" });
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
