import assert from "node:assert/strict";
import test from "node:test";
import { extendPlacementWindow } from "../lib/placement";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-21T00:00:00.000Z");

test("starts a paid placement for 30 days from payment confirmation", () => {
  assert.equal(extendPlacementWindow(null, now).getTime(), now.getTime() + 30 * DAY);
});

test("extends an active sponsored placement from its current expiry", () => {
  const current = new Date(now.getTime() + 4 * DAY);
  assert.equal(extendPlacementWindow(current, now).getTime(), current.getTime() + 30 * DAY);
});

test("expired placements restart from the new payment date", () => {
  const expired = new Date(now.getTime() - 3 * DAY);
  assert.equal(extendPlacementWindow(expired, now).getTime(), now.getTime() + 30 * DAY);
});

test("rejects invalid placement duration", () => {
  assert.throws(() => extendPlacementWindow(null, now, 0), RangeError);
  assert.throws(() => extendPlacementWindow(null, now, 366), RangeError);
});
