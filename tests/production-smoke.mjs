import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const baseUrl = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const publicPages = [
  "/",
  "/jobs",
  "/jobs-in-canada",
  "/jobs-in-usa",
  "/jobs-in-uk",
  "/jobs-in-germany",
  "/jobs-in-france",
  "/jobs-in-netherlands",
  "/jobs-in-ireland",
  "/jobs-in-spain",
  "/jobs-in-italy",
  "/industries",
  "/trades",
  "/apprenticeships",
  "/salaries",
  "/training",
  "/tools",
  "/employers",
  "/for-employers",
  "/forgot-password",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/help",
  "/pricing",
  "/guides",
  "/articles",
  "/calculators",
  "/sponsored",
  "/search",
  "/sign-in",
  "/sign-up",
  "/reset-password",
  "/verify-email",
];

async function get(path, options) {
  const response = await fetch(new URL(path, baseUrl), options);
  assert.ok(response.status < 500, `${path} returned HTTP ${response.status}`);
  return response;
}

for (const path of publicPages) {
  const response = await get(path);
  assert.equal(response.status, 200, `${path} should resolve successfully (final URL: ${response.url})`);
}

const root = await get("/");
const homeHtml = await root.text();
assert.match(homeHtml, /href="\/sign-in"/i, "home header should show Sign In");
assert.match(homeHtml, /href="\/sign-up"/i, "home header should show Sign Up");
const primaryNav = homeHtml.match(/<nav[^>]*aria-label="Primary"[^>]*>[\s\S]*?<\/nav>/i);
assert.ok(primaryNav, "homepage should render its primary navigation");
for (const label of ["Jobs", "Industries", "Trades", "Apprenticeships", "Salaries", "Training", "Guides"]) {
  assert.ok(primaryNav[0].includes(`>${label}<`), `primary navigation should include ${label}`);
}
for (const [header, expected] of [
  ["strict-transport-security", "max-age="],
  ["x-frame-options", "DENY"],
  ["x-content-type-options", "nosniff"],
  ["referrer-policy", "strict-origin-when-cross-origin"],
  ["content-security-policy", "object-src 'none'"],
]) {
  const value = root.headers.get(header) || "";
  assert.ok(value.toLowerCase().includes(expected.toLowerCase()), `Missing or weak ${header} header`);
}

const health = await get("/api/health");
assert.equal(health.status, 200, "health endpoint should return HTTP 200");
assert.equal((await health.json()).ok, true, "health endpoint should report ok=true");

const jobs = await get("/api/jobs?country=Canada");
assert.equal(jobs.status, 200, "jobs API should return HTTP 200");
const jobsBody = await jobs.json();
assert.equal(jobsBody.ok, true, "jobs API should return ok=true");
assert.ok(Array.isArray(jobsBody.data?.jobs), "jobs API should return a jobs array");

const prisma = new PrismaClient();
const sectorFixtureSlugs = [
  "__ci_sector_hotel__",
  "__ci_sector_grocery__",
  "__ci_sector_trainer__",
  "__ci_sector_hvac_hotel_description_only__",
];
await prisma.job.createMany({
  data: [
    {
      slug: sectorFixtureSlugs[0],
      title: "Hotel Housekeeper",
      description: "Housekeeping role at a hotel.",
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "URL",
      status: "ACTIVE",
      externalCompanyName: "CI Smoke Employer",
    },
    {
      slug: sectorFixtureSlugs[1],
      title: "Grocery Clerk",
      description: "Stock and serve customers in a grocery store.",
      country: "Canada",
      employmentType: "PART_TIME",
      locationType: "ON_SITE",
      applicationMethod: "URL",
      status: "ACTIVE",
      externalCompanyName: "CI Smoke Employer",
    },
    {
      slug: sectorFixtureSlugs[2],
      title: "Fitness Trainer",
      description: "Coach members in strength and conditioning.",
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "URL",
      status: "ACTIVE",
      externalCompanyName: "CI Smoke Employer",
    },
    {
      slug: sectorFixtureSlugs[3],
      title: "HVAC Technician",
      description: "Maintain heating systems in hotel buildings.",
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "URL",
      status: "ACTIVE",
      externalCompanyName: "CI Smoke Employer",
    },
  ],
  skipDuplicates: true,
});

for (const [sector, expectedSlug] of [
  ["hotels", sectorFixtureSlugs[0]],
  ["grocery", sectorFixtureSlugs[1]],
  ["trainers", sectorFixtureSlugs[2]],
]) {
  const response = await get(`/api/jobs?country=Canada&sector=${sector}`);
  assert.equal(response.status, 200, `${sector} filter should return HTTP 200`);
  const payload = await response.json();
  assert.equal(payload.ok, true, `${sector} filter should return a successful response`);
  const slugs = payload.data.jobs.map((job) => job.slug);
  assert.ok(slugs.includes(expectedSlug), `${sector} filter should include its matching fixture`);
  assert.ok(!slugs.includes(sectorFixtureSlugs[3]), "a hotel mentioned only in an HVAC description must not classify as a hotel job");
}

