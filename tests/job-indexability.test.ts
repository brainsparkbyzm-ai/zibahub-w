import assert from "node:assert/strict";
import test from "node:test";
import { parseImportedSalary } from "../lib/salary";
import {
  isIndexableJob,
  isJobPostingSchemaEligible,
  MIN_INDEXABLE_JOB_DESCRIPTION_CHARS,
  MIN_JOB_POSTING_SCHEMA_DESCRIPTION_CHARS,
} from "../lib/job-indexability";

const richDescription = "Skilled trade role details. ".repeat(30).slice(0, MIN_INDEXABLE_JOB_DESCRIPTION_CHARS + 80);
const fullDescription = "Responsibilities, qualifications, work environment and application information. ".repeat(12)
  .slice(0, MIN_JOB_POSTING_SCHEMA_DESCRIPTION_CHARS + 100);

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

test("rejects snippets shorter than the minimum meaningful vacancy summary", () => {
  assert.equal(isIndexableJob({ ...externalJob, description: "Welder Job Reference: EJ17111402" }), false);
  assert.equal(isIndexableJob({
    ...externalJob,
    description: "x".repeat(MIN_INDEXABLE_JOB_DESCRIPTION_CHARS - 1),
  }), false);
});

test("allows a concise real vacancy snippet with employer, source, application and locality", () => {
  assert.ok(richDescription.length >= MIN_INDEXABLE_JOB_DESCRIPTION_CHARS);
  assert.equal(isIndexableJob(externalJob), true);
  assert.equal(isIndexableJob({
    ...externalJob,
    city: null,
    region: "East Sussex",
  }), true);
});

test("rejects generic or undisclosed employer placeholders", () => {
  for (const employer of ["Employer not listed", "Unknown employer", "Undisclosed employer", "N/A"]) {
    assert.equal(isIndexableJob({ ...externalJob, externalCompanyName: employer }), false);
  }
});

test("requires a real safe source URL and application destination", () => {
  assert.equal(isIndexableJob({ ...externalJob, sourceUrl: "not-a-url" }), false);
  assert.equal(isIndexableJob({ ...externalJob, applicationTarget: "javascript:alert(1)" }), false);
  assert.equal(isIndexableJob({ ...externalJob, sourceUrl: "https://user:pass@jobs.example.test/123" }), false);
});

test("requires a specific locality and country for external vacancies", () => {
  assert.equal(isIndexableJob({ ...externalJob, city: null, region: null }), false);
  assert.equal(isIndexableJob({ ...externalJob, country: " " }), false);
});

test("rejects descriptions made up of cookie-consent and footer boilerplate", () => {
  const cookieBoilerplate = `All Rights Reserved. Cookie Preferences Cookie Preferences We use technology, such as cookies, to improve site functionality, personalize content, and analyze web traffic. By clicking "Accept" you also allow optional advertising, analytics, and candidate conversion. `.repeat(4);
  assert.ok(cookieBoilerplate.length >= MIN_JOB_POSTING_SCHEMA_DESCRIPTION_CHARS);
  assert.equal(isIndexableJob({ ...externalJob, description: cookieBoilerplate }), false);
  assert.equal(isJobPostingSchemaEligible({ ...externalJob, description: cookieBoilerplate }), false);
});

test("only full vacancy descriptions receive JobPosting structured data", () => {
  assert.equal(isIndexableJob(externalJob), true);
  assert.equal(isJobPostingSchemaEligible(externalJob), false);
  assert.equal(isJobPostingSchemaEligible({ ...externalJob, description: fullDescription }), true);
});

test("allows substantial employer-owned vacancies without an external feed link", () => {
  assert.equal(isIndexableJob({
    ...externalJob,
    companyId: "company_123",
    externalCompanyName: null,
    sourceUrl: null,
    applicationTarget: null,
  }), true);
  assert.equal(isJobPostingSchemaEligible({
    ...externalJob,
    companyId: "company_123",
    externalCompanyName: null,
    sourceUrl: null,
    applicationTarget: null,
    description: fullDescription,
  }), true);
});

test("still rejects thin employer-owned vacancies", () => {
  assert.equal(isIndexableJob({
    ...externalJob,
    companyId: "company_123",
    description: "Short vacancy summary",
  }), false);
});


test("does not publish numeric pay when the feed omits its pay period", () => {
  const salary = parseImportedSalary("$24 - $32 CAD", "CAD");
  assert.deepEqual(salary, {
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: "CAD",
    salaryType: "UNSPECIFIED",
  });
});

test("keeps verified hourly and annual pay values with their period", () => {
  assert.deepEqual(parseImportedSalary("$24 - $32 hourly CAD", "CAD"), {
    salaryMin: 2400,
    salaryMax: 3200,
    salaryCurrency: "CAD",
    salaryType: "HOURLY",
  });
  assert.deepEqual(parseImportedSalary("£32,000 - £40,000 annually GBP", "GBP"), {
    salaryMin: 3200000,
    salaryMax: 4000000,
    salaryCurrency: "GBP",
    salaryType: "ANNUAL",
  });
});
