import assert from "node:assert/strict";
import test from "node:test";
import { selectYubHubPage } from "../lib/yubhub-page";

test("selects a deterministic page for the same run inputs", () => {
  assert.equal(selectYubHubPage(10, 20500, 2, 4, 0), selectYubHubPage(10, 20500, 2, 4, 0));
});

test("page offsets move across provider pages and wrap safely", () => {
  assert.equal(selectYubHubPage(5, 100, 0, 0, 0), 1);
  assert.equal(selectYubHubPage(5, 100, 0, 0, 1), 2);
  assert.equal(selectYubHubPage(5, 100, 0, 0, 4), 5);
  assert.equal(selectYubHubPage(5, 100, 0, 0, 5), 1);
});

test("handles sources with one or missing pages", () => {
  assert.equal(selectYubHubPage(1, 100, 2, 3, 500), 1);
  assert.equal(selectYubHubPage(0, 100, 2, 3, 7), 1);
  assert.equal(selectYubHubPage(Number.NaN, 100, 2, 3, 7), 1);
});

test("clamps invalid and excessive offsets", () => {
  assert.equal(selectYubHubPage(10, 100, 0, 0, -10), selectYubHubPage(10, 100, 0, 0, 0));
  assert.equal(selectYubHubPage(10, 100, 0, 0, 1000), selectYubHubPage(10, 100, 0, 0, 500));
  assert.equal(selectYubHubPage(10, 100, 0, 0, 1.5), selectYubHubPage(10, 100, 0, 0, 0));
});
