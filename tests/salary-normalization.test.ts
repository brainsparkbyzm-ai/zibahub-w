import assert from "node:assert/strict";
import test from "node:test";
import { parseImportedSalary } from "../lib/salary";
import { salaryRange } from "../lib/format";

test("hourly salaries retain their source period and currency", () => {
  assert.deepEqual(parseImportedSalary("CA$30 - CA$40 per hour", "CAD"), {
    salaryMin: 3000,
    salaryMax: 4000,
    salaryCurrency: "CAD",
    salaryType: "HOURLY",
  });
});

test("weekly salaries are normalized to annual equivalents", () => {
  assert.deepEqual(parseImportedSalary("£500 - £650 per week", "GBP"), {
    salaryMin: 2600000,
    salaryMax: 3380000,
    salaryCurrency: "GBP",
    salaryType: "ANNUAL",
  });
});

test("monthly salaries are normalized to annual equivalents", () => {
  assert.deepEqual(parseImportedSalary("CA$4,000/month", "CAD"), {
    salaryMin: 4800000,
    salaryMax: 4800000,
    salaryCurrency: "CAD",
    salaryType: "ANNUAL",
  });
});

test("k-formatted annual salary ranges are parsed correctly", () => {
  assert.deepEqual(parseImportedSalary("€45k - €55k per year", "EUR"), {
    salaryMin: 4500000,
    salaryMax: 5500000,
    salaryCurrency: "EUR",
    salaryType: "ANNUAL",
  });
});

test("implausibly low annual salary figures are withheld instead of displayed as pay", () => {
  assert.deepEqual(parseImportedSalary("£16/year", "GBP"), {
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: "GBP",
    salaryType: "UNSPECIFIED",
  });
});

test("missing salary remains explicitly unspecified", () => {
  assert.deepEqual(parseImportedSalary(undefined, "EUR"), {
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: "EUR",
    salaryType: "UNSPECIFIED",
  });
});

test("salary formatter hides numeric amounts when the pay period is unspecified", () => {
  assert.equal(salaryRange(4100, 6700, "USD", "UNSPECIFIED"), "Pay period not verified");
  assert.equal(salaryRange(null, null, "USD", "UNSPECIFIED"), "Pay period not verified");
});

test("salary formatter labels verified pay periods", () => {
  assert.equal(salaryRange(4100, 6700, "USD", "HOURLY"), "$41–$67/hr");
  assert.equal(salaryRange(4100000, 6700000, "USD", "ANNUAL"), "$41,000–$67,000/yr");
});
