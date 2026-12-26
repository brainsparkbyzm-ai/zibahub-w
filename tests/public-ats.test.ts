import assert from "node:assert/strict";
import test from "node:test";
import { parsePublicAtsBoardConfig, parsePublicAtsResponse, type PublicAtsBoard } from "../lib/public-ats";

const now = new Date("2026-12-21T00:00:00.000Z");
const rightsReference = "https://employer.example/partner-authorization";
const board: PublicAtsBoard = { provider: "greenhouse", board: "sample-electric", company: "Sample Electrical Ltd", country: "Canada", rightsReference };
const description = "<p>Join our electrical team supporting commercial projects. Install, inspect and maintain electrical systems while following workplace safety standards and local electrical codes.</p>";

test("validates authorized multi-provider country board configuration", () => {
  const result = parsePublicAtsBoardConfig(JSON.stringify([
    { provider: "greenhouse", board: "sample-electric", company: "Sample Electrical Ltd", country: "Canada", rightsReference },
    { provider: "lever", board: "sample-hvac", company: "Sample HVAC Ltd", country: "United Kingdom", rightsReference, region: "eu" },
    { provider: "ashby", board: "sample-build", company: "Sample Build Ltd", country: "Australia", rightsReference },
  ]));
  assert.equal(result.boards.length, 3);
  assert.deepEqual(result.errors, []);
  assert.equal(result.boards[1].region, "eu");
});

test("rejects unapproved or invalid board configuration", () => {
  const result = parsePublicAtsBoardConfig(JSON.stringify([
    { provider: "unknown", board: "x", company: "Example Ltd", country: "Canada", rightsReference },
    { provider: "greenhouse", board: "sample", company: "Example Ltd", country: "Canada" },
    { provider: "greenhouse", board: "other", company: "Example Ltd", country: "Canada", rightsReference, region: "eu" },
    { provider: "ashby", board: "sample", company: "Example Ltd", country: "Pakistan", rightsReference },
  ]));
  assert.equal(result.boards.length, 0);
  assert.equal(result.errors.length, 4);
});

test("parses fresh Greenhouse jobs with secure employer application destination", () => {
  const result = parsePublicAtsResponse(board, { jobs: [{
    id: 101, internal_job_id: 101, title: "Electrician Apprentice", updated_at: "2026-12-20T10:00:00Z",
    absolute_url: "https://boards.greenhouse.io/sample-electric/jobs/101",
    location: { name: "Toronto, ON" }, content: "&lt;p&gt;Join our electrical team supporting commercial and industrial projects. Install, inspect and maintain electrical systems, diagnose equipment faults, complete planned preventative maintenance and follow workplace safety standards and applicable electrical codes.&lt;/p&gt;",
  }] }, now);
  assert.equal(result.fetched, 1);
  assert.equal(result.rejected, 0);
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].city, "Toronto");
  assert.equal(result.jobs[0].region, "ON");
  assert.equal(result.jobs[0].employmentType, "APPRENTICESHIP");
  assert.equal(result.jobs[0].applyUrl, result.jobs[0].sourceUrl);
  assert.equal(result.jobs[0].description.includes("<p>"), false);
  assert.match(result.jobs[0].description, /&lt;p&gt;Join our electrical team/);
  assert.equal(result.jobs[0].description.includes("<script"), false);
});

test("rejects Greenhouse prospect posts that are not genuine vacancies", () => {
  const result = parsePublicAtsResponse(board, { jobs: [{
    id: 102, internal_job_id: null, title: "General Application", updated_at: "2026-12-20T10:00:00Z",
    absolute_url: "https://boards.greenhouse.io/sample-electric/jobs/102",
    location: { name: "Toronto, ON" }, content: description,
  }] }, now);
  assert.equal(result.jobs.length, 0);
  assert.equal(result.rejected, 1);
});

