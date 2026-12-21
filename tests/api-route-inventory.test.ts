import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import test from "node:test";

const EXPECTED_API_ROUTES = [
  "admin/employer-leads/[id]/draft/route.ts",
  "admin/employer-leads/[id]/route.ts",
  "admin/employer-leads/route.ts",
  "admin/job-feed-clients/route.ts",
  "admin/job-syndication/route.ts",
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
  "billing/subscription/checkout/route.ts",
  "billing/subscription/portal/route.ts",
  "cron/alerts/route.ts",
  "cron/cleanup/route.ts",
  "cron/jooble/route.ts",
  "cron/jobiba/route.ts",
  "cron/usajobs/route.ts",
  "cron/yubhub/route.ts",
  "cron/yubhub/batch-1/route.ts",
  "cron/yubhub/batch-2/route.ts",
  "cron/yubhub/batch-3/route.ts",
  "cron/yubhub/batch-4/route.ts",
  "cron/yubhub/batch-5/route.ts",
  "cron/yubhub/batch-6/route.ts",
  "cron/yubhub/batch-7/route.ts",
  "cron/yubhub/batch-8/route.ts",
  "cron/yubhub/batch-9/route.ts",
  "employer/applications/[id]/route.ts",
  "employer/candidates/route.ts",
  "employer/company/route.ts",
  "employer/documents/[id]/route.ts",
  "employer/documents/route.ts",
  "employer/jobs/[id]/route.ts",
  "employer/jobs/[id]/status/route.ts",
  "employer/courses/route.ts",
  "employer/jobs/route.ts",
  "guest-posts/route.ts",
  "health/route.ts",
  "jobs/[slug]/apply/route.ts",
  "jobs/[slug]/report/route.ts",
  "jobs/[slug]/save/route.ts",
  "jobs/route.ts",
  "newsletter/route.ts",
  "partner/employer-jobs/route.ts",
  "partner/external-jobs/route.ts",
  "partner/jobs/import/route.ts",
  "partner/jobs/route.ts",
  "notifications/read/route.ts",
  "profile/route.ts",
  "search/route.ts",
  "support/route.ts",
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

// Employer document handlers require an authenticated employer/admin and enforce company ownership.
const REQUIRED_ROUTE_GUARDS: Record<string, RegExp> = {
  "admin/employer-leads/[id]/draft/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/employer-leads/[id]/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/employer-leads/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/job-feed-clients/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/job-syndication/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "admin/system-check/route.ts": /requireRole\(\["ADMIN"\]\)/,
  "alerts/route.ts": /requireUser\(\)/,
  "billing/checkout/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "billing/subscription/checkout/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "billing/subscription/portal/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/courses/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "cron/alerts/route.ts": /requireCronAuthorization\(request\)/,
  "cron/cleanup/route.ts": /requireCronAuthorization\(request\)/,
  "cron/jooble/route.ts": /requireCronAuthorization\(request\)/,
  "cron/jobiba/route.ts": /requireCronAuthorization\(request\)/,
  "cron/usajobs/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-1/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-2/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-3/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-4/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-5/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-6/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-7/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-8/route.ts": /requireCronAuthorization\(request\)/,
  "cron/yubhub/batch-9/route.ts": /requireCronAuthorization\(request\)/,
  "employer/applications/[id]/route.ts": /requireRole\(\["EMPLOYER"\]\)/,
  "employer/candidates/route.ts": /requireRole\(\["EMPLOYER"\]\)/,
  "employer/company/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/documents/[id]/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/documents/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/jobs/[id]/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/jobs/[id]/status/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "employer/jobs/route.ts": /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/,
  "jobs/[slug]/apply/route.ts": /requireUser\(\)/,
  "jobs/[slug]/save/route.ts": /requireUser\(\)/,
  "notifications/read/route.ts": /requireUser\(\)/,
  "profile/route.ts": /requireUser\(\)/,
  "auth/verify/route.ts": /requireUser\(\)/,
};

const PUBLIC_ROUTE_CONTROLS: Record<string, RegExp[]> = {
  "affiliate/course/[slug]/route.ts": [/rateLimit\(/, /protocol !== "https:"/],
  "affiliate/go/[slug]/route.ts": [/rateLimit\(/, /recordAffiliateClick\(/],
  "auth/forgot/route.ts": [/requestPasswordReset\(/],
  "auth/login/route.ts": [/loginUser\(/],
  "auth/logout/route.ts": [/readBody\(request\)/, /logoutUser\(/],
  "auth/register/route.ts": [/registerUser\(/],
  "auth/reset/route.ts": [/rateLimit\(/, /resetPassword\(/],
  "guest-posts/route.ts": [/rateLimit\(/, /guestPostSchema\.safeParse/, /requestSponsoredGuestPost\(/, /paymentsConfigured\(\)/],
  "health/route.ts": [/SELECT 1/, /Cache-Control/],
  "jobs/[slug]/report/route.ts": [/rateLimit\(/, /reportSchema\.safeParse/],
  "jobs/route.ts": [/rateLimit\(/, /FILTER_KEYS/],
  "newsletter/route.ts": [/rateLimit\(/, /z\.object/],
  "partner/employer-jobs/route.ts": [/partnerJobsResponse\(request, "employer"\)/],
  "partner/external-jobs/route.ts": [/partnerJobsResponse\(request, "external"\)/],
  "partner/jobs/import/route.ts": [/requirePartnerApiClient\(request, "jobs:write"\)/, /readTextBody\(request\)/, /importBatchSchema\.safeParse/, /status: "PENDING"/, /jobSyndicationConsent\.deleteMany/],
  "partner/jobs/route.ts": [/partnerJobsResponse\(request, "all"\)/],
  "search/route.ts": [/rateLimit\(/, /globalSearch\(/],
  "support/route.ts": [/rateLimit\(/, /supportMessageSchema\.safeParse/],
  "webhooks/stripe/route.ts": [/stripe\.webhooks\.constructEvent/],
};

test("all API routes have an explicit authorization or public-abuse-control classification", () => {
  const classifiedRoutes = [...Object.keys(REQUIRED_ROUTE_GUARDS), ...Object.keys(PUBLIC_ROUTE_CONTROLS)].sort();
  assert.deepEqual(classifiedRoutes, [...EXPECTED_API_ROUTES].sort(), "Every route must have exactly one security classification.");
});

test("privileged and account-scoped routes retain their required role/session guards", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  for (const [route, guard] of Object.entries(REQUIRED_ROUTE_GUARDS)) {
    const source = readFileSync(join(apiDirectory, route), "utf8");
    assert.match(source, guard, `${route} is missing its required authentication/authorization guard`);
  }
});

test("public and token-based routes retain their explicit abuse or signature controls", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  for (const [route, controls] of Object.entries(PUBLIC_ROUTE_CONTROLS)) {
    const source = readFileSync(join(apiDirectory, route), "utf8");
    for (const control of controls) {
      assert.match(source, control, `${route} is missing expected public-route control ${control}`);
    }
  }
});


test("employer acquisition and recruiter billing routes retain validation, suppression and abuse controls", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  const addLead = readFileSync(join(apiDirectory, "admin", "employer-leads", "route.ts"), "utf8");
  const updateLead = readFileSync(join(apiDirectory, "admin", "employer-leads", "[id]", "route.ts"), "utf8");
  const draftLead = readFileSync(join(apiDirectory, "admin", "employer-leads", "[id]", "draft", "route.ts"), "utf8");
  const recruiterCheckout = readFileSync(join(apiDirectory, "billing", "subscription", "checkout", "route.ts"), "utf8");
  const recruiterPortal = readFileSync(join(apiDirectory, "billing", "subscription", "portal", "route.ts"), "utf8");

  assert.match(addLead, /rateLimit\(/);
  assert.match(addLead, /leadSchema\.safeParse/);
  assert.match(addLead, /https:/);
  assert.match(updateLead, /rateLimit\(/);
  assert.match(updateLead, /optOut/);
  assert.match(draftLead, /buildEmployerOutreachDraft/);
  assert.match(recruiterCheckout, /rateLimit\(/);
  assert.match(recruiterPortal, /rateLimit\(/);
});


test("employer course submission requires verification, moderation, and abuse protection", () => {
  const apiDirectory = join(process.cwd(), "app", "api");
  const route = readFileSync(join(apiDirectory, "employer", "courses", "route.ts"), "utf8");
  assert.match(route, /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/);
  assert.match(route, /emailVerifiedAt/);
  assert.match(route, /rateLimit\(/);
  assert.match(route, /courseSchema\.safeParse/);
  assert.match(route, /status:\s*"PENDING"/);
  assert.match(route, /protocol\s*!==\s*"https:"/);
});


test("unpaid sponsored guest posts cannot be approved or published through the admin API", () => {
  const adminRoute = readFileSync(join(process.cwd(), "app", "api", "admin", "route.ts"), "utf8");
  assert.match(adminRoute, /sponsored_payment_required/);
  assert.match(adminRoute, /guestPost\.sponsoredPaidAt/);
});


test("unpaid sponsored guest posts cannot be approved or published via the admin endpoint", () => {
  const adminRoute = readFileSync(join(process.cwd(), "app", "api", "admin", "route.ts"), "utf8");
  assert.match(adminRoute, /sponsored_payment_required/);
  assert.match(adminRoute, /guestPost\.sponsoredPaidAt/);
});
