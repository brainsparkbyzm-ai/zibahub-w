import assert from "node:assert/strict";
import test from "node:test";
import { parseImportedSalary } from "../lib/salary";

test("does not publish numeric pay when the period is missing", () => {
  const parsed = parseImportedSalary("$30,000 - $40,000", "AUD");
  assert.equal(parsed.salaryType, "UNSPECIFIED");
  assert.equal(parsed.salaryCurrency, "AUD");
  assert.equal(parsed.salaryMin, null);
  assert.equal(parsed.salaryMax, null);
});

test("keeps numeric hourly pay when the source states an hourly period", () => {
  const parsed = parseImportedSalary("£25 - £30 per hour");
  assert.equal(parsed.salaryType, "HOURLY");
  assert.equal(parsed.salaryCurrency, "GBP");
  assert.equal(parsed.salaryMin, 2500);
  assert.equal(parsed.salaryMax, 3000);
});

test("keeps numeric annual pay when the source states a yearly period", () => {
  const parsed = parseImportedSalary("€50k - €60k per year");
  assert.equal(parsed.salaryType, "ANNUAL");
  assert.equal(parsed.salaryCurrency, "EUR");
  assert.equal(parsed.salaryMin, 5_000_000);
  assert.equal(parsed.salaryMax, 6_000_000);
});
