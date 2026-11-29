import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";

const FEEDS = [
  { type: "country", slug: "united-states", country: "United States" },
  { type: "country", slug: "united-kingdom", country: "United Kingdom" },
  { type: "country", slug: "canada", country: "Canada" },
  { type: "country", slug: "germany", country: "Germany" },
  { type: "country", slug: "france", country: "France" },
  { type: "country", slug: "australia", country: "Australia" },
  { type: "country", slug: "new-zealand", country: "New Zealand" },
  { type: "category", slug: "skilled-trades" },
  { type: "category", slug: "facilities-maintenance" },
  { type: "category", slug: "hospitality" },
  { type: "category", slug: "retail" },
  { type: "category", slug: "manufacturing" },
  { type: "category", slug: "construction" },
  { type: "category", slug: "engineering" },
  { type: "category", slug: "sports-coaching" },
  { type: "industry", slug: "automotive" },
  { type: "industry", slug: "hospitality" },
  { type: "industry", slug: "retail" },
] as const;

const TRADE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical technician|electrical fitter|journeyman electrician|wireman|electrician apprentice|electrical maintenance)\b/i,
  hvac: /\b(hvac|heating and cooling|refrigeration technician|air conditioning technician|hvac installer|hvac mechanic)\b/i,
  plumber: /\b(plumber|plumbing|pipefitter|pipe fitter|plumbing technician)\b/i,
  welder: /\b(welder|welding technician|fabricator|fabrication welder|welding apprentice)\b/i,
  construction: /\b(construction worker|construction laborer|general laborer|building laborer|construction supervisor|site supervisor|concrete finisher|mason|bricklayer)\b/i,
  carpenter: /\b(carpenter|carpentry|finish carpenter|framing carpenter|cabinet maker|joiner)\b/i,
  mechanic: /\b(mechanic|automotive technician|diesel technician|auto technician|vehicle technician|fleet mechanic)\b/i,
  roofer: /\b(roofer|roofing technician|roofing installer)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|bulldozer operator|crane operator|loader operator)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance mechanic|maintenance technician|millwright|plant mechanic|maintenance engineer)\b/i,
};

const INDUSTRY_RULES: Record<string, RegExp> = {
  hotels: /\b(hotel|hospitality|front desk|housekeeping|guest services|hotel maintenance|room attendant)\b/i,
  grocery: /\b(grocery|supermarket|cashier|stocker|produce clerk|deli clerk|bakery assistant|store associate)\b/i,
  trainers: /\b(personal trainer|fitness trainer|gym instructor|fitness coach|strength coach)\b/i,
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", USA: "United States", GB: "United Kingdom", UK: "United Kingdom",
  CA: "Canada", DE: "Germany", FR: "France", NL: "Netherlands", ES: "Spain", IT: "Italy",
  PL: "Poland", SE: "Sweden", IE: "Ireland", BE: "Belgium", AT: "Austria", CH: "Switzerland",
  DK: "Denmark", NO: "Norway", FI: "Finland", PT: "Portugal", AU: "Australia", NZ: "New Zealand",
};

type JobPosting = Record<string, any>;

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(", ");
  if (value && typeof value === "object") return text((value as any).name || (value as any).value);
  if (typeof value === "string") return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (typeof value === "number") return String(value);
  return "";
}

function list(value: unknown): any[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

function countryName(value: unknown, fallback?: string): string | null {
  const raw = text(value);
  if (!raw) return fallback || null;
  return COUNTRY_NAMES[raw.toUpperCase()] || raw;
}

function locationData(job: JobPosting, fallback?: string) {
  const place = list(job.jobLocation || job.location)[0] || {};
  const address = place.address || place;
  const country = countryName(address.addressCountry || address.country, fallback);
  return {
    country,
    city: text(address.addressLocality || address.city || address.name) || null,
    region: text(address.addressRegion || address.region) || null,
  };
}

function salaryData(job: JobPosting) {
  const salary = job.baseSalary || job.salary || {};
  const value = salary.value || salary;
  const min = Number(value.minValue ?? value.value ?? value.min ?? NaN);
  const max = Number(value.maxValue ?? value.max ?? min);
  const currency = text(salary.currency || value.currency || job.salaryCurrency) || "USD";
  const unit = text(value.unitText || salary.unitText || job.salaryPeriod).toLowerCase();
  const salaryType = /hour/.test(unit) ? "HOURLY" as const
    : /day/.test(unit) ? "DAILY" as const
    : /year|annual/.test(unit) ? "ANNUAL" as const
    : "UNSPECIFIED" as const;
  return {
    salaryMin: Number.isFinite(min) && min > 0 ? Math.round(min * 100) : null,
    salaryMax: Number.isFinite(max) && max > 0 ? Math.round(max * 100) : null,
    salaryCurrency: currency.toUpperCase(),
    salaryType,
  };
}

function employmentType(value: unknown) {
  const raw = text(value).toLowerCase();
  if (raw.includes("apprentice")) return "APPRENTICESHIP" as const;
  if (raw.includes("part")) return "PART_TIME" as const;
  if (raw.includes("contract")) return "CONTRACT" as const;
  if (raw.includes("temporary") || raw.includes("temp")) return "TEMPORARY" as const;
  if (raw.includes("season")) return "SEASONAL" as const;
  return "FULL_TIME" as const;
}

function unwrap(payload: any): JobPosting[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.["@graph"])) return payload["@graph"];
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.jobs)) return payload.jobs;
  if (Array.isArray(payload?.itemListElement)) {
    return payload.itemListElement.map((item: any) => item.item || item);
  }
  return [];
}

