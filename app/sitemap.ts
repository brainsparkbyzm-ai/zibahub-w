import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { db } from "@/lib/db";
import { isIndexableJob } from "@/lib/job-indexability";

export const dynamic = "force-dynamic";

// The indexing policy changed on 15 Dec 2026; sitemap lastmod reflects the page-level robots update.
const JOB_INDEXABILITY_POLICY_UPDATED_AT = new Date("2026-12-15T00:00:00.000Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Staging is deliberately excluded from search discovery.
  if (process.env.SITE_NOINDEX === "true") return [];

  const now = new Date();

  const staticRoutes = [
    "",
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
    "/jobs-in-australia",
    "/jobs-in-new-zealand",
    "/jobs-in-north-bay-ontario",
    "/industries",
    "/trades",
    "/apprenticeships",
    "/salaries",
    "/training",
    "/tools",
    "/employers",
    "/for-employers",
    "/about",
    "/help",
    "/pricing",
    "/guides",
    "/articles",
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

  try {
    const [
      jobs,
      trades,
      salaryTrades,
      guides,
      courses,
      apprenticeships,
      companies,
      products,
      articles,
    ] = await Promise.all([
      db.job.findMany({
        where: {
          status: "ACTIVE",
          isSeed: false,
          AND: [
            { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
            { OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] },
          ],
        },
        select: {
          slug: true,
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
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
      db.trade.findMany({
        where: { status: "PUBLISHED", salaryBands: { some: { isSeed: false } } },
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
    ]);

    return [
      ...staticRoutes,
      ...jobs.filter(isIndexableJob).map((row) => ({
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
  } catch {
    return staticRoutes;
  }
}
