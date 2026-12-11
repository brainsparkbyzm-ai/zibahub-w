import assert from "node:assert/strict";
import test from "node:test";
import { jobFingerprint } from "../lib/job-fingerprint";

const base = {
  title: "Industrial Millwright",
  externalCompanyName: "TorontoJobs.ca Recruitment Division",
  country: "Canada",
  region: "Ontario",
  city: "Pickering",
  postedAt: "2026-12-02T14:00:00.000Z",
  description: "Industrial maintenance role supporting machinery, preventative maintenance and equipment reliability on a manufacturing site.",
};

test("identical aggregator copies receive the same fingerprint despite harmless formatting changes", () => {
  const first = jobFingerprint(base);
  const copy = jobFingerprint({
    ...base,
    title: " INDUSTRIAL   MILLWRIGHT ",
    externalCompanyName: "TORONTOJOBS.CA Recruitment Division",
    description: "Industrial maintenance role supporting machinery, preventative maintenance and equipment reliability on a manufacturing site.",
  });
  assert.ok(first);
  assert.equal(copy, first);
});

test("fingerprints remain distinct when company, location, posting day or job description differs", () => {
  const original = jobFingerprint(base);
  assert.ok(original);
  assert.notEqual(jobFingerprint({ ...base, externalCompanyName: "Another employer" }), original);
  assert.notEqual(jobFingerprint({ ...base, city: "Whitby" }), original);
  assert.notEqual(jobFingerprint({ ...base, postedAt: "2026-12-03T14:00:00.000Z" }), original);
  assert.notEqual(jobFingerprint({ ...base, description: "Different skilled mechanical role carrying out separate maintenance duties and inspections." }), original);
});

test("identical listings with an unknown-employer placeholder still fingerprint when the full description matches", () => {
  const unknownEmployer = { ...base, externalCompanyName: "Employer not listed" };
  const fingerprint = jobFingerprint(unknownEmployer);
  assert.ok(fingerprint);
  assert.equal(jobFingerprint({ ...unknownEmployer, title: "Industrial Millwright" }), fingerprint);
  assert.notEqual(
    jobFingerprint({ ...unknownEmployer, description: "A different maintenance role with different responsibilities, machinery, requirements and shift arrangements." }),
    fingerprint,
  );
});

test("fingerprints are skipped when essential source identity is missing", () => {
  assert.equal(jobFingerprint({ ...base, externalCompanyName: "" }), null);
  assert.equal(jobFingerprint({ ...base, description: "A short description." }), null);
  assert.equal(jobFingerprint({ ...base, city: null, region: null }), null);
  assert.equal(jobFingerprint({ ...base, postedAt: undefined }), null);
  assert.equal(jobFingerprint({ ...base, postedAt: null }), null);
});
