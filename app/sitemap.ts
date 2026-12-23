import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { db } from "@/lib/db";
import { isIndexableJob } from "@/lib/job-indexability";
import { hasIndexableCountryJobSupply, hasPublishedArticleHub, hasPublishedDirectoryContent } from "@/lib/site-indexability";

export const dynamic = "force-dynamic";

const JOB_INDEXABILITY_POLICY_UPDATED_AT = new Date("2026-12-15T00:00:00.000Z");

function readQueryResult<T>(
  result: PromiseSettledResult<T>,
  fallback: T,
  label: string,
): T {
  if (result.status === "fulfilled") return result.value;

  // Keep the public XML valid, but make partial database failures visible in
  // Netlify function logs instead of silently discarding every dynamic URL.
  console.error(`[sitemap] Could not load ${label}; those URLs were omitted.`);
  return fallback;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Staging is deliberately excluded from search discovery.
  if (process.env.SITE_NOINDEX === "true") return [];

  const now = new Date();

  const staticRoutes = [
    "",
    "/jobs",
    "/jobs-in-north-bay-ontario",
    "/jobs-in-newfoundland-labrador",
    "/industries",
    "/apprenticeships",
    "/for-employers",
    "/post-job",
    "/about",
    "/help",
    "/pricing",
    "/guides",
    "/calculators",
    "/sponsored",
    "/affiliate-disclosure",
    "/privacy",
    "/terms",
    "/contact",
  ].map((path) => ({
    // Static routes do not change on every sitemap request. Omitting
    // lastModified avoids sending Google a false "updated now" signal.
    url: `${brand.url}${path}`,
  }));

  // A single unavailable/temporarily failing content table must not remove
  // valid job URLs (or other directory URLs) from the entire sitemap.
  const results = await Promise.allSettled([
    db.job.findMany({
      where: {
        status: "ACTIVE",
        isSeed: false,
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          { OR: [{ companyId: null }, { company: { status: "PUBLISHED", isSeed: false } }] },
        ],
      },
      select: {
        slug: true,
        source: true,
        updatedAt: true,
        description: true,
        country: true,
        companyId: true,
        externalCompanyName: true,
        sourceUrl: true,
        applicationTarget: true,
        city: true,
        region: true,
      },
    }),
    db.trade.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.trade.findMany({
      where: { status: "PUBLISHED", isSeed: false, salaryBands: { some: { isSeed: false } } },
      select: { slug: true, updatedAt: true },
    }),
    db.guide.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.course.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.certification.count({ where: { status: "PUBLISHED", isSeed: false } }),
    db.apprenticeship.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.company.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.affiliateProduct.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
    db.article.findMany({
      where: { status: "PUBLISHED", isSeed: false },
      select: { slug: true, updatedAt: true },
    }),
  ] as const);

  const [
    jobsResult,
    tradesResult,
    salaryTradesResult,
    guidesResult,
    coursesResult,
    certificationCountResult,
    apprenticeshipsResult,
    companiesResult,
    productsResult,
    articlesResult,
  ] = results;

  const jobs = readQueryResult(jobsResult, [], "active jobs");
  const trades = readQueryResult(tradesResult, [], "trades");
  const salaryTrades = readQueryResult(salaryTradesResult, [], "salary trades");
  const guides = readQueryResult(guidesResult, [], "guides");
  const courses = readQueryResult(coursesResult, [], "courses");
  const certificationCount = readQueryResult(certificationCountResult, 0, "certifications");
  const apprenticeships = readQueryResult(apprenticeshipsResult, [], "apprenticeships");
  const companies = readQueryResult(companiesResult, [], "companies");
  const products = readQueryResult(productsResult, [], "affiliate products");
  const articles = readQueryResult(articlesResult, [], "articles");

  const countryLandingRoutes = [
    { country: "United States", path: "/jobs-in-usa" },
    { country: "United Kingdom", path: "/jobs-in-uk" },
    { country: "Canada", path: "/jobs-in-canada" },
    { country: "Germany", path: "/jobs-in-germany" },
    { country: "France", path: "/jobs-in-france" },
    { country: "Australia", path: "/jobs-in-australia" },
    { country: "New Zealand", path: "/jobs-in-new-zealand" },
    { country: "Netherlands", path: "/jobs-in-netherlands" },
    { country: "Ireland", path: "/jobs-in-ireland" },
    { country: "Spain", path: "/jobs-in-spain" },
    { country: "Italy", path: "/jobs-in-italy" },
  ]
    .filter(({ country }) => hasIndexableCountryJobSupply(
      jobs.filter((job) => job.country === country && isIndexableJob(job)).length,
    ))
    .map(({ path }) => ({ url: `${brand.url}${path}` }));

  const entries: MetadataRoute.Sitemap = [
    ...staticRoutes,
    ...(hasPublishedDirectoryContent(courses.length + certificationCount) ? [{ url: `${brand.url}/training` }] : []),
    ...(trades.length ? [{ url: `${brand.url}/trades` }] : []),
    ...(salaryTrades.length ? [{ url: `${brand.url}/salaries` }] : []),
    ...(companies.length ? [{ url: `${brand.url}/employers` }] : []),
    ...(products.length ? [{ url: `${brand.url}/tools` }] : []),
    ...countryLandingRoutes,
    ...(hasPublishedArticleHub(articles.length) ? [{ url: `${brand.url}/articles` }] : []),
    ...jobs.filter((row) => row.source !== "JOBIBA" && isIndexableJob(row)).map((row) => ({
      url: `${brand.url}/jobs/${row.slug}`,
      lastModified: row.updatedAt > JOB_INDEXABILITY_POLICY_UPDATED_AT
        ? row.updatedAt
        : JOB_INDEXABILITY_POLICY_UPDATED_AT,
    })),
    ...trades.map((row) => ({
      url: `${brand.url}/trades/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...salaryTrades.map((row) => ({
      url: `${brand.url}/salaries/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...guides.map((row) => ({
      url: `${brand.url}/guides/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...courses.map((row) => ({
      url: `${brand.url}/training/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...apprenticeships.map((row) => ({
      url: `${brand.url}/apprenticeships/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...companies.map((row) => ({
      url: `${brand.url}/employers/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...products.map((row) => ({
      url: `${brand.url}/tools/${row.slug}`,
      lastModified: row.updatedAt,
    })),
    ...articles.map((row) => ({
      url: `${brand.url}/articles/${row.slug}`,
      lastModified: row.updatedAt,
    })),
  ];

  // Avoid duplicate <loc> entries when a content record shares a route.
  return Array.from(new Map(entries.map((entry) => [entry.url, entry])).values());
}
