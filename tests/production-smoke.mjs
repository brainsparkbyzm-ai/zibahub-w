import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const baseUrl = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const publicPages = [
  "/",
  "/jobs",
  "/jobs-in-canada",
  "/jobs-in-usa",
  "/jobs-in-australia",
  "/jobs-in-new-zealand",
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
  "/post-job",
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
  // Consume the full stream before continuing so async Server Components do
  // not leave background DB reads in flight while later checks reuse the
  // deliberately small Prisma pool.
  const body = await response.arrayBuffer();
  const noBodyStatus = [204, 205, 304].includes(response.status);
  const completed = new Response(noBodyStatus ? null : body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
  assert.ok(completed.status < 500, `${path} returned HTTP ${completed.status}`);
  return completed;
}

for (const path of publicPages) {
  const response = await get(path);
  assert.equal(response.status, 200, `${path} should resolve successfully (final URL: ${response.url})`);
  await response.arrayBuffer();
}

const root = await get("/");
const homeHtml = await root.text();
assert.match(homeHtml, /href="\/sign-in"/i, "home header should show Sign In");
assert.match(homeHtml, /href="\/post-job"/i, "header should route Post a Job to the candidate/employer entry page");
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

for (const country of ["United States", "United Kingdom", "Canada", "Germany", "France", "Australia", "New Zealand"]) {
  if (country === "Canada") continue; // The Canadian response is already validated above.
  const marketResponse = await get(`/api/jobs?country=${encodeURIComponent(country)}`);
  assert.equal(marketResponse.status, 200, `jobs API should accept the ${country} market`);
  const marketBody = await marketResponse.json();
  assert.equal(marketBody.ok, true, `jobs API should return ok=true for ${country}`);
  assert.ok(Array.isArray(marketBody.data?.jobs), `jobs API should return a jobs array for ${country}`);
}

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
      description: "Hotel housekeeping role supporting safe, clean and welcoming guest rooms and shared spaces. The successful candidate will prepare rooms between guest stays, replenish approved supplies, report maintenance issues, follow workplace health and safety procedures, use cleaning products according to instructions, and coordinate with the front desk and facilities teams. Applicants should be able to work reliably as part of a team, communicate clearly with supervisors, prioritize assigned rooms, protect guest privacy, and follow the employer's written procedures. The schedule, training, equipment and final duties will be confirmed by the hiring employer before an offer. Candidates should review the original employer listing and application instructions before sharing personal information. The role is based at the employer's hotel in Toronto, Canada, with on-site work and a full-time schedule. Previous housekeeping or hospitality experience is useful; role-specific orientation and safety training are provided by the employer.",
      country: "Canada",
      city: "Toronto",
      sourceUrl: "https://jobs.example.invalid/ci-smoke/hotel-housekeeper",
      applicationTarget: "https://jobs.example.invalid/ci-smoke/hotel-housekeeper/apply",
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

const defaultJobsResponse = await get("/api/jobs?country=Canada");
assert.equal(defaultJobsResponse.status, 200, "default trade jobs API should return HTTP 200");
const defaultJobsBody = await defaultJobsResponse.json();
const defaultJobSlugs = defaultJobsBody.data.jobs.map((job) => job.slug);
for (const industrySlug of sectorFixtureSlugs.slice(0, 3)) {
  assert.ok(!defaultJobSlugs.includes(industrySlug), "the default jobs API must not mix non-trade sector listings into skilled trades");
}

const unknownSectorResponse = await get("/api/jobs?country=Canada&sector=unknown");
assert.equal(unknownSectorResponse.status, 200, "unknown sector query should remain a valid filtered request");
const unknownSectorBody = await unknownSectorResponse.json();
const unknownSectorSlugs = unknownSectorBody.data.jobs.map((job) => job.slug);
for (const industrySlug of sectorFixtureSlugs.slice(0, 3)) {
  assert.ok(!unknownSectorSlugs.includes(industrySlug), "an unknown sector must not bypass the default trade-only scope");
}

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

const jobDetail = await get(`/jobs/${sectorFixtureSlugs[0]}`);
assert.equal(jobDetail.status, 200, "a published job should have a working detail page");
const jobDetailHtml = await jobDetail.text();
assert.match(jobDetailHtml, /Hotel Housekeeper/, "job detail should render the correct listing");
assert.match(jobDetailHtml, /"@type":"JobPosting"/, "published job detail should include JobPosting structured data");

assert.match(jobDetailHtml, /rel="canonical"/, "job detail should publish a canonical URL");

const successRouteSlugs = {
  trade: "__ci_trade_success__",
  apprenticeship: "__ci_apprenticeship_success__",
  article: "__ci_article_success__",
  guide: "__ci_guide_success__",
  course: "__ci_course_success__",
  product: "__ci_product_success__",
};
const smokeTrade = await prisma.trade.create({
  data: {
    name: "CI Smoke Electrician Trade",
    slug: successRouteSlugs.trade,
    summary: "Test trade summary",
    description: "Published trade content for route verification.",
    status: "PUBLISHED",
    isSeed: false,
  },
});
await prisma.apprenticeship.create({
  data: {
    slug: successRouteSlugs.apprenticeship,
    title: "CI Smoke Electrician Apprenticeship",
    description: "Published apprenticeship route fixture.",
    providerName: "CI Smoke Training",
    country: "Canada",
    city: "Toronto",
    duration: "18 months",
    tradeId: smokeTrade.id,
    status: "PUBLISHED",
    isSeed: false,
  },
});
await prisma.article.create({
  data: {
    slug: successRouteSlugs.article,
    title: "CI Smoke Trades Article",
    excerpt: "Published article route fixture.",
    content: "Article content for CI route verification.",
    category: "Careers",
    publishedAt: new Date(),
    status: "PUBLISHED",
    isSeed: false,
  },
});
await prisma.guide.create({
  data: {
    slug: successRouteSlugs.guide,
    title: "CI Smoke Trades Guide",
    excerpt: "Published guide route fixture.",
    content: "Guide content for CI route verification.",
    category: "Careers",
    publishedAt: new Date(),
    tradeId: smokeTrade.id,
    status: "PUBLISHED",
    isSeed: false,
  },
});
await prisma.course.create({
  data: {
    slug: successRouteSlugs.course,
    title: "CI Smoke Electrical Safety Course",
    description: "Published course route fixture.",
    delivery: "ONLINE",
    duration: "4 weeks",
    tradeId: smokeTrade.id,
    status: "PUBLISHED",
    isSeed: false,
  },
});
await prisma.affiliateProduct.create({
  data: {
    slug: successRouteSlugs.product,
    name: "CI Smoke Electrician Tool Kit",
    description: "Published product route fixture.",
    category: "Tools",
    tradeId: smokeTrade.id,
    status: "PUBLISHED",
    isSeed: false,
  },
});
for (const [route, expectedText] of [
  [`/trades/${successRouteSlugs.trade}`, "CI Smoke Electrician Trade"],
  [`/apprenticeships/${successRouteSlugs.apprenticeship}`, "CI Smoke Electrician Apprenticeship"],
  [`/articles/${successRouteSlugs.article}`, "CI Smoke Trades Article"],
  [`/guides/${successRouteSlugs.guide}`, "CI Smoke Trades Guide"],
  [`/training/${successRouteSlugs.course}`, "CI Smoke Electrical Safety Course"],
  [`/tools/${successRouteSlugs.product}`, "CI Smoke Electrician Tool Kit"],
]) {
  const response = await get(route);
  assert.equal(response.status, 200, `${route} should render published content`);
  assert.match(await response.text(), new RegExp(expectedText), `${route} should render its published record`);
}

// The salary route may stream its async Server Component after the initial HTML
// shell. Verify the published trade resolves successfully and is not marked
// noindex, without depending on text in the first streamed fallback chunk.
const salaryDetail = await get(`/salaries/${successRouteSlugs.trade}`);
assert.equal(salaryDetail.status, 200, "published salary detail route should resolve successfully");
const salaryDetailHtml = await salaryDetail.text();
assert.doesNotMatch(salaryDetailHtml, /name="robots"[^>]+content="noindex"/i, "published salary detail must remain indexable");

const search = await get("/api/search?q=welder");
assert.equal(search.status, 200, "search API should return HTTP 200");
assert.equal((await search.json()).ok, true, "search API should return ok=true");

const poolStartedAt = performance.now();
await Promise.all(Array.from({ length: 8 }, () => prisma.$queryRaw`SELECT 1`));
const concurrentPoolMs = performance.now() - poolStartedAt;
assert.ok(concurrentPoolMs < 3000, `8 concurrent database pings should finish within 3 seconds (took ${concurrentPoolMs.toFixed(1)} ms)`);

const performanceRoutes = ["/api/health", "/api/jobs?page=1", "/api/search?q=welder"];
const performanceResults = [];
for (const path of performanceRoutes) {
  const samples = [];
  for (let index = 0; index < 3; index += 1) {
    const startedAt = performance.now();
    const response = await get(path);
    samples.push(performance.now() - startedAt);
    assert.equal(response.status, 200, `${path} should remain healthy during repeated performance checks`);
    await response.arrayBuffer();
  }
  samples.sort((a, b) => a - b);
  const p95Ms = samples[Math.ceil(samples.length * 0.95) - 1];
  performanceResults.push({ path, p95Ms });
  assert.ok(p95Ms < 3000, `${path} p95 should remain below 3 seconds (was ${p95Ms.toFixed(1)} ms)`);
}

const robots = await get("/robots.txt");
assert.equal(robots.status, 200, "robots.txt should return HTTP 200");
assert.match(await robots.text(), /Sitemap:\s*https:\/\//i, "robots.txt should publish the sitemap URL");

const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200, "sitemap.xml should return HTTP 200");
const sitemapXml = await sitemap.text();
assert.match(sitemapXml, /<urlset[\s>]/, "sitemap.xml should contain a URL set");
assert.ok(sitemapXml.includes(`/jobs/${sectorFixtureSlugs[0]}`), "sitemap should include active non-seed jobs");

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
  ...["users","employers","jobs","duplicates","applications","trades","categories","apprenticeships","training","courses","guides","articles","guest-posts","products","clicks","ads","reports","moderation","payments","subscriptions","notifications","seo","settings","audit","system-check"].map((section) => `/admin/${section}`),
];
for (const path of protectedRoutes) {
  const response = await get(path, { redirect: "manual" });
  assert.equal(response.status, 307, `${path} should redirect unauthenticated visitors`);
  assert.match(response.headers.get("location") || "", /\/sign-in/, `${path} should redirect to sign-in`);
  await response.arrayBuffer();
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
  assert.ok(response.status === 200 || response.status === 404, `${path} should render a not-found response`);
  const html = await response.text();
  // Next.js may stream not-found UI with HTTP 200; the noindex directive is
  // required in either case so missing records cannot be indexed.
  assert.match(html, /name="robots"[^>]+content="noindex"/i, `${path} must prevent indexing when missing`);
  assert.match(html, /That page is not in the directory/i, `${path} should render the custom not-found UI`);
}


