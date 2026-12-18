import { db } from "@/lib/db";
import { brand } from "@/config/brand";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { requirePartnerApiClient } from "@/lib/partner-api";

const COUNTRIES = new Set([
  "United States", "United Kingdom", "Canada", "Germany", "France",
  "Netherlands", "Ireland", "Spain", "Italy", "Australia", "New Zealand",
]);
const SOURCES = new Set(["JOOBLE", "YUBHUB", "USAJOBS", "PARTNER"]);

export async function partnerJobsResponse(
  request: Request,
  origin: "all" | "employer" | "external",
) {
  try {
    const client = await requirePartnerApiClient(request, "jobs:read");
    const params = new URL(request.url).searchParams;
    const requestedCountry = params.get("country");
    const requestedSource = params.get("source");

    if (requestedCountry && !COUNTRIES.has(requestedCountry)) {
      throw new AppError(400, "invalid_country", "Use a supported country name.");
    }
    if (requestedCountry && client.countryAllowlist.length && !client.countryAllowlist.includes(requestedCountry)) {
      throw new AppError(403, "partner_country_denied", "This API key is not enabled for the requested country.");
    }
    if (requestedSource && !SOURCES.has(requestedSource)) {
      throw new AppError(400, "invalid_source", "Use a supported job source.");
    }
    if (requestedSource && origin === "employer") {
      throw new AppError(400, "source_not_applicable", "Direct employer listings do not use external source filters.");
    }

    const page = Number(params.get("page") || "1");
    const limit = Number(params.get("limit") || "50");
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000) {
      throw new AppError(400, "invalid_page", "Page must be between 1 and 1000.");
    }
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new AppError(400, "invalid_limit", "Limit must be between 1 and 100.");
    }

    const now = new Date();
    const where = {
      status: "ACTIVE" as const,
      isSeed: false,
      syndicationConsent: { isNot: null },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      AND: [{ OR: [{ companyId: null }, { company: { status: "PUBLISHED" as const } }] }],
      ...(origin === "employer" ? { companyId: { not: null } } : {}),
      ...(origin === "external" ? { companyId: null } : {}),
      ...(requestedCountry
        ? { country: requestedCountry }
        : client.countryAllowlist.length
          ? { country: { in: client.countryAllowlist } }
          : {}),
      ...(requestedSource ? { source: requestedSource } : {}),
    };

    const [total, jobs] = await Promise.all([
      db.job.count({ where }),
      db.job.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          slug: true, title: true, description: true, source: true, sourceUrl: true,
          externalCompanyName: true, companyId: true, country: true, region: true,
          city: true, salaryMin: true, salaryMax: true, salaryCurrency: true,
          salaryType: true, employmentType: true, locationType: true,
          experience: true, skills: true, requirements: true, benefits: true,
          applicationMethod: true, applicationTarget: true, postedAt: true,
          expiresAt: true, updatedAt: true,
          company: { select: { name: true, website: true, logoUrl: true } },
        },
      }),
    ]);

    const data = jobs.map((job) => {
      const jobUrl = `${brand.url}/jobs/${job.slug}`;
      return {
        id: job.slug,
        title: job.title,
        description: job.description,
        employer: job.company?.name || job.externalCompanyName || "Employer",
        companyWebsite: job.company?.website || null,
        companyLogo: job.company?.logoUrl || null,
        location: { city: job.city, region: job.region, country: job.country },
        salary: {
          min: job.salaryMin == null ? null : job.salaryMin / 100,
          max: job.salaryMax == null ? null : job.salaryMax / 100,
          currency: job.salaryCurrency,
          period: job.salaryType,
        },
        employmentType: job.employmentType,
        workArrangement: job.locationType,
        experience: job.experience,
        skills: job.skills,
        requirements: job.requirements,
        benefits: job.benefits,
        source: job.companyId ? "ZibaHub" : job.source || "External provider",
        originalSourceUrl: job.companyId ? null : job.sourceUrl,
        jobUrl,
        application: {
          method: job.applicationMethod,
          url: job.applicationMethod === "ONSITE"
            ? jobUrl
            : job.applicationMethod === "EMAIL" && job.applicationTarget
              ? `mailto:${job.applicationTarget}`
              : job.applicationTarget,
        },
        postedAt: job.postedAt.toISOString(),
        expiresAt: job.expiresAt?.toISOString() || null,
        updatedAt: job.updatedAt.toISOString(),
      };
    });

    return Response.json({
      ok: true,
      source: "ZibaHub",
      partner: client.name,
      origin,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      jobs: data,
    }, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return fail(error);
  }
}
