import assert from "node:assert/strict";
import test from "node:test";
import {
  JOB_POSTING_COUNTRIES,
  JOB_POSTING_CURRENCIES,
  PRIMARY_MARKET_COUNTRIES,
  SECONDARY_EMPLOYER_COUNTRIES,
  jobCurrencyForCountry,
} from "../config/markets";
import { jobSchema } from "../validation/content";

const validJob = {
  title: "Qualified Electrician",
  description: "Install, maintain and repair electrical systems across commercial and industrial sites.",
  employmentType: "FULL_TIME",
  salaryType: "ANNUAL",
  locationType: "ON_SITE",
  applicationMethod: "ONSITE",
};

test("ZibaHub exposes seven primary markets and four secondary employer markets", () => {
  assert.deepEqual(PRIMARY_MARKET_COUNTRIES, [
    "United States",
    "United Kingdom",
    "Canada",
    "Germany",
    "France",
    "Australia",
    "New Zealand",
  ]);
  assert.deepEqual(SECONDARY_EMPLOYER_COUNTRIES, [
    "Netherlands",
    "Ireland",
    "Spain",
    "Italy",
  ]);
  assert.equal(JOB_POSTING_COUNTRIES.length, 11);
});

test("employer job validation accepts every configured posting country", () => {
  for (const country of JOB_POSTING_COUNTRIES) {
    const parsed = jobSchema.safeParse({
      ...validJob,
      country,
      salaryCurrency: jobCurrencyForCountry(country),
    });
    assert.equal(parsed.success, true, `Expected ${country} to be accepted`);
  }
});

test("Australia and New Zealand use their local salary currencies", () => {
  assert.equal(jobCurrencyForCountry("Australia"), "AUD");
  assert.equal(jobCurrencyForCountry("New Zealand"), "NZD");
  assert.ok(JOB_POSTING_CURRENCIES.includes("AUD"));
  assert.ok(JOB_POSTING_CURRENCIES.includes("NZD"));
});

test("unsupported countries are rejected for employer job postings", () => {
  const parsed = jobSchema.safeParse({
    ...validJob,
    country: "Pakistan",
    salaryCurrency: "PKR",
  });
  assert.equal(parsed.success, false);
});
