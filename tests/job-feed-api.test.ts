import assert from "node:assert/strict";
import test from "node:test";
import { hashToken, randomToken } from "../lib/password";

test("partner API keys are high-entropy opaque tokens and are stored as one-way hashes", () => {
  const key = `zh_live_${randomToken()}`;
  assert.match(key, /^zh_live_[A-Za-z0-9_-]{40,}$/);
  assert.equal(hashToken(key).length, 64);
  assert.notEqual(hashToken(key), key);
  assert.equal(hashToken(key), hashToken(key));
});

test("different partner API keys have different hashes", () => {
  const first = `zh_live_${randomToken()}`;
  const second = `zh_live_${randomToken()}`;
  assert.notEqual(hashToken(first), hashToken(second));
});
