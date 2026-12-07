import assert from "node:assert/strict";
import test from "node:test";
import { registerSchema, resetSchema } from "../validation/auth";

const validRegistration = {
  name: "Test Candidate",
  email: "candidate@example.com",
  password: "StrongPass123",
  role: "USER" as const,
};

test("registration accepts a valid candidate account", () => {
  assert.equal(registerSchema.safeParse(validRegistration).success, true);
});

test("registration rejects ADMIN self-assignment", () => {
  const result = registerSchema.safeParse({ ...validRegistration, role: "ADMIN" });
  assert.equal(result.success, false);
});

test("registration rejects weak passwords", () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: "weak" }).success, false);
});

test("registration rejects invalid email addresses", () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, email: "not-an-email" }).success, false);
});

test("password reset requires a sufficiently long token and strong password", () => {
  assert.equal(resetSchema.safeParse({ token: "short", password: "StrongPass123" }).success, false);
  assert.equal(resetSchema.safeParse({ token: "123456789012345678901234", password: "StrongPass123" }).success, true);
});