const smokeCandidateEmail = "ci-smoke-candidate@example.invalid";
const smokeEmployerEmail = "ci-smoke-employer@example.invalid";
const smokeAdminEmail = "ci-smoke-admin@example.invalid";
const smokePassword = randomBytes(32).toString("base64url");
const smokeAccounts = [];

const candidateRegistration = await get("/api/auth/register", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({
    name: "CI Smoke Candidate",
    email: smokeCandidateEmail,
    password: smokePassword,
    role: "USER",
  }),
});
assert.equal(candidateRegistration.status, 200, "valid candidate registration should succeed even without SMTP");
const candidateRegistrationBody = await candidateRegistration.json();
assert.equal(candidateRegistrationBody.ok, true, "candidate registration should return a successful result");
assert.match(candidateRegistrationBody.message, /email delivery is unavailable/i, "SMTP outage should return a clear recovery message");
assert.equal("devLink" in candidateRegistrationBody, false, "verification links must not be exposed in the production API response");
const candidateCookie = candidateRegistration.headers.get("set-cookie")?.split(";")[0];
assert.ok(candidateCookie, "candidate registration should create a session cookie");
const candidate = await prisma.user.findUnique({ where: { email: smokeCandidateEmail } });
assert.ok(candidate, "candidate account should be persisted");
smokeAccounts.push(candidate.id);

