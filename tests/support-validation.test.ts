import assert from "node:assert/strict";
import test from "node:test";
import { supportMessageSchema } from "../validation/content";

const validRequest = {
  name: "Sam Candidate",
  email: "sam@example.com",
  topic: "jobs",
  message: "I need help checking the application instructions for a listing.",
};

test("support request accepts a valid, bounded message", () => {
  const parsed = supportMessageSchema.safeParse(validRequest);
  assert.equal(parsed.success, true);
});

test("support request rejects invalid email addresses", () => {
  const parsed = supportMessageSchema.safeParse({ ...validRequest, email: "not-an-email" });
  assert.equal(parsed.success, false);
});

test("support request rejects short messages and oversized payload fields", () => {
  assert.equal(supportMessageSchema.safeParse({ ...validRequest, message: "help" }).success, false);
  assert.equal(supportMessageSchema.safeParse({ ...validRequest, message: "x".repeat(4001) }).success, false);
});

test("support request accepts a honeypot value so the route can silently ignore bots", () => {
  const parsed = supportMessageSchema.safeParse({ ...validRequest, website: "https://spam.example" });
  assert.equal(parsed.success, true);
});
