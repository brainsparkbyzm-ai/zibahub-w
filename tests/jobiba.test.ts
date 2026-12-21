import assert from "node:assert/strict";
import test from "node:test";
import { isJobibaFeedApproved, JOBIBA_MARKETS, mapJobibaJob, matchJobibaTrade, safeJobibaJobUrl } from "../lib/jobiba";

const now = new Date("2026-12-21T12:00:00.000Z");
const validJob = {
  id: "job-123",
  title: "Qualified Electrician",
  url: "https://jobiba.com/job/qualified-electrician-123",
  apply_url: "https://jobiba.com/job/qualified-electrician-123",
  company: "Northstar Electrical Ltd",
  location: "Toronto, Ontario, Canada",
  description: "We are seeking an experienced electrician for commercial installations, planned maintenance and safe fault finding across client sites. Applicants must hold the required local electrical qualifications.",
  employment_type: "Full-time",
  remote_type: "On-site",
  salary_min: 32,
  salary_max: 42,
  salary_currency: "CAD",
  salary_period: "HOUR",
  date_posted: "2026-12-15T09:00:00.000Z",
  expiry_date: "2027-01-15T09:00:00.000Z",
  skills: ["Electrical installation", "Fault finding"],
};

test("Jobiba connector is mapped to all seven primary ZibaHub markets", () => {
  assert.deepEqual(JOBIBA_MARKETS.map((market) => market.code), ["us", "uk", "ca", "de", "fr", "au", "nz"]);
});

test("Jobiba source URLs are restricted to canonical HTTPS job pages on jobiba.com", () => {
  assert.equal(safeJobibaJobUrl(validJob.url), validJob.url);
  assert.equal(safeJobibaJobUrl("http://jobiba.com/job/123"), null);
  assert.equal(safeJobibaJobUrl("https://evil.example/job/123"), null);
  assert.equal(safeJobibaJobUrl("https://jobiba.com.evil.example/job/123"), null);
  assert.equal(safeJobibaJobUrl("https://jobiba.com:8443/job/123"), null);
  assert.equal(safeJobibaJobUrl("https://user@jobiba.com/job/123"), null);
});

test("Jobiba jobs preserve the original direct apply URL and carry source attribution", () => {
  const mapped = mapJobibaJob(validJob, JOBIBA_MARKETS[2], now);
  assert.ok(mapped);
  assert.equal(mapped.sourceUrl, validJob.url);
  assert.equal(mapped.applicationTarget, validJob.url);
  assert.match(mapped.description, /Source: Jobiba\.com\./);
  assert.equal(mapped.country, "Canada");
  assert.equal(mapped.city, "Toronto");
  assert.equal(mapped.region, "Ontario");
  assert.equal(mapped.salaryCurrency, "CAD");
  assert.equal(mapped.salaryType, "HOURLY");
  assert.equal(mapped.tradeSlug, "electrician");
});

test("Jobiba rejects missing, mismatched or unsafe apply URLs and low-quality vacancies", () => {
  assert.equal(mapJobibaJob({ ...validJob, apply_url: "https://jobiba.com/job/other" }, JOBIBA_MARKETS[2], now), null);
  assert.equal(mapJobibaJob({ ...validJob, company: "Unknown employer" }, JOBIBA_MARKETS[2], now), null);
  assert.equal(mapJobibaJob({ ...validJob, title: "Looking for an electrician to fix my home" }, JOBIBA_MARKETS[2], now), null);
  assert.equal(mapJobibaJob({ ...validJob, expiry_date: "2026-12-20T00:00:00.000Z" }, JOBIBA_MARKETS[2], now), null);
  assert.equal(mapJobibaJob({ ...validJob, description: "Electrician wanted." }, JOBIBA_MARKETS[2], now), null);
});

test("Jobiba trade classifier only accepts an unambiguous skilled-trade title", () => {
  assert.equal(matchJobibaTrade("Qualified Electrician"), "electrician");
  assert.equal(matchJobibaTrade("Industrial Maintenance Technician"), "industrial-maintenance");
  assert.equal(matchJobibaTrade("Project Manager - Electrical"), null);
  assert.equal(matchJobibaTrade("Electrician / Plumber"), null);
});


test("Jobiba feed access stays disabled unless the owner has explicit written approval", () => {
  assert.equal(isJobibaFeedApproved(undefined), false);
  assert.equal(isJobibaFeedApproved("false"), false);
  assert.equal(isJobibaFeedApproved("TRUE"), false);
  assert.equal(isJobibaFeedApproved("true"), true);
});
