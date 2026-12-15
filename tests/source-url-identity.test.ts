import assert from "node:assert/strict";
import test from "node:test";
import { sourceUrlIdentity } from "../lib/source-url-identity";

test("normalizes host casing and removes URL fragments", () => {
  assert.equal(
    sourceUrlIdentity("HTTPS://Jobs.Example.com/opening/123#apply"),
    "https://jobs.example.com/opening/123",
  );
});

test("preserves path and query parameters that may identify a vacancy", () => {
  assert.equal(
    sourceUrlIdentity("https://jobs.example.com/opening/123?tenant=west"),
    "https://jobs.example.com/opening/123?tenant=west",
  );
});

test("rejects invalid, unsafe and credential-bearing URLs", () => {
  assert.equal(sourceUrlIdentity("not a url"), null);
  assert.equal(sourceUrlIdentity("javascript:alert(1)"), null);
  assert.equal(sourceUrlIdentity("https://user:pass@jobs.example.com/123"), null);
  assert.equal(sourceUrlIdentity(null), null);
  assert.equal(sourceUrlIdentity(" "), null);
});
