import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { SignJWT } from "jose";
import { hasValidCronAuthorization } from "../lib/cron-auth";
import { assertSameOrigin, clientIp } from "../lib/origin";
import { createContentSecurityPolicy, createCspNonce } from "../lib/security-headers";
import { readBoundedJson, readBoundedText } from "../lib/bounded-response";
import { companySchema, guestPostSchema, jobSchema, profileSchema } from "../validation/content";
import { pageNumber } from "../lib/query";
import { verifySessionToken } from "../lib/session-edge";

test("cron authorization rejects missing, short, malformed and incorrect secrets", () => {
  const secret = "a".repeat(48);
  assert.equal(hasValidCronAuthorization(`Bearer ${secret}`, secret), true);
  assert.equal(hasValidCronAuthorization(null, secret), false);
  assert.equal(hasValidCronAuthorization("Basic token", secret), false);
  assert.equal(hasValidCronAuthorization(`Bearer ${"b".repeat(48)}`, secret), false);
  assert.equal(hasValidCronAuthorization(`Bearer ${secret}`, "short"), false);
  assert.equal(hasValidCronAuthorization(`Bearer ${secret} `, secret), false);
});

test("CSP nonce is fresh per request and the script policy blocks inline handlers", () => {
  const first = createCspNonce();
  const second = createCspNonce();
  assert.match(first, /^[A-Za-z0-9+/]{24}$/);
  assert.notEqual(first, second);

  const policy = createContentSecurityPolicy(first);
  const scriptDirective = policy.split("; ").find((part) => part.startsWith("script-src "));
  assert.ok(scriptDirective);
  assert.ok(scriptDirective.includes(`'nonce-${first}'`));
  assert.match(scriptDirective, /'strict-dynamic'/);
  assert.doesNotMatch(scriptDirective, /'unsafe-inline'|'unsafe-eval'/);
  assert.match(policy, /script-src-attr 'none'/);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /base-uri 'self'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.throws(() => createContentSecurityPolicy("invalid"));
});

test("same-origin guard rejects cross-origin and missing Origin requests", () => {
  const sameOrigin = new Request("http://internal-service:3000/api/profile", {
    method: "POST",
    headers: {
      origin: "https://zibahub.vercel.app",
      host: "zibahub.vercel.app",
      "x-forwarded-proto": "https",
    },
  });
  assert.doesNotThrow(() => assertSameOrigin(sameOrigin));

  const crossOrigin = new Request("https://internal-service/api/profile", {
    method: "POST",
    headers: {
      origin: "https://attacker.example",
      host: "zibahub.vercel.app",
      "x-forwarded-proto": "https",
    },
  });
  assert.throws(() => assertSameOrigin(crossOrigin));

  const missingOrigin = new Request("https://zibahub.vercel.app/api/profile", {
    method: "POST",
    headers: { host: "zibahub.vercel.app" },
  });
  assert.throws(() => assertSameOrigin(missingOrigin));
});

test("client IP parser uses the validated originating address, not proxy suffixes or arbitrary strings", () => {
  const request = new Request("https://zibahub.vercel.app/", {
    headers: { "x-forwarded-for": "198.51.100.9, 10.0.0.2", "x-real-ip": "203.0.113.7" },
  });
  assert.equal(clientIp(request), "203.0.113.7");

  const fallback = new Request("https://zibahub.vercel.app/", {
    headers: { "x-forwarded-for": "not-an-ip", "x-real-ip": "203.0.113.7" },
  });
  assert.equal(clientIp(fallback), "203.0.113.7");

  const malformed = new Request("https://zibahub.vercel.app/", {
    headers: { "x-forwarded-for": "not-an-ip", "x-real-ip": "also-not-an-ip" },
  });
  assert.equal(clientIp(malformed), "unknown");
});


test("upstream response readers enforce byte limits and reject malformed JSON", async () => {
  const valid = new Response(JSON.stringify({ jobs: [] }), {
    headers: { "content-type": "application/json" },
  });
  assert.deepEqual(await readBoundedJson(valid, 128, "Test provider"), { jobs: [] });

  const oversized = new Response("x".repeat(32), { headers: { "content-type": "text/plain" } });
  await assert.rejects(readBoundedText(oversized, 16, "Test provider"), /size limit/);

  const malformed = new Response("{not-json}", {
    headers: { "content-type": "application/json" },
  });
  await assert.rejects(readBoundedJson(malformed, 128, "Test provider"), /invalid JSON/);
});

test("job input validation blocks database integer overflow and invalid expiry dates", () => {
  const validJob = {
    title: "Qualified electrician",
    description: "A full job description with sufficient details about the role and required experience.",
    country: "Canada",
    salaryCurrency: "CAD",
    employmentType: "FULL_TIME",
    locationType: "ON_SITE",
    applicationMethod: "URL",
    applicationTarget: "https://jobs.example/apply",
  };

  assert.equal(jobSchema.safeParse({ ...validJob, salaryMin: 50_000, salaryMax: 75_000 }).success, true);
  assert.equal(jobSchema.safeParse({ ...validJob, salaryMin: 21_474_836.48 }).success, false);
  assert.equal(jobSchema.safeParse({ ...validJob, expiresAt: "not-a-date" }).success, false);
});


test("public job pagination prevents hostile offset expansion", () => {
  assert.equal(pageNumber("1"), 1);
  assert.equal(pageNumber("500"), 500);
  assert.equal(pageNumber("999999999"), 500);
  assert.equal(pageNumber("-1"), 1);
  assert.equal(pageNumber("not-a-number"), 1);
});


