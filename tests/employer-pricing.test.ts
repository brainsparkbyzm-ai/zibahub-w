import assert from "node:assert/strict";
import test from "node:test";
import { employerMarketCountries, getEmployerMarketPricing, isSupportedEmployerMarket } from "../lib/employer-pricing";
import { companySchema } from "../validation/content";

test("country-specific employer prices cover all seven primary markets", () => {
  assert.deepEqual(employerMarketCountries, [
    "United States",
    "Canada",
    "United Kingdom",
    "Germany",
    "France",
    "Australia",
    "New Zealand",
  ]);
});

test("all launch prices use local currencies and positive integer minor units", () => {
  const expectedCurrencies: Record<string, string> = {
    "United States": "USD",
    Canada: "CAD",
    "United Kingdom": "GBP",
    Germany: "EUR",
    France: "EUR",
    Australia: "AUD",
    "New Zealand": "NZD",
  };

  for (const country of employerMarketCountries) {
    const pricing = getEmployerMarketPricing(country);
    assert.equal(pricing.currency, expectedCurrencies[country]);
    for (const key of ["COMPANY", "FEATURED", "PREMIUM", "RECRUITER_MONTHLY", "TRAINING_PROMOTION", "SPONSORED_PLACEMENT"] as const) {
      assert.ok(Number.isSafeInteger(pricing[key]) && pricing[key] > 0, `${country} ${key} should be a valid minor-unit amount`);
    }
    assert.ok(pricing.COMPANY < pricing.FEATURED);
    assert.ok(pricing.FEATURED < pricing.PREMIUM);
  }
});

test("ISO country aliases select the correct local currency", () => {
  assert.equal(getEmployerMarketPricing("US").currency, "USD");
  assert.equal(getEmployerMarketPricing("UK").currency, "GBP");
  assert.equal(getEmployerMarketPricing("CA").currency, "CAD");
  assert.equal(getEmployerMarketPricing("AU").currency, "AUD");
  assert.equal(getEmployerMarketPricing("NZ").currency, "NZD");
  assert.equal(getEmployerMarketPricing("DE").currency, "EUR");
  assert.equal(getEmployerMarketPricing("FR").currency, "EUR");
});

test("unknown and missing country values use the documented US fallback", () => {
  assert.equal(getEmployerMarketPricing("Japan").currency, "USD");
  assert.equal(getEmployerMarketPricing(null).country, "United States");
});


test("employer company profiles require an explicit supported core market", () => {
  const base = {
    name: "Northline Electrical Ltd",
    website: "https://northline.example",
  };
  assert.equal(companySchema.safeParse({ ...base, country: "Canada" }).success, true);
  assert.equal(companySchema.safeParse({ ...base, country: "New Zealand" }).success, true);
  assert.equal(companySchema.safeParse({ ...base, country: "Japan" }).success, false);
  assert.equal(companySchema.safeParse(base).success, false);
});


test("only the seven priced markets can initiate paid checkout", () => {
  for (const country of employerMarketCountries) {
    assert.equal(isSupportedEmployerMarket(country), true);
  }
  assert.equal(isSupportedEmployerMarket("US"), true);
  assert.equal(isSupportedEmployerMarket("UK"), true);
  assert.equal(isSupportedEmployerMarket(null), false);
  assert.equal(isSupportedEmployerMarket("Ireland"), false);
  assert.equal(isSupportedEmployerMarket("Japan"), false);
});
