import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import test from "node:test";

const EXPECTED_API_ROUTES = [
  "admin/route.ts",
  "admin/system-check/route.ts",
  "affiliate/course/[slug]/route.ts",
  "affiliate/go/[slug]/route.ts",
  "alerts/route.ts",
  "auth/forgot/route.ts",
  "auth/login/route.ts",
  "auth/logout/route.ts",
  "auth/register/route.ts",
  "auth/reset/route.ts",
  "auth/verify/route.ts",
  "billing/checkout/route.ts",
  "cron/alerts/route.ts",
  "cron/cleanup/route.ts",
  "cron/jooble/route.ts",
  "cron/yubhub/route.ts",
  "employer/applications/[id]/route.ts",
  "employer/candidates/route.ts",
  "employer/company/route.ts",
  "employer/jobs/[id]/route.ts",
  "employer/jobs/[id]/status/route.ts",
  "employer/jobs/route.ts",
  "guest-posts/route.ts",
  "health/route.ts",
  "jobs/[slug]/apply/route.ts",
  "jobs/[slug]/report/route.ts",
  "jobs/[slug]/save/route.ts",
  "jobs/route.ts",
  "newsletter/route.ts",
  "notifications/read/route.ts",
  "profile/route.ts",
  "search/route.ts",
  "webhooks/stripe/route.ts",
] as const;

function collectRouteFiles(directory: string, root = directory): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) return collectRouteFiles(fullPath, root);
    if (entry.isFile() && /^route\.(?:ts|tsx|js|jsx)$/.test(entry.name)) {
      return [relative(root, fullPath).split(sep).join("/")];
    }
    return [];
  });
}

test("all Next.js API route handlers are explicitly inventoried for security review", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  const actualRoutes = collectRouteFiles(apiDirectory).sort();
  const expectedRoutes = [...EXPECTED_API_ROUTES].sort();

  assert.deepEqual(
    actualRoutes,
    expectedRoutes,
    "API route inventory changed. Review the new/removed handler's auth, authorization, validation, rate limits, data access, and upstream calls before updating this allowlist.",
  );
});

test("employer company and job edits enforce per-account write limits", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  const companyRoute = readFileSync(join(apiDirectory, "employer", "company", "route.ts"), "utf8");
  const jobEditRoute = readFileSync(join(apiDirectory, "employer", "jobs", "[id]", "route.ts"), "utf8");

  assert.match(companyRoute, /rateLimit\(\x60employer:company-profile:\x24\{user\.id\}\x60, 20, 60 \* 60 \* 1000\)/);
  assert.match(jobEditRoute, /rateLimit\(\x60employer:job-edit:\x24\{user\.id\}\x60, 20, 60 \* 60 \* 1000\)/);
});
