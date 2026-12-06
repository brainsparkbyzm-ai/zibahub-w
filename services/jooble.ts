import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";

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

const INDUSTRIES = [
  { slug: "hotels", keyword: "hotel hospitality housekeeping front desk guest services hotel manager", titleRule: /\b(hotel|hospitality|housekeeping|front desk|concierge|guest services|room attendant|resort|hotel manager)\b/i },
  { slug: "grocery", keyword: "grocery supermarket cashier stocker produce clerk deli store associate", titleRule: /\b(grocery|supermarket|cashier|stocker|stocking|produce clerk|deli|store associate|retail grocery|butcher)\b/i },
  { slug: "trainers", keyword: "personal trainer fitness trainer gym instructor fitness coach strength coach", titleRule: /\b(personal trainer|fitness trainer|gym instructor|fitness coach|strength coach|sports coach|training instructor|vocational trainer)\b/i },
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
  if (!value) {
    return { salaryMin: null, salaryMax: null, salaryCurrency: fallbackCurrency, salaryType: "UNSPECIFIED" as const };
  }

  const currency = value.includes("CA$") || value.includes("C$") ? "CAD" : value.includes("£") ? "GBP" : value.includes("€") ? "EUR" : fallbackCurrency;
  const numbers = [...value.matchAll(/[\d,]+(?:\.\d+)?/g)]
    .map((match) => Number(match[0].replace(/,/g, "")))
    .filter((number) => Number.isFinite(number) && number > 0);

  if (!numbers.length) {
    return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType: "UNSPECIFIED" as const };
  }

  const type = /hour|hr\b|per hour/i.test(value)
    ? "HOURLY" as const
    : /day|daily/i.test(value)
      ? "DAILY" as const
      : /year|annual|annum/i.test(value)
        ? "ANNUAL" as const
        : "UNSPECIFIED" as const;

  return {
    salaryMin: Math.round(Math.min(...numbers) * 100),
    salaryMax: Math.round(Math.max(...numbers) * 100),
    salaryCurrency: currency,
    salaryType: type,
  };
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
  let searches = 0;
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
      dryRun, imported, updated, skipped, searches,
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
  for (const tradeConfig of importSearches) {
    const tradeId = tradeConfig.tradeId;

    if (tradeConfig.kind === "trade" && !tradeId) {
      errors.push(`Trade not found: ${tradeConfig.slug}`);
      continue;
    }

    try {
      // Each country has its own Jooble key and daily quota. Keep each key below
      // the documented 100 requests/day: 13 searches × at most 7 pages = 91 calls.
      for (let page = 1; page <= 7; page++) {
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
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) {
        errors.push(`Jooble ${market.country} / ${tradeConfig.slug}: HTTP ${response.status}`);
        break;
      }

      const payload = await response.json() as { jobs?: JoobleJob[]; totalCount?: number };
      searches++;
      if (!payload.jobs?.length) break;

      for (const item of payload.jobs || []) {
        const title = cleanText(item.title || "");
        const link = (item.link || "").trim();

        if (!title || !link || !/^https?:\/\//i.test(link)) {
          skipped++;
          continue;
        }

        const description = cleanText(item.snippet || "");
        if (!description) {
          skipped++;
          continue;
        }

        const updatedAt = item.updated ? new Date(item.updated) : new Date();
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
        const location = parseLocation(item.location, market.country);
        const salary = parseSalary(item.salary, market.currency);
        const employmentType = parseEmployment(item.type);
        const locationType: "REMOTE" | "ON_SITE" =
          /remote/i.test(item.location || "") ? "REMOTE" : "ON_SITE";

        candidates.push({
          externalId,
          title,
          data: {
            title,
            description,
            companyId: null,
            externalCompanyName: cleanText(item.company || "") || "Employer not listed",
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
      }
      if (typeof payload.totalCount === "number" && page * 50 >= payload.totalCount) break;
      }
    } catch (error) {
      errors.push(`Jooble ${market.country} / ${tradeConfig.slug}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }
  }

  if (!candidates.length) {
    return { dryRun, imported, updated, skipped, searches, markets: markets.map(({ country }) => country), errors };
  }

  let existingIds: Set<string>;

  try {
    const existingJobs = await db.job.findMany({
      where: {
        source: "JOOBLE",
        externalId: { in: candidates.map((item) => item.externalId) },
      },
      select: { externalId: true },
    });

    existingIds = new Set(existingJobs.map((job) => job.externalId).filter((id): id is string => Boolean(id)));
  } catch (error) {
    errors.push(`Database existing-job lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    return {
      dryRun, imported: 0, updated: 0,
      skipped, searches, markets: markets.map(({ country }) => country), failed: candidates.length, errors,
    };
  }

  for (const candidate of candidates) {
    const existing = existingIds.has(candidate.externalId);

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

  return { dryRun, imported, updated, skipped, searches, markets: markets.map(({ country }) => country), errors };
}