test("parses public Lever postings and uses the direct application URL", () => {
  const leverBoard: PublicAtsBoard = { ...board, provider: "lever", board: "sample-hvac" };
  const result = parsePublicAtsResponse(leverBoard, [{
    id: "posting-1", text: "HVAC Technician", createdAt: Date.parse("2026-12-20T10:00:00Z"),
    country: "CA", categories: { location: "Calgary, AB", commitment: "Full-time" },
    descriptionPlain: "Maintain commercial heating ventilation and air conditioning systems. Diagnose faults, replace components and complete planned preventative maintenance safely.",
    urls: { show: "https://jobs.lever.co/sample-hvac/posting-1", apply: "https://jobs.lever.co/sample-hvac/posting-1/apply" },
    state: "published", distributionChannels: ["public"], workplaceType: "on-site",
  }], now);
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].applyUrl.endsWith("/apply"), true);
  assert.equal(result.jobs[0].employmentType, "FULL_TIME");
});

test("accepts listed Ashby postings and rejects unlisted postings", () => {
  const ashbyBoard: PublicAtsBoard = { ...board, provider: "ashby", board: "sample-build" };
  const base = {
    id: "ashby-1", title: "Maintenance Technician", location: "Remote - Canada",
    isListed: true, isRemote: true, publishedAt: "2026-12-19T09:00:00Z",
    descriptionPlain: "Support facility maintenance, inspect equipment and perform repairs across the site portfolio. Coordinate preventive work and document maintenance activities.",
    jobUrl: "https://jobs.ashbyhq.com/sample-build/job-1",
    applyUrl: "https://jobs.ashbyhq.com/sample-build/job-1/application",
    workplaceType: "Remote", address: { postalAddress: { addressCountry: "Canada" } },
    compensation: { scrapeableCompensationSalarySummary: "CAD 80,000 - CAD 95,000 per year" },
  };
  const included = parsePublicAtsResponse(ashbyBoard, { jobs: [base] }, now);
  const excluded = parsePublicAtsResponse(ashbyBoard, { jobs: [{ ...base, isListed: false }] }, now);
  assert.equal(included.jobs.length, 1);
  assert.equal(included.jobs[0].locationType, "REMOTE");
  assert.match(included.jobs[0].salaryText || "", /80,000/);
  assert.equal(excluded.jobs.length, 0);
  assert.equal(excluded.rejected, 1);
});

test("rejects wrong-country, stale, incomplete and insecure postings", () => {
  const good = {
    id: "job-1", text: "Electrician", createdAt: Date.parse("2026-12-20T10:00:00Z"),
    categories: { location: "Los Angeles, CA" }, country: "US",
    descriptionPlain: "Install and maintain commercial electrical systems, troubleshoot equipment and complete safe inspections. Follow approved plans and local electrical codes.",
    urls: { show: "https://jobs.lever.co/sample/job-1", apply: "https://jobs.lever.co/sample/job-1/apply" },
  };
  const usaBoard: PublicAtsBoard = { ...board, provider: "lever", country: "United States" };
  const california = parsePublicAtsResponse(usaBoard, [good], now);
  const wrongCountry = parsePublicAtsResponse(usaBoard, [{ ...good, country: "DE" }], now);
  const stale = parsePublicAtsResponse(usaBoard, [{ ...good, createdAt: Date.parse("2026-10-01T00:00:00Z") }], now);
  const insecure = parsePublicAtsResponse(usaBoard, [{ ...good, urls: { show: "http://jobs.example.com/1", apply: "https://jobs.example.com/1/apply" } }], now);
  assert.equal(california.jobs.length, 1, `California state code must not be mistaken for Canada: ${JSON.stringify({ jobs: california.jobs, rejected: california.rejected, errors: california.errors })}`);
  assert.equal(wrongCountry.jobs.length, 0);
  assert.equal(stale.jobs.length, 0);
  assert.equal(insecure.jobs.length, 0);
});