const candidateCode = "123456";
await prisma.emailVerificationToken.create({
  data: {
    userId: candidate.id,
    tokenHash: createHash("sha256").update(candidateCode).digest("hex"),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  },
});
const candidateVerification = await get("/api/auth/verify", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: candidateCookie },
  body: JSON.stringify({ code: candidateCode }),
});
assert.equal(candidateVerification.status, 200, "candidate should be able to verify its email using a six-digit code");
assert.equal((await candidateVerification.json()).redirect, "/dashboard", "candidate email verification should return to the candidate workspace");
assert.ok((await prisma.user.findUniqueOrThrow({ where: { id: candidate.id } })).emailVerifiedAt, "candidate email should be marked verified");

const candidateLogin = await get("/api/auth/login", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ email: smokeCandidateEmail, password: smokePassword }),
});
assert.equal(candidateLogin.status, 200, "registered candidate should be able to sign in");
assert.equal((await candidateLogin.json()).ok, true, "candidate login should return a successful result");
const candidateLoginCookie = candidateLogin.headers.get("set-cookie")?.split(";")[0];
assert.ok(candidateLoginCookie, "candidate login should establish a session cookie");
const candidateDashboard = await get("/dashboard", { headers: { cookie: candidateLoginCookie } });
assert.equal(candidateDashboard.status, 200, "registered candidate should be able to open their dashboard");
const candidateEmployerGuard = await get("/employer/jobs", { redirect: "manual", headers: { cookie: candidateCookie } });
assert.equal(candidateEmployerGuard.status, 307, "candidate role should not access employer workspace");
assert.match(candidateEmployerGuard.headers.get("location") || "", /\/dashboard/, "candidate employer access should redirect to dashboard");
const candidateAdminGuard = await get("/admin", { redirect: "manual", headers: { cookie: candidateCookie } });
assert.equal(candidateAdminGuard.status, 307, "candidate role should not access the admin workspace");
assert.match(candidateAdminGuard.headers.get("location") || "", /\/dashboard/, "candidate admin access should redirect to dashboard");

