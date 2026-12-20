import assert from "node:assert/strict";
import test from "node:test";
import { currencies, jobPostingCountries } from "../config/geo";
import { jobSchema } from "../validation/content";

const validJob = {
  title: "Qualified Electrician",
  description: "Install, maintain and inspect electrical systems while following site safety procedures and applicable standards.",
  salaryCurrency: "USD",
  employmentType: "FULL_TIME",
  locationType: "ON_SITE",
  applicationMethod: "ONSITE",
};

test("job form/server validation accept every configured primary and secondary market", () => {
  for (const country of jobPostingCountries) {
    const parsed = jobSchema.safeParse({ ...validJob, country });
    assert.equal(parsed.success, true, `Expected ${country} to be accepted`);
  }
});

test("job validation rejects countries outside the configured markets", () => {
  const parsed = jobSchema.safeParse({ ...validJob, country: "Japan" });
  assert.equal(parsed.success, false);
});

test("every allowed job-posting country has a local default currency", () => {
  for (const country of jobPostingCountries) {
    assert.match(currencies[country] || "", /^[A-Z]{3}$/, `Expected a currency for ${country}`);
  }
  assert.equal(currencies.Australia, "AUD");
  assert.equal(currencies["New Zealand"], "NZD");
  assert.equal(currencies["United Kingdom"], "GBP");
});