const search = await get("/api/search?q=welder");
assert.equal(search.status, 200, "search API should return HTTP 200");
assert.equal((await search.json()).ok, true, "search API should return ok=true");

const robots = await get("/robots.txt");
assert.equal(robots.status, 200, "robots.txt should return HTTP 200");
assert.match(await robots.text(), /Sitemap:\s*https:\/\//i, "robots.txt should publish the sitemap URL");

const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200, "sitemap.xml should return HTTP 200");
assert.match(await sitemap.text(), /<urlset[\s>]/, "sitemap.xml should contain a URL set");

const protectedRoutes = [
  "/dashboard",
  "/dashboard/profile",
  "/dashboard/settings",
  "/dashboard/alerts",
  "/dashboard/applications",
  "/dashboard/notifications",
  "/jobs/saved",
  "/jobs/alerts",
  "/jobs/__ci_missing_job__/apply",
  "/employer",
  "/employer/jobs",
  "/employer/jobs/new",
  "/employer/jobs/__ci_missing_job__/edit",
  "/employer/applications",
  "/employer/candidates",
  "/employer/analytics",
  "/employer/billing",
  "/employer/profile",
  "/employer/settings",
  "/admin",
  "/admin/jobs",
];
for (const path of protectedRoutes) {
  const response = await get(path, { redirect: "manual" });
  assert.equal(response.status, 307, `${path} should redirect unauthenticated visitors`);
  assert.match(response.headers.get("location") || "", /\/sign-in/, `${path} should redirect to sign-in`);
}

const employerPostRedirect = await get("/employers/post", { redirect: "manual" });
assert.equal(employerPostRedirect.status, 307, "employer posting shortcut should redirect to the protected posting workflow");
assert.match(employerPostRedirect.headers.get("location") || "", /\/employer\/jobs\/new/, "employer posting shortcut should target the new-job workflow");

const missingContentRoutes = [
  "/jobs/__ci_missing_job__",
  "/trades/__ci_missing_trade__",
  "/apprenticeships/__ci_missing_apprenticeship__",
  "/articles/__ci_missing_article__",
  "/guides/__ci_missing_guide__",
  "/salaries/__ci_missing_salary__",
  "/tools/__ci_missing_tool__",
  "/training/__ci_missing_course__",
  "/employers/__ci_missing_employer__",
];
for (const path of missingContentRoutes) {
  const response = await get(path);
  assert.equal(response.status, 404, `${path} should return a clean 404 for an unknown record`);
}

const invalidRegistration = await get("/api/auth/register", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    origin: baseUrl,
  },
  body: JSON.stringify({ email: "not-an-email", password: "short" }),
});
assert.equal(invalidRegistration.status, 400, "registration should reject invalid input");


const csrfRejected = await get("/api/auth/register", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    origin: "https://evil.example",
  },
  body: JSON.stringify({ name: "Smoke Test", email: "smoke@example.com", password: "StrongPass123", role: "USER" }),
});
assert.equal(csrfRejected.status, 403, "registration should reject cross-origin requests");

const oversizedRegistration = await get("/api/auth/register", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    origin: baseUrl,
  },
  body: JSON.stringify({ payload: "x".repeat(1024 * 1024 + 32) }),
});
assert.equal(oversizedRegistration.status, 413, "registration should reject oversized JSON payloads");

for (const path of [
  "/api/cron/jooble",
  "/api/cron/yubhub",
  "/api/cron/alerts",
  "/api/cron/cleanup",
]) {
  const response = await get(path);
  assert.equal(response.status, 401, `${path} should reject requests without the cron bearer token`);
}

const employerApi = await get("/api/employer/jobs", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({}),
});
assert.equal(employerApi.status, 401, "employer job creation should require an authenticated role");

const billingApi = await get("/api/billing/checkout", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ tier: "FEATURED", jobId: "ci-smoke-job" }),
});
assert.equal(billingApi.status, 401, "billing checkout should require an authenticated employer");

await prisma.job.deleteMany({ where: { slug: { in: sectorFixtureSlugs } } });
await prisma.$disconnect();

console.log(`Production smoke checks passed: ${publicPages.length} public pages, ${protectedRoutes.length} protected routes, ${missingContentRoutes.length} dynamic 404 routes, employer-post redirect, core APIs, sitemap, robots and security headers.`);