const employerRegistration = await get("/api/auth/register", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({
    name: "CI Smoke Employer",
    email: smokeEmployerEmail,
    password: smokePassword,
    role: "EMPLOYER",
    companyName: "CI Smoke Trades Ltd",
  }),
});
assert.equal(employerRegistration.status, 200, "valid employer registration should create an account");
assert.equal((await employerRegistration.json()).ok, true, "employer registration should return a successful result");
const employerCookie = employerRegistration.headers.get("set-cookie")?.split(";")[0];
assert.ok(employerCookie, "employer registration should create a session cookie");
const employer = await prisma.user.findUnique({ where: { email: smokeEmployerEmail }, include: { company: true } });
assert.ok(employer?.company, "employer registration should create a company profile");
assert.equal(employer.company.status, "PENDING", "new employer company must remain unpublished until listing payment succeeds");
smokeAccounts.push(employer.id);

const employerCode = "654321";
await prisma.emailVerificationToken.create({
  data: {
    userId: employer.id,
    tokenHash: createHash("sha256").update(employerCode).digest("hex"),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  },
});
const employerVerification = await get("/api/auth/verify", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: employerCookie },
  body: JSON.stringify({ code: employerCode }),
});
assert.equal(employerVerification.status, 200, "employer should be able to verify its email using a six-digit code");
assert.equal((await employerVerification.json()).redirect, "/employer/profile?checkout=company-listing", "employer verification should open the direct company listing payment flow");
assert.ok((await prisma.user.findUniqueOrThrow({ where: { id: employer.id } })).emailVerifiedAt, "employer email should be marked verified");

// Saving an employer's pending company must send them straight to the direct
// one-time listing payment modal, without routing them through Billing.
const companyProfileSave = await get("/api/employer/company", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: employerCookie },
  body: JSON.stringify({
    name: "CI Smoke Trades Ltd",
    website: "https://ci-smoke.example.invalid",
    description: "CI fixture company profile used to verify the direct employer listing payment path.",
    country: "Canada",
    region: "Ontario",
    city: "Toronto",
    size: "2-10",
  }),
});
assert.equal(companyProfileSave.status, 200, "verified employer should be able to save its company profile");
const companyProfileSaveBody = await companyProfileSave.json();
assert.equal(companyProfileSaveBody.ok, true, "company profile save should return success");
assert.equal(companyProfileSaveBody.redirect, "/employer/profile?checkout=company-listing", "pending company save should open the listing payment modal");
const pendingCompany = await prisma.company.findUniqueOrThrow({ where: { id: employer.company.id } });
assert.equal(pendingCompany.status, "PENDING", "saving a company profile must not publish it before payment");

const directListingProfile = await get("/employer/profile?checkout=company-listing", { headers: { cookie: employerCookie } });
assert.equal(directListingProfile.status, 200, "employer should open the direct company listing profile route");
const directListingHtml = await directListingProfile.text();
assert.match(directListingHtml, /role="dialog"/, "direct listing route should render its payment dialog");
assert.match(directListingHtml, /Activate your company page/, "payment dialog should explain the listing activation");
assert.match(directListingHtml, /One-time payment/, "payment dialog should show a one-time fee");
assert.match(directListingHtml, /No monthly subscription or automatic renewal/, "company listing must not imply a recurring payment");
assert.match(directListingHtml, /Online payment is not enabled yet/, "checkout must stay unavailable in CI without Stripe production credentials");

