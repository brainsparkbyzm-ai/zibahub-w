import assert from "node:assert/strict";
import test from "node:test";
import {
  hasIndexableCountryJobSupply,
  hasPublishedArticleHub,
  MIN_INDEXABLE_JOBS_FOR_COUNTRY_LANDING,
} from "../lib/site-indexability";

test("country landing pages need a minimum of five indexable vacancies", () => {
  assert.equal(MIN_INDEXABLE_JOBS_FOR_COUNTRY_LANDING, 5);
  assert.equal(hasIndexableCountryJobSupply(0), false);
  assert.equal(hasIndexableCountryJobSupply(1), false);
  assert.equal(hasIndexableCountryJobSupply(4), false);
  assert.equal(hasIndexableCountryJobSupply(5), true);
  assert.equal(hasIndexableCountryJobSupply(25), true);
});

test("invalid country job counts never qualify for indexing", () => {
  assert.equal(hasIndexableCountryJobSupply(-1), false);
  assert.equal(hasIndexableCountryJobSupply(4.5), false);
  assert.equal(hasIndexableCountryJobSupply(Number.NaN), false);
  assert.equal(hasIndexableCountryJobSupply(Number.POSITIVE_INFINITY), false);
});

test("the articles hub is indexable only when at least one original article is published", () => {
  assert.equal(hasPublishedArticleHub(0), false);
  assert.equal(hasPublishedArticleHub(1), true);
  assert.equal(hasPublishedArticleHub(10), true);
  assert.equal(hasPublishedArticleHub(-1), false);
});
