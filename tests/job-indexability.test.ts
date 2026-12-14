import assert from "node:assert/strict";
import test from "node:test";
import { isIndexableJob, MIN_INDEXABLE_JOB_DESCRIPTION_CHARS } from "../lib/job-indexability";

const richDescription = "Skilled trade role details. ".repeat(30).slice(0, MIN_INDEXABLE_JOB_DESCRIPTION_CHARS + 80);

const externalJob = {
  description: richDescription,
  country: "United Kingdom",
  companyId: null,
  externalCompanyName: "Example Recruitment",
  sourceUrl: "https://jobs.example.test/listing/123",
  applicationTarget: "https://jobs.example.test/apply/123",
  city: "Manchester",
  region: null,
};

test("rejects short search-feed snippets from indexing", () => {
  assert.equal(isIndexableJob({ ...externalJob, description: "Welder Job Reference: EJ17111402" }), false);
});

test("allows a sufficiently detailed external vacancy with employer and application details", () => {
  assert.equal(isIndexableJob(externalJob), true);
});

test("requires a real source URL for external vacancies", () => {
  assert.equal(isIndexableJob({ ...externalJob, sourceUrl: "not-a-url" }), false);
});

test("requires an employer name and specific locality for external vacancies", () => {
  assert.equal(isIndexableJob({ ...externalJob, externalCompanyName: null }), false);
  assert.equal(isIndexableJob({ ...externalJob, city: null, region: null }), false);
});

test("allows substantial employer-owned vacancies without an external feed link", () => {
  assert.equal(isIndexableJob({
    ...externalJob,
    companyId: "company_123",
    externalCompanyName: null,
    sourceUrl: null,
    applicationTarget: null,
  }), true);
});

test("still rejects thin employer-owned vacancies", () => {
  assert.equal(isIndexableJob({
    ...externalJob,
    companyId: "company_123",
    description: "Short vacancy summary",
  }), false);
});