const employerPaymentsBeforeCheckout = await prisma.payment.count({ where: { userId: employer.id } });
const disabledCompanyCheckout = await fetch(new URL("/api/billing/checkout", baseUrl), {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: employerCookie },
  body: JSON.stringify({ product: "COMPANY_LISTING" }),
});
assert.equal(disabledCompanyCheckout.status, 503, "company checkout must refuse to charge while Stripe is not configured");
const disabledCompanyCheckoutBody = await disabledCompanyCheckout.json();
assert.equal(disabledCompanyCheckoutBody.error?.code, "payments_not_configured", "disabled checkout should return a safe Stripe readiness error");
assert.equal(await prisma.payment.count({ where: { userId: employer.id } }), employerPaymentsBeforeCheckout, "disabled checkout must not create a payment record or charge");


assert.ok((await prisma.user.findUniqueOrThrow({ where: { id: employer.id } })).emailVerifiedAt, "employer email should be marked verified");

// Simulate the state reached only after the signed Stripe webhook confirms the company listing payment.
await prisma.company.update({ where: { id: employer.company.id }, data: { status: "PUBLISHED" } });
const employerProfile = await get(`/employers/${employer.company.slug}`);
assert.equal(employerProfile.status, 200, "published employer profile should render");
assert.match(await employerProfile.text(), /CI Smoke Trades Ltd/, "employer profile should render its company name");
const employerLogin = await get("/api/auth/login", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ email: smokeEmployerEmail, password: smokePassword }),
});
assert.equal(employerLogin.status, 200, "registered employer should be able to sign in");
const employerLoginBody = await employerLogin.json();
assert.equal(employerLoginBody.redirect, "/employer", "employer login should redirect to the employer workspace");
const employerLoginCookie = employerLogin.headers.get("set-cookie")?.split(";")[0];
assert.ok(employerLoginCookie, "employer login should establish a session cookie");
const employerWorkspace = await get("/employer", { headers: { cookie: employerLoginCookie } });
assert.equal(employerWorkspace.status, 200, "registered employer should be able to open the hiring workspace");
const employerWorkspaceHtml = await employerWorkspace.text();
assert.doesNotMatch(employerWorkspaceHtml, /href="\\/employer\\/billing"/, "separate Billing navigation must be hidden from the employer workspace");
assert.match(employerWorkspaceHtml, /Activate company listing/, "pending employers should have a direct company listing action");
const jobSubmission = await get("/api/employer/jobs", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: employerCookie },
  body: JSON.stringify({
    title: "CI Test Electrician",
    description: "A full-time electrician role for a test company in the Canadian market.",
    country: "Canada",
    city: "Toronto",
    employmentType: "FULL_TIME",
    locationType: "ON_SITE",
    applicationMethod: "URL",
    applicationTarget: "https://example.invalid/apply",
  }),
});
assert.equal(jobSubmission.status, 200, "authenticated employer should be able to submit a valid job");
const jobSubmissionBody = await jobSubmission.json();
assert.equal(jobSubmissionBody.ok, true, "employer job submission should succeed");
const createdSmokeJob = await prisma.job.findFirst({ where: { title: "CI Test Electrician", companyId: employer.company.id } });
assert.ok(createdSmokeJob, "employer job should be stored for review");
assert.equal(createdSmokeJob.status, "ACTIVE", "a verified employer on a paid company listing should publish new standard jobs automatically");
const employerEditPage = await get(`/employer/jobs/${createdSmokeJob.id}/edit`, { headers: { cookie: employerLoginCookie } });
assert.equal(employerEditPage.status, 200, "employer should be able to open its submitted job editor");

const systemCheckUnauthenticated = await get("/api/admin/system-check");
assert.equal(systemCheckUnauthenticated.status, 401, "system diagnostics must require an authenticated administrator");
const systemCheckEmailUnauthenticated = await get("/api/admin/system-check", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ action: "send-test-email" }),
});
assert.equal(systemCheckEmailUnauthenticated.status, 401, "test email must require an authenticated administrator");

