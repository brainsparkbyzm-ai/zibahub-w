import assert from "node:assert/strict";
import test from "node:test";
import { hasValidCronAuthorization } from "../lib/cron-auth";
import { assertSameOrigin, clientIp } from "../lib/origin";
import { createContentSecurityPolicy, createCspNonce } from "../lib/security-headers";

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
