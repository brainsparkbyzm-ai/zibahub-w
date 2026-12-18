import { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readTextBody } from "@/lib/http";
import { requirePartnerApiClient } from "@/lib/partner-api";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { sourceUrlIdentity } from "@/lib/source-url-identity";
import { uniqueSlug } from "@/lib/format";
import { isFreshPartnerJobDate, partnerJobExternalId } from "@/lib/partner-job-feed";

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Germany", "France",
  "Netherlands", "Ireland", "Spain", "Italy", "Australia", "New Zealand",
] as const;
const TRADE_SLUGS = [
  "electrician", "hvac", "plumber", "welder", "construction", "carpenter",
  "mechanic", "roofer", "heavy-equipment", "industrial-maintenance",
] as const;

const partnerJobSchema = z.object({
  externalId: z.string().trim().min(1).max(180),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(160).max(20000),
  companyName: z.string().trim().min(2).max(180),
  sourceUrl: z.string().trim().url().max(2048),
  applicationUrl: z.string().trim().url().max(2048),
  tradeSlug: z.enum(TRADE_SLUGS),
  country: z.enum(COUNTRIES),
  region: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  salaryMin: z.number().finite().nonnegative().max(21_474_836.47).optional(),
  salaryMax: z.number().finite().nonnegative().max(21_474_836.47).optional(),
  salaryCurrency: z.enum(["USD", "GBP", "CAD", "EUR", "AUD", "NZD"]),
  salaryType: z.enum(["HOURLY", "ANNUAL", "DAILY", "UNSPECIFIED"]).default("UNSPECIFIED"),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "APPRENTICESHIP", "TEMPORARY", "SEASONAL"]),
  locationType: z.enum(["ON_SITE", "HYBRID", "REMOTE"]).default("ON_SITE"),
  postedAt: z.string().max(40).refine((value) => Number.isFinite(Date.parse(value)), "Use a valid posting date."),
  expiresAt: z.string().max(40).optional().refine((value) => !value || Number.isFinite(Date.parse(value)), "Use a valid expiry date."),
  experience: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  requirements: z.string().trim().max(5000).optional(),
  benefits: z.string().trim().max(5000).optional(),
}).superRefine((job, context) => {
  const currencyByCountry: Record<(typeof COUNTRIES)[number], string> = {
    "United States": "USD",
    "United Kingdom": "GBP",
    Canada: "CAD",
    Germany: "EUR",
    France: "EUR",
    Netherlands: "EUR",
    Ireland: "EUR",
    Spain: "EUR",
    Italy: "EUR",
    Australia: "AUD",
    "New Zealand": "NZD",
  };
  if (job.salaryCurrency !== currencyByCountry[job.country]) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["salaryCurrency"],
      message: "Salary currency must match the selected country.",
    });
  }
  if (!job.city?.trim() && !job.region?.trim()) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["city"],
      message: "Add a city or region so candidates can identify the vacancy location.",
    });
  }
  if (job.salaryMin != null && job.salaryMax != null && job.salaryMax < job.salaryMin) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["salaryMax"], message: "Maximum salary cannot be lower than minimum salary." });
  }
  for (const [field, value] of [["sourceUrl", job.sourceUrl], ["applicationUrl", job.applicationUrl]] as const) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("invalid_url");
    } catch {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: "Source and application URLs must use HTTPS." });
    }
  }
});

const importBatchSchema = z.object({
  jobs: z.array(partnerJobSchema).min(1).max(50),
});

function toCents(value: number | undefined) {
  return value == null ? null : Math.round(value * 100);
}