function matchCategory(title: string, description: string, category: string) {
  const tradeMatches = Object.entries(TRADE_RULES).filter(([, rule]) => rule.test(title));
  if (tradeMatches.length === 1) return { tradeSlug: tradeMatches[0][0], industry: null };
  if (tradeMatches.length > 1) return null;
  const haystack = title;
  const industryMatches = Object.entries(INDUSTRY_RULES).filter(([, rule]) => rule.test(haystack));
  if (industryMatches.length === 1) return { tradeSlug: null, industry: industryMatches[0][0] };
  if (category === "skilled-trades" || category === "facilities-maintenance" || category === "manufacturing") return null;
  return null;
}

export async function importYubHubJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? true;
  const trades = await db.trade.findMany({
    where: { slug: { in: Object.keys(TRADE_RULES) } },
    select: { id: true, slug: true },
  });
  const tradeMap = new Map(trades.map((trade) => [trade.slug, trade.id]));
  const seen = new Set<string>();
  let fetched = 0, imported = 0, updated = 0, skipped = 0, searches = 0;
  const errors: string[] = [];

  for (const feed of FEEDS) {
    try {
      const url = `https://feeds.yubhub.co/facet/${feed.type}/${feed.slug}.json`;
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "ZibaHub Job Aggregator (https://zibahub.vercel.app)" },
        signal: AbortSignal.timeout(25000),
        cache: "no-store",
      });
      if (!response.ok) {
        errors.push(`YubHub ${feed.slug}: HTTP ${response.status}`);
        continue;
      }
      const payload = await response.json();
      searches++;
      const jobs = unwrap(payload);
      fetched += jobs.length;

      const candidates: Array<{ externalId: string; title: string; data: any }> = [];
      for (const job of jobs) {
        const title = text(job.title || job.name);
        const description = text(job.description);
        const applyUrl = text(job.url || job.sameAs || job.applicationUrl || job.applyUrl);
        const identifier = job.identifier?.value || job.identifier || job["@id"] || applyUrl;
        const postedAt = job.datePosted ? new Date(job.datePosted) : job.postedAt ? new Date(job.postedAt) : null;
        const sourceExpiry = job.validThrough ? new Date(job.validThrough) : null;
        const category = text(job.occupationalCategory || job.category || feed.slug).toLowerCase().replace(/\s+/g, "-");
        const match = matchCategory(title, description, category);
        const place = locationData(job, "country" in feed ? feed.country : undefined);
        if (!title || !description || description.length < 80 || !place.country || !/^https?:\/\//i.test(applyUrl) ||
            !postedAt || Number.isNaN(postedAt.getTime()) || postedAt.getTime() > Date.now() + 86400000 ||
            Date.now() - postedAt.getTime() > 60 * 86400000 ||
            (sourceExpiry && (Number.isNaN(sourceExpiry.getTime()) || sourceExpiry.getTime() <= Date.now())) || !match) {
          skipped++;
          continue;
        }
        const externalId = String(identifier || createHash("sha256").update(applyUrl).digest("hex"));
        if (seen.has(externalId)) { skipped++; continue; }
        seen.add(externalId);
        const salary = salaryData(job);
        const company = job.hiringOrganization || job.company || {};
        const employerName = text(company.name || company);
        const workType = text(job.jobLocationType || job.workArrangement || job.arrangement).toLowerCase();
        const type = employmentType(job.employmentType || job.jobType);
        const skills = list(job.skills || job.qualifications || job.experienceRequirements).map(text).filter(Boolean).slice(0, 20);
        candidates.push({
          externalId,
          title,
          data: {
            title,
            description,
            companyId: null,
            externalCompanyName: employerName || "Employer not listed",
            source: "YUBHUB",
            externalId,
            sourceUrl: applyUrl,
            tradeId: match.tradeSlug ? tradeMap.get(match.tradeSlug) || null : null,
            country: place.country,
            city: place.city,
            region: place.region,
            ...salary,
            employmentType: type,
            experience: text(job.experienceLevel || job.experience) || null,
            skills,
            requirements: null,
            benefits: null,
            locationType: /remote/.test(workType) ? "REMOTE" as const : /hybrid/.test(workType) ? "HYBRID" as const : "ON_SITE" as const,
            applicationMethod: "URL",
            applicationTarget: applyUrl,
            postedAt,
            expiresAt: new Date(postedAt.getTime() + 60 * 86400000),
            tier: "FREE" as const,
            status: "ACTIVE" as const,
            isApprenticeship: type === "APPRENTICESHIP",
            isSeed: false,
          },
        });
      }

      const existingRows = candidates.length ? await db.job.findMany({
        where: { source: "YUBHUB", externalId: { in: candidates.map((item) => item.externalId) } },
        select: { externalId: true },
      }) : [];
      const existing = new Set(existingRows.map((row) => row.externalId).filter((id): id is string => Boolean(id)));

      for (const candidate of candidates) {
        if (dryRun) {
          if (existing.has(candidate.externalId)) updated++;
          else imported++;
          continue;
        }
        try {
          await db.job.upsert({
            where: { source_externalId: { source: "YUBHUB", externalId: candidate.externalId } },
            create: { ...candidate.data, slug: uniqueSlug(candidate.title) },
            update: candidate.data,
          });
          if (existing.has(candidate.externalId)) updated++;
          else imported++;
        } catch (error) {
          errors.push(`YubHub job ${candidate.externalId.slice(0, 16)}: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }
    } catch (error) {
      errors.push(`YubHub ${feed.slug}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return { dryRun, fetched, imported, updated, skipped, searches, errors };
}
