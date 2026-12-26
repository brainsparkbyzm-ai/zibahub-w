import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { readBoundedJson } from "@/lib/bounded-response";
import { parseImportedSalary } from "@/lib/salary";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { hasMinimumImportedJobDescription, isLikelyNonTradeCommercialTitle, isLikelyServiceRequestTitle, normalizeEmployerName } from "@/lib/job-quality";

const TRADES = [
  { slug: "electrician", keyword: "electrician" },
  { slug: "hvac", keyword: "HVAC technician" },
  { slug: "plumber", keyword: "plumber" },
  { slug: "welder", keyword: "welder" },
  { slug: "construction", keyword: "construction worker" },
  { slug: "carpenter", keyword: "carpenter" },
  { slug: "mechanic", keyword: "mechanic" },
  { slug: "roofer", keyword: "roofer" },
  { slug: "heavy-equipment", keyword: "heavy equipment operator excavator bulldozer crane operator" },
  { slug: "industrial-maintenance", keyword: "industrial maintenance technician millwright maintenance mechanic" },
];

const MAX_SOURCE_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_JOBS_PER_PAGE = 50;
// Each country key is limited to 100 requests/day. Fourteen trade/industry
// searches × seven pages = 98 calls per key; at 50 results/page the validated
// candidate ceiling is raised to 500 per configured market without extra calls.
const MAX_CANDIDATES_PER_MARKET = 500;
const MAX_CANDIDATES_PER_RUN = 1_500;
const RUN_BUDGET_MS = 240_000;

const INDUSTRIES = [
  { slug: "hotels", keyword: "hotel hospitality housekeeping front desk guest services hotel manager", titleRule: /\b(hotel|hospitality|housekeeping|front desk|concierge|guest services|room attendant|resort|hotel manager)\b/i },
  { slug: "grocery", keyword: "grocery supermarket cashier stocker produce clerk deli store associate", titleRule: /\b(grocery|supermarket|cashier|stocker|stocking|produce clerk|deli|store associate|retail grocery|butcher)\b/i },
  { slug: "trainers", keyword: "personal trainer fitness trainer gym instructor fitness coach strength coach", titleRule: /\b(personal trainer|fitness trainer|gym instructor|fitness coach|strength coach|sports coach|training instructor|vocational trainer)\b/i },
  { slug: "warehousing", keyword: "warehouse worker forklift operator material handler order picker packer shipping receiving inventory clerk", titleRule: /\b(warehouse worker|warehouse associate|forklift operator|material handler|order picker|picker packer|warehouse packer|shipping and receiving|shipping receiving clerk|inventory clerk)\b/i },
];

const TRADE_TITLE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical apprentice|electrical technician|journeyman wireman|wireman)\b/i,
  hvac: /\b(hvac|heating and cooling|refrigeration technician|air conditioning technician)\b/i,
  plumber: /\b(plumber|plumbing apprentice|pipefitter|pipe fitter)\b/i,
  welder: /\b(welder|welding technician|fabricator|fabrication welder)\b/i,
  construction: /\b(construction worker|construction laborer|general laborer|building laborer|construction supervisor|site supervisor)\b/i,
  carpenter: /\b(carpenter|carpentry|finish carpenter|framing carpenter|cabinet maker)\b/i,
  mechanic: /\b(mechanic|automotive technician|diesel technician|auto technician|vehicle technician)\b/i,
  roofer: /\b(roofer|roofing technician|roofing installer)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|bulldozer operator|crane operator|loader operator)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance mechanic|maintenance technician|millwright|plant mechanic)\b/i,
};

function safeJobUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if ((url.protocol !== "https:" && url.protocol !== "http:") || !url.hostname || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function matchTradeSlug(title: string): string | null {
  const matches = Object.entries(TRADE_TITLE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}

type JoobleJob = {
  title?: string;
  location?: string;
  snippet?: string;
  salary?: string;
  source?: string;
  type?: string;
  link?: string;
  company?: string;
  updated?: string;
};

function cleanText(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSalary(value?: string, fallbackCurrency = "USD") {
  return parseImportedSalary(value, fallbackCurrency);
}

function parseEmployment(value?: string) {
  const type = (value || "").toLowerCase();
  if (type.includes("apprentice")) return "APPRENTICESHIP" as const;
  if (type.includes("part")) return "PART_TIME" as const;
  if (type.includes("contract")) return "CONTRACT" as const;
  if (type.includes("temporary") || type.includes("temp")) return "TEMPORARY" as const;
  if (type.includes("season")) return "SEASONAL" as const;
  return "FULL_TIME" as const;
}

function parseLocation(value?: string, country?: string) {
  const parts = (value || "").split(",").map((part) => part.trim()).filter(Boolean);
  const countryAliases: Record<string, string[]> = {
    "United States": ["united states", "usa", "us"],
    "United Kingdom": ["united kingdom", "uk", "great britain"],
    Canada: ["canada"],
    Australia: ["australia", "au"],
    "New Zealand": ["new zealand", "nz"],
    Germany: ["germany", "deutschland"],
    France: ["france"],
    Netherlands: ["netherlands", "the netherlands"],
    Ireland: ["ireland"],
    Spain: ["spain"],
    Italy: ["italy"],
  };
  const lastPart = parts[parts.length - 1]?.toLowerCase();
  if (lastPart && (countryAliases[country || ""] || []).includes(lastPart)) {
    parts.pop();
  }

  const rawRegion = parts.length > 1 ? parts[parts.length - 1] : null;
  const canadianRegions: Record<string, string> = {
    ON: "Ontario", BC: "British Columbia", AB: "Alberta", QC: "Quebec",
    MB: "Manitoba", SK: "Saskatchewan", NS: "Nova Scotia", NB: "New Brunswick",
    NL: "Newfoundland and Labrador", PE: "Prince Edward Island", NT: "Northwest Territories",
    NU: "Nunavut", YT: "Yukon",
  };
  const region = country === "Canada" && rawRegion
    ? canadianRegions[rawRegion.toUpperCase()] || rawRegion
    : rawRegion;

  return {
    city: parts.length > 1 ? parts.slice(0, -1).join(", ") : parts[0] || null,
    region,
  };
}

export async function importJoobleJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? false;
  const markets = [
    { country: "United States", host: "jooble.org", key: process.env.JOOBLE_API_KEY, currency: "USD" },
    { country: "United Kingdom", host: "uk.jooble.org", key: process.env.JOOBLE_UK_API_KEY, currency: "GBP" },
    { country: "Canada", host: "ca.jooble.org", key: process.env.JOOBLE_CA_API_KEY, currency: "CAD" },
    { country: "Australia", host: "au.jooble.org", key: process.env.JOOBLE_AU_API_KEY, currency: "AUD" },
    { country: "New Zealand", host: "nz.jooble.org", key: process.env.JOOBLE_NZ_API_KEY, currency: "NZD" },
    { country: "Germany", host: "de.jooble.org", key: process.env.JOOBLE_DE_API_KEY, currency: "EUR" },
    { country: "France", host: "fr.jooble.org", key: process.env.JOOBLE_FR_API_KEY, currency: "EUR" },
    { country: "Netherlands", host: "nl.jooble.org", key: process.env.JOOBLE_NL_API_KEY, currency: "EUR" },
    { country: "Ireland", host: "ie.jooble.org", key: process.env.JOOBLE_IE_API_KEY, currency: "EUR" },
    { country: "Spain", host: "es.jooble.org", key: process.env.JOOBLE_ES_API_KEY, currency: "EUR" },
    { country: "Italy", host: "it.jooble.org", key: process.env.JOOBLE_IT_API_KEY, currency: "EUR" },
  ].filter((market) => Boolean(market.key));

  if (!markets.length) throw new Error("No Jooble country API keys are configured.");

  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let deduplicated = 0;
  let searches = 0;
  const deadline = Date.now() + RUN_BUDGET_MS;
  let budgetReached = false;
  const errors: string[] = [];
  const seenExternalIds = new Set<string>();
  const candidates: { externalId: string; title: string; data: Omit<Prisma.JobUncheckedCreateInput, "slug"> }[] = [];

  let trades;
  try {
    trades = await db.trade.findMany({
      where: { slug: { in: TRADES.map((trade) => trade.slug) } },
      select: { id: true, slug: true },
    });
  } catch (error) {
    return {
      dryRun, imported, updated, skipped, deduplicated, searches,
      errors: [`Database trade lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`],
    };
  }

  const tradeMap = new Map(trades.map((trade) => [trade.slug, trade.id]));
  // Dry runs must never mutate existing records.
  if (!dryRun) {
    // Repair legacy Jooble rows that were assigned from the search keyword rather than the actual title.
    try {
      const legacyJobs = await db.job.findMany({
        where: { source: "JOOBLE", tradeId: { not: null } },
        select: { id: true, title: true, tradeId: true },
      });
      for (const job of legacyJobs) {
        const slug = matchTradeSlug(job.title);
        const correctTradeId = slug ? tradeMap.get(slug) ?? null : null;
        if (correctTradeId !== job.tradeId) {
          await db.job.update({ where: { id: job.id }, data: { tradeId: correctTradeId } });
        }
      }
    } catch (error) {
      errors.push(`Legacy trade correction: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  // Trade and industry searches remain separate. Industry jobs have no tradeId;
  // the /jobs?sector=... pages classify them by their verified job-title terms.
  const importSearches = [
    ...TRADES.map((item) => ({ ...item, kind: "trade" as const, tradeId: tradeMap.get(item.slug) })),
    ...INDUSTRIES.map((item) => ({ ...item, kind: "industry" as const, tradeId: null })),
  ];

  for (const market of markets) {
  if (budgetReached) break;
  let marketCandidateCount = 0;
  let marketCapReached = false;
  for (const tradeConfig of importSearches) {
    if (budgetReached || marketCapReached) break;
    const tradeId = tradeConfig.tradeId;

    if (tradeConfig.kind === "trade" && !tradeId) {
      errors.push(`Trade not found: ${tradeConfig.slug}`);
      continue;
    }

    try {
      // Each country has its own Jooble key and daily quota. Keep each key below
      // the documented 100 requests/day: 14 searches × at most 7 pages = 98 calls.
      // The per-market candidate cap also reserves capacity for later countries.
      for (let page = 1; page <= 7; page++) {
      if (Date.now() >= deadline || candidates.length >= MAX_CANDIDATES_PER_RUN) {
        budgetReached = true;
        break;
      }
      if (marketCandidateCount >= MAX_CANDIDATES_PER_MARKET) {
        marketCapReached = true;
        break;
      }
      const response = await fetch(`https://${market.host}/api/${market.key}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keywords: tradeConfig.keyword,
          location: market.country,
          page,
          ResultOnPage: 50,
          companysearch: false,
        }),
        signal: AbortSignal.timeout(Math.max(1, Math.min(20000, deadline - Date.now()))),
      });

      if (!response.ok) {
        errors.push(`Jooble ${market.country} / ${tradeConfig.slug}: HTTP ${response.status}`);
        break;
      }

      const payloadValue = await readBoundedJson(response, MAX_SOURCE_RESPONSE_BYTES, "Jooble API");
      if (!payloadValue || typeof payloadValue !== "object" || Array.isArray(payloadValue)) {
        throw new Error("Jooble returned an invalid page object.");
      }
      const payload = payloadValue as { jobs?: unknown; totalCount?: unknown };
      if (payload.jobs !== undefined && !Array.isArray(payload.jobs)) throw new Error("Jooble returned an invalid jobs list.");
      const pageJobs = Array.isArray(payload.jobs) ? payload.jobs : [];
      if (pageJobs.length > MAX_JOBS_PER_PAGE) throw new Error("Jooble returned more than the requested 50 jobs per page.");
      searches++;
      if (!pageJobs.length) break;

      for (const rawItem of pageJobs) {
        if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
          skipped++;
          continue;
        }
        const item = rawItem as JoobleJob;
        const title = cleanText(typeof item.title === "string" ? item.title.slice(0, 140) : "");
        const link = safeJobUrl(item.link);

        const employerName = normalizeEmployerName(typeof item.company === "string" ? cleanText(item.company.slice(0, 160)) : "");
        if (!title || !link || !employerName || isLikelyServiceRequestTitle(title) || isLikelyNonTradeCommercialTitle(title)) {
          skipped++;
          continue;
        }

        const description = cleanText(typeof item.snippet === "string" ? item.snippet.slice(0, 12000) : "");
        if (!hasMinimumImportedJobDescription(description)) {
          skipped++;
          continue;
        }

        const updatedAt = typeof item.updated === "string" ? new Date(item.updated.slice(0, 80)) : new Date();
        const postedAt = Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt;

        if (postedAt.getTime() > Date.now() + 86400000 ||
            Date.now() - postedAt.getTime() > 30 * 86400000) {
          skipped++;
          continue;
        }

        // Preserve legacy US IDs so the expanded importer updates existing US rows instead of duplicating them.
        const externalId = createHash("sha256").update(market.country === "United States" ? link : `${market.country}|${link}`).digest("hex");

        if (seenExternalIds.has(externalId)) {
          skipped++;
          continue;
        }
        seenExternalIds.add(externalId);

        // Strict category gate: actual job titles must match the exact trade
        // or industry being searched; never infer category from query alone.
        const matchedTradeSlug = matchTradeSlug(title);
        if (tradeConfig.kind === "trade" && matchedTradeSlug !== tradeConfig.slug) {
          skipped++;
          continue;
        }
        if (tradeConfig.kind === "industry" && !tradeConfig.titleRule.test(title)) {
          skipped++;
          continue;
        }
        const matchedTradeId = tradeConfig.kind === "trade" ? tradeMap.get(matchedTradeSlug || "") ?? null : null;
        const itemLocation = typeof item.location === "string" ? item.location.slice(0, 160) : "";
        const location = parseLocation(itemLocation, market.country);
        const salary = parseSalary(typeof item.salary === "string" ? item.salary.slice(0, 120) : undefined, market.currency);
        const employmentType = parseEmployment(typeof item.type === "string" ? item.type.slice(0, 80) : undefined);
        const locationType: "REMOTE" | "ON_SITE" = /remote/i.test(itemLocation) ? "REMOTE" : "ON_SITE";

        if (candidates.length >= MAX_CANDIDATES_PER_RUN) {
          budgetReached = true;
          break;
        }

        candidates.push({
          externalId,
          title,
          data: {
            title,
            description,
            companyId: null,
            externalCompanyName: employerName,
            source: "JOOBLE",
            externalId,
            sourceUrl: link,
            tradeId: matchedTradeId,
            country: market.country,
            region: location.region,
            city: location.city,
            salaryMin: salary.salaryMin,
            salaryMax: salary.salaryMax,
            salaryCurrency: salary.salaryCurrency,
            salaryType: salary.salaryType,
            employmentType,
            experience: null,
            skills: [],
            requirements: null,
            benefits: null,
            locationType,
            applicationMethod: "URL",
            applicationTarget: link,
            postedAt,
            expiresAt: new Date(postedAt.getTime() + 30 * 86400000),
            tier: "FREE",
            status: "ACTIVE",
            isApprenticeship: employmentType === "APPRENTICESHIP",
            isSeed: false,
          },
        });
        marketCandidateCount++;
        if (marketCandidateCount >= MAX_CANDIDATES_PER_MARKET) {
          marketCapReached = true;
          break;
        }
      }
      if (candidates.length >= MAX_CANDIDATES_PER_RUN) budgetReached = true;
      if (budgetReached || marketCapReached || (typeof payload.totalCount === "number" && Number.isFinite(payload.totalCount) && page * MAX_JOBS_PER_PAGE >= payload.totalCount)) break;
      }
    } catch (error) {
      errors.push(`Jooble ${market.country} / ${tradeConfig.slug}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }
  }

  if (budgetReached) errors.push("Jooble safety budget reached; remaining provider pages will be handled by the next scheduled run.");

  if (!candidates.length) {
    return { dryRun, imported, updated, skipped, deduplicated, searches, markets: markets.map(({ country }) => country), errors };
  }

  let existingJoobleIds: Set<string>;
  let preferredExternalIdByFingerprint: Map<string, { source: string; externalId: string }>;

  try {
    // Compare new provider results with recent stored listings, not just exact
    // Jooble URLs: the aggregator may return indistinguishable copies with
    // different job IDs when the same search appears in multiple keyword feeds.
    const existingJobs = await db.job.findMany({
      where: {
        source: { in: ["JOOBLE", "YUBHUB"] },
        isSeed: false,
        status: "ACTIVE",
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: {
        source: true,
        externalId: true,
        title: true,
        externalCompanyName: true,
        country: true,
        region: true,
        city: true,
        postedAt: true,
        description: true,
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });

    existingJoobleIds = new Set(existingJobs.filter((job) => job.source === "JOOBLE").map((job) => job.externalId).filter((id): id is string => Boolean(id)));
    preferredExternalIdByFingerprint = new Map();
    for (const job of existingJobs) {
      if (!job.externalId || !job.source) continue;
      const fingerprint = jobFingerprint(job);
      if (fingerprint && !preferredExternalIdByFingerprint.has(fingerprint)) {
        preferredExternalIdByFingerprint.set(fingerprint, { source: job.source, externalId: job.externalId });
      }
    }
  } catch (error) {
    errors.push(`Database existing-job lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    return {
      dryRun, imported: 0, updated: 0,
      skipped, deduplicated, searches, markets: markets.map(({ country }) => country), failed: candidates.length, errors,
    };
  }

  for (const candidate of candidates) {
    const existing = existingJoobleIds.has(candidate.externalId);
    const fingerprint = jobFingerprint(candidate.data);
    const preferred = fingerprint ? preferredExternalIdByFingerprint.get(fingerprint) : undefined;

    // Keep one deterministic record for an indistinguishable posting. This is
    // deliberately conservative: different descriptions, employers or locations
    // remain separate listings for manual/provider verification.
    if (fingerprint && preferred && !(preferred.source === "JOOBLE" && preferred.externalId === candidate.externalId)) {
      deduplicated++;
      skipped++;
      continue;
    }
    if (fingerprint && !preferred) {
      preferredExternalIdByFingerprint.set(fingerprint, { source: "JOOBLE", externalId: candidate.externalId });
    }

    if (dryRun) {
      if (existing) updated++;
      else imported++;
      continue;
    }

    try {
      await db.job.upsert({
        where: {
          source_externalId: {
            source: "JOOBLE",
            externalId: candidate.externalId,
          },
        },
        create: {
          ...candidate.data,
          slug: uniqueSlug(candidate.title),
        },
        update: candidate.data,
      });

      if (existing) updated++;
      else imported++;
    } catch (error) {
      errors.push(`Job ${candidate.externalId.slice(0, 12)}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return { dryRun, imported, updated, skipped, deduplicated, searches, markets: markets.map(({ country }) => country), errors };
}