const admin = await prisma.user.create({
  data: {
    name: "CI Smoke Admin",
    email: smokeAdminEmail,
    passwordHash: await bcrypt.hash(smokePassword, 10),
    role: "ADMIN",
    status: "ACTIVE",
    emailVerifiedAt: new Date(),
  },
});
smokeAccounts.push(admin.id);

const adminLogin = await get("/api/auth/login", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ email: smokeAdminEmail, password: smokePassword }),
});
assert.equal(adminLogin.status, 200, "admin should be able to sign in");
const adminLoginBody = await adminLogin.json();
assert.equal(adminLoginBody.redirect, "/admin", "admin login should redirect to the admin workspace");
const adminCookie = adminLogin.headers.get("set-cookie")?.split(";")[0];
assert.ok(adminCookie, "admin login should establish a session cookie");
assert.equal((await get("/admin", { headers: { cookie: adminCookie } })).status, 200, "admin should open the admin dashboard");
const systemCheckPage = await get("/admin/system-check", { headers: { cookie: adminCookie } });
assert.equal(systemCheckPage.status, 200, "admin should open the system checks page");
assert.match(await systemCheckPage.text(), /Database connection/i, "system checks page should render the database health card");
const systemCheckResponse = await fetch(new URL("/api/admin/system-check", baseUrl), {
  headers: { cookie: adminCookie },
});
const systemCheckBody = await systemCheckResponse.json();
assert.equal(
  systemCheckResponse.status,
  200,
  `admin system check should be available to administrators (safe response: ${JSON.stringify(systemCheckBody)})`,
);
assert.equal(systemCheckBody.ok, true, "admin system check should report a healthy test database");
assert.equal(systemCheckBody.database.ok, true, "database ping should succeed");
assert.equal(typeof systemCheckBody.database.latencyMs, "number", "database ping should report its latency");
assert.equal(typeof systemCheckBody.email.configured, "boolean", "SMTP readiness should be reported without exposing its settings");
assert.equal(systemCheckBody.email.configured, false, "CI smoke environment should not have production SMTP credentials");
const systemCheckEmailTest = await fetch(new URL("/api/admin/system-check", baseUrl), {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl, cookie: adminCookie },
  body: JSON.stringify({ action: "send-test-email" }),
});
const systemCheckEmailBody = await systemCheckEmailTest.json();
assert.equal(systemCheckEmailTest.status, 503, "admin self-test must report SMTP as unavailable when no provider is configured");
assert.equal(systemCheckEmailBody.ok, false, "SMTP self-test must never claim success without a configured provider");
assert.equal(systemCheckEmailBody.code, "email_not_configured", "SMTP self-test should return a safe actionable error code");

for (const section of ["users","employers","jobs","applications","trades","categories","apprenticeships","training","courses","guides","articles","guest-posts","products","clicks","ads","reports","moderation","payments","subscriptions","notifications","seo","settings","audit"]) {
  const response = await get(`/admin/${section}`, { headers: { cookie: adminCookie } });
  assert.equal(response.status, 200, `admin section ${section} should render successfully`);
  await response.arrayBuffer();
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
  body: JSON.stringify({ name: "Smoke Test", email: "smoke@example.com", password: smokePassword, role: "USER" }),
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
await prisma.apprenticeship.deleteMany({ where: { slug: successRouteSlugs.apprenticeship } });
await prisma.article.deleteMany({ where: { slug: successRouteSlugs.article } });
await prisma.guide.deleteMany({ where: { slug: successRouteSlugs.guide } });
await prisma.course.deleteMany({ where: { slug: successRouteSlugs.course } });
await prisma.affiliateProduct.deleteMany({ where: { slug: successRouteSlugs.product } });
await prisma.salaryBand.deleteMany({ where: { tradeId: smokeTrade.id } });
await prisma.trade.deleteMany({ where: { id: smokeTrade.id } });
if (smokeAccounts.length) {
  await prisma.auditLog.deleteMany({ where: { actorId: { in: smokeAccounts } } });
  await prisma.user.deleteMany({ where: { id: { in: smokeAccounts } } });
}
await prisma.$disconnect();

console.log(`Production smoke checks passed: ${publicPages.length} public pages, ${protectedRoutes.length} protected routes, dynamic 404s and published detail-page success paths, candidate/employer registration, candidate/employer/admin login, all admin sections, system diagnostics, dashboard roles, employer profile and job edit, employer job submission, database/API performance, sector filters, cron/API security, sitemap and security headers.`);