export async function POST(request: Request) {
  try {
    const client = await requirePartnerApiClient(request, "jobs:write");
    if (!(request.headers.get("content-type") || "").toLowerCase().includes("application/json")) {
      throw new AppError(415, "unsupported_content_type", "Partner imports must use application/json.");
    }
    let requestBody: unknown;
    try {
      requestBody = JSON.parse(await readTextBody(request));
    } catch {
      throw new AppError(400, "invalid_body", "The submitted partner JSON is invalid.");
    }
    if (!requestBody || typeof requestBody !== "object" || Array.isArray(requestBody)) {
      throw new AppError(400, "invalid_body", "A JSON object is required.");
    }
    const parsed = importBatchSchema.safeParse(requestBody);
    if (!parsed.success) {
      throw new AppError(400, "invalid_partner_job_batch", parsed.error.issues[0]?.message || "Check the submitted job batch.");
    }
    const incoming = parsed.data.jobs;
    if (client.countryAllowlist.length) {
      const denied = incoming.find((job) => !client.countryAllowlist.includes(job.country));
      if (denied) throw new AppError(403, "partner_country_denied", `This key cannot submit jobs for ${denied.country}.`);
    }

    const now = new Date();
    for (const job of incoming) {
      const postedAt = new Date(job.postedAt);
      const expiresAt = job.expiresAt ? new Date(job.expiresAt) : null;
      if (!isFreshPartnerJobDate(postedAt, now)) {
        throw new AppError(400, "partner_job_stale", "Only vacancies posted within the last 90 days can be submitted.");
      }
      if (expiresAt && (expiresAt <= now || expiresAt <= postedAt)) {
        throw new AppError(400, "partner_job_expired", "Expired vacancies cannot be submitted; expiry must follow the posting date.");
      }
    }

    const trades = await db.trade.findMany({
      where: { slug: { in: [...new Set(incoming.map((job) => job.tradeSlug))] }, status: "PUBLISHED" },
      select: { id: true, slug: true },
    });
    const tradeMap = new Map(trades.map((trade) => [trade.slug, trade.id]));
    const missingTrade = incoming.find((job) => !tradeMap.has(job.tradeSlug));
    if (missingTrade) throw new AppError(400, "partner_trade_unknown", `Trade taxonomy is not published in ZibaHub: ${missingTrade.tradeSlug}.`);

    const existingJobs = await db.job.findMany({
      where: {
        isSeed: false,
        OR: [
          {
            source: { in: ["JOOBLE", "YUBHUB", "USAJOBS"] },
            status: "ACTIVE",
            AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
          },
          { source: "PARTNER" },
        ],
      },
      select: {
        source: true, externalId: true, title: true, externalCompanyName: true,
        country: true, region: true, city: true, description: true, sourceUrl: true,
        status: true,
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });

    const source = "PARTNER";
    const existingPartnerIds = new Set(
      existingJobs.filter((job) => job.source === source)
        .map((job) => job.externalId).filter((id): id is string => Boolean(id)),
    );
    const urlIdentities = new Map<string, { source: string; externalId: string }>();
    const fingerprints = new Map<string, { source: string; externalId: string }>();
    for (const existing of existingJobs) {
      if (!existing.source || !existing.externalId) continue;
      const urlKey = sourceUrlIdentity(existing.sourceUrl);
      if (urlKey && !urlIdentities.has(urlKey)) {
        urlIdentities.set(urlKey, { source: existing.source, externalId: existing.externalId });
      }
      const fingerprint = jobFingerprint(existing);
      if (fingerprint && !fingerprints.has(fingerprint)) {
        fingerprints.set(fingerprint, { source: existing.source, externalId: existing.externalId });
      }
    }

    let imported = 0;
    let updated = 0;
    let duplicates = 0;
    const results: Array<{ externalId: string; status: string; jobSlug?: string }> = [];

    for (const input of incoming) {
      const sourceUrl = sourceUrlIdentity(input.sourceUrl);
      if (!sourceUrl) throw new AppError(400, "partner_source_url_invalid", "Every source URL must be a valid HTTPS URL.");
      const externalId = partnerJobExternalId(client.id, input.externalId);
      const existingId = existingPartnerIds.has(externalId);
      const currentUrl = urlIdentities.get(sourceUrl);
      if (currentUrl && !(currentUrl.source === source && currentUrl.externalId === externalId)) {
        duplicates++;
        results.push({ externalId: input.externalId, status: "DUPLICATE" });
        continue;
      }

      const description = `${input.description}\n\nSource partner: ${client.name}. Original listing: ${sourceUrl}.`;
      const fingerprint = jobFingerprint({
        title: input.title,
        externalCompanyName: input.companyName,
        country: input.country,
        region: input.region || null,
        city: input.city || null,
        description,
      });
      const preferred = fingerprint ? fingerprints.get(fingerprint) : undefined;
      if (fingerprint && preferred && !(preferred.source === source && preferred.externalId === externalId)) {
        duplicates++;
        results.push({ externalId: input.externalId, status: "DUPLICATE" });
        continue;
      }

      const postedAt = new Date(input.postedAt);
      const expiresAt = input.expiresAt ? new Date(input.expiresAt) : new Date(now.getTime() + 30 * 86_400_000);
      const data = {
        title: input.title,
        description,
        companyId: null,
        externalCompanyName: input.companyName,
        source,
        externalId,
        sourceUrl,
        tradeId: tradeMap.get(input.tradeSlug) || null,
        country: input.country,
        region: input.region || null,
        city: input.city || null,
        salaryMin: toCents(input.salaryMin),
        salaryMax: toCents(input.salaryMax),
        salaryCurrency: input.salaryCurrency,
        salaryType: input.salaryType,
        employmentType: input.employmentType,
        experience: input.experience || null,
        skills: input.skills,
        requirements: input.requirements || null,
        benefits: input.benefits || null,
        locationType: input.locationType,
        applicationMethod: "URL",
        applicationTarget: input.applicationUrl,
        postedAt,
        expiresAt,
        tier: "FREE" as const,
        isApprenticeship: input.employmentType === "APPRENTICESHIP",
        isSeed: false,
      };

      const saved = await db.job.upsert({
        where: { source_externalId: { source, externalId } },
        create: { ...data, status: "PENDING", slug: uniqueSlug(input.title) },
        // Keep the current moderation status. A partner refresh must not publish or reopen a job.
        update: data,
        select: { id: true, slug: true, status: true },
      });
      // External partner listings must never inherit an employer syndication consent.
      await db.jobSyndicationConsent.deleteMany({ where: { jobId: saved.id } });
      if (existingId) updated++; else imported++;
      if (fingerprint && !preferred) fingerprints.set(fingerprint, { source, externalId });
      urlIdentities.set(sourceUrl, { source, externalId });
      results.push({ externalId: input.externalId, status: saved.status, jobSlug: saved.slug });
    }

    return Response.json({
      ok: true,
      partner: client.name,
      message: "Submitted jobs are pending ZibaHub moderation; they are not syndicated to other partners.",
      counts: { received: incoming.length, imported, updated, duplicates },
      jobs: results,
    }, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