test("public write schemas strip client-controlled privilege and ownership fields", () => {
  const job = jobSchema.parse({
    title: "Qualified electrician",
    description: "A detailed job description with responsibilities and experience requirements.",
    country: "Canada",
    employmentType: "FULL_TIME",
    locationType: "ON_SITE",
    applicationMethod: "ONSITE",
    tier: "PREMIUM",
    status: "ACTIVE",
    companyId: "another-company",
    ownerId: "another-owner",
    isSeed: true,
  }) as Record<string, unknown>;
  for (const field of ["tier", "status", "companyId", "ownerId", "isSeed", "isAdmin", "isFeatured"]) {
    assert.equal(Object.hasOwn(job, field), false, `job schema accepted protected field: ${field}`);
  }

  const profile = profileSchema.parse({
    name: "Candidate",
    role: "ADMIN",
    status: "ACTIVE",
    email: "attacker@example.test",
    passwordHash: "attacker-controlled",
  }) as Record<string, unknown>;
  for (const field of ["role", "status", "email", "passwordHash"]) {
    assert.equal(Object.hasOwn(profile, field), false, `profile schema accepted protected field: ${field}`);
  }

  const company = companySchema.parse({
    name: "Example Company",
    country: "United States",
    ownerId: "another-owner",
    status: "PUBLISHED",
    isSeed: true,
  }) as Record<string, unknown>;
  for (const field of ["ownerId", "status", "isSeed"]) {
    assert.equal(Object.hasOwn(company, field), false, "company schema accepted protected field: " + field);
  }

  assert.equal(profileSchema.safeParse({ name: "Candidate", resumeUrl: "ftp://files.example.test/resume.pdf" }).success, false);
  assert.equal(profileSchema.safeParse({ name: "Candidate", resumeUrl: "https://files.example.test/resume.pdf" }).success, true);
  assert.equal(companySchema.safeParse({ name: "Example Company", country: "United States", website: "ftp://company.example.test" }).success, false);
  assert.equal(companySchema.safeParse({ name: "Example Company", country: "Canada", website: "https://company.example.test" }).success, true);

  const guestPost = {
    companyName: "Example Company",
    contactName: "Test Contact",
    contactEmail: "contact@example.test",
    title: "A useful skilled trades article",
    content: "This is a long enough body for the guest post validation test. ".repeat(2),
    category: "Careers",
  };
  assert.equal(guestPostSchema.safeParse({ ...guestPost, website: "ftp://company.example.test" }).success, false);
  assert.equal(guestPostSchema.safeParse({ ...guestPost, website: "https://company.example.test" }).success, true);
});


test("session token verification pins HS256 and rejects malformed or privileged claims", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  const secret = "session-regression-test-secret-".padEnd(48, "x");
  process.env.AUTH_SECRET = secret;
  const key = new TextEncoder().encode(secret);

  try {
    const valid = await new SignJWT({ sid: "session-id", role: "USER" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("user-id")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    assert.deepEqual(await verifySessionToken(valid), {
      sub: "user-id",
      sid: "session-id",
      role: "USER",
    });

    const alternateAlgorithm = await new SignJWT({ sid: "session-id", role: "USER" })
      .setProtectedHeader({ alg: "HS384" })
      .setSubject("user-id")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    assert.equal(await verifySessionToken(alternateAlgorithm), null);

    const invalidRole = await new SignJWT({ sid: "session-id", role: "SUPERADMIN" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("user-id")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    assert.equal(await verifySessionToken(invalidRole), null);

    const missingSessionId = await new SignJWT({ role: "USER" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("user-id")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    assert.equal(await verifySessionToken(missingSessionId), null);

    const missingSubject = await new SignJWT({ sid: "session-id", role: "USER" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(key);
    assert.equal(await verifySessionToken(missingSubject), null);

    assert.equal(await verifySessionToken(undefined), null);
  } finally {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
  }
});

test("load-test runner refuses missing approval, Production hosts, shared Vercel hosts and invalid durations", () => {
  const run = (extra: Record<string, string>) => spawnSync(
    process.execPath,
    ["scripts/security-load-test.mjs"],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        LOAD_TEST_BASE_URL: "",
        CONFIRM_STAGING_LOAD_TEST: "",
        LOAD_TEST_DURATION_SECONDS: "",
        ...extra,
      },
    },
  );

  const missingApproval = run({ LOAD_TEST_BASE_URL: "https://staging.example.com" });
  assert.notEqual(missingApproval.status, 0);
  assert.match(missingApproval.stderr, /CONFIRM_STAGING_LOAD_TEST=YES/);

  const production = run({
    LOAD_TEST_BASE_URL: "https://zibahub.vercel.app",
    CONFIRM_STAGING_LOAD_TEST: "YES",
  });
  assert.notEqual(production.status, 0);
  assert.match(production.stderr, /Production hosts are not permitted/);

  const sharedVercelHost = run({
    LOAD_TEST_BASE_URL: "https://staging.zibahub.vercel.app",
    CONFIRM_STAGING_LOAD_TEST: "YES",
  });
  assert.notEqual(sharedVercelHost.status, 0);
  assert.match(sharedVercelHost.stderr, /dedicated staging custom domain/);

  const invalidDuration = run({
    LOAD_TEST_BASE_URL: "https://staging.example.com",
    CONFIRM_STAGING_LOAD_TEST: "YES",
    LOAD_TEST_DURATION_SECONDS: "2",
  });
  assert.notEqual(invalidDuration.status, 0);
  assert.match(invalidDuration.stderr, /must be an integer from 5 to 30/);
});
