import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";

const SOURCES = [
  { fallbackCountry: "Germany", url: "https://www.arbeitnow.com/api/job-board-api" },
  { fallbackCountry: "United Kingdom", url: "https://www.arbeitnow.co.uk/api/job-board-api" },
] as const;

const COUNTRY_BY_HOST: Record<string, string> = {
  "arbeitnow.co.uk": "United Kingdom",
  "arbeitnow.nl": "Netherlands",
  "arbeitnow.de": "Germany",
  "arbeitnow.fr": "France",
  "arbeitnow.es": "Spain",
  "arbeitnow.it": "Italy",
  "arbeitnow.pl": "Poland",
  "arbeitnow.se": "Sweden",
  "arbeitnow.ie": "Ireland",
  "arbeitnow.be": "Belgium",
  "arbeitnow.at": "Austria",
  "arbeitnow.ch": "Switzerland",
  "arbeitnow.dk": "Denmark",
  "arbeitnow.no": "Norway",
  "arbeitnow.fi": "Finland",
  "arbeitnow.pt": "Portugal",
};

const CURRENCY_BY_COUNTRY: Record<string, string> = {
  Germany: "EUR",
  "United Kingdom": "GBP",
  Netherlands: "EUR",
  France: "EUR",
  Spain: "EUR",
  Italy: "EUR",
  Poland: "PLN",
  Sweden: "SEK",
  Ireland: "EUR",
  Belgium: "EUR",
  Austria: "EUR",
  Switzerland: "CHF",
  Denmark: "DKK",
  Norway: "NOK",
  Finland: "EUR",
  Portugal: "EUR",
};

const TRADE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical technician|electrical fitter|elektriker|elektroinstallateur|elektrotechniker)\b/i,
  hvac: /\b(hvac|heating|ventilation|air conditioning|refrigeration|klimatechniker|kältetechniker|anlagenmechaniker shk)\b/i,
  plumber: /\b(plumber|plumbing|pipefitter|sanitärinstallateur|sanitärtechniker|rohrleitungsbauer)\b/i,
  welder: /\b(welder|welding|schweißer|schweisser|schweißfachkraft|schweissfachkraft)\b/i,
  construction: /\b(construction worker|construction operative|site supervisor|bauleiter|bauarbeiter|hochbau|tiefbau|maurer)\b/i,
  carpenter: /\b(carpenter|carpentry|joiner|zimmerer|tischler|schreiner)\b/i,
  mechanic: /\b(mechanic|automotive technician|vehicle technician|kfz-mechatroniker|kfz-mechaniker|kfz-techniker|industriemechaniker)\b/i,
  roofer: /\b(roofer|roofing|dachdecker|dachklempner)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|crane operator|baggerfahrer|kranführer|kranfuehrer|maschinenführer|maschinenfuehrer)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance mechanic|maintenance technician|millwright|instandhalter|instandhaltungstechniker|mechatroniker)\b/i,
};

type FeedJob = {
  slug?: string;
  title?: string;
  company_name?: string;
  description?: string;
  location?: string;
  url?: string;
  tags?: string[];
  job_types?: string[];
  remote?: boolean;
  created_at?: number;
};

function cleanText(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchTrade(title: string): string | null {
  const matches = Object.entries(TRADE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}

function employmentType(types: string[] = []) {
  const value = types.join(" ").toLowerCase();
  if (value.includes("apprentice") || value.includes("ausbildung")) return "APPRENTICESHIP" as const;
  if (value.includes("part")) return "PART_TIME" as const;
  if (value.includes("contract") || value.includes("befristet")) return "CONTRACT" as const;
  if (value.includes("temporary") || value.includes("temp")) return "TEMPORARY" as const;
  return "FULL_TIME" as const;
}

export async function importArbeitnowJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? true;
  const tradeRows = await db.trade.findMany({
    where: { slug: { in: Object.keys(TRADE_RULES) } },
    select: { id: true, slug: true },
  });
  const tradeMap = new Map(tradeRows.map((row) => [row.slug, row.id]));
  const seen = new Set<string>();
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let fetched = 0;
  let searches = 0;
  const errors: string[] = [];

  for (const source of SOURCES) {
    for (let page = 1; page <= 3; page++) {
      try {
        const response = await fetch(`${source.url}?page=${page}`, {
          headers: { Accept: "application/json", "User-Agent": "ZibaHub Job Aggregator (https://zibahub.vercel.app)" },
          signal: AbortSignal.timeout(25000),
          cache: "no-store",
        });
        if (!response.ok) {
          errors.push(`${source.fallbackCountry}: HTTP ${response.status}`);
          break;
        }
        const payload = await response.json() as { data?: FeedJob[]; links?: { next?: string | null } };
        searches++;
        const jobs = payload.data || [];
        fetched += jobs.length;
        if (!jobs.length) break;

        const candidates = [];
        for (const item of jobs) {
          const title = cleanText(item.title || "");
          const tradeSlug = matchTrade(title);
          const link = (item.url || "").trim();
          const description = cleanText(item.description || "");
          const createdAt = item.created_at ? new Date(item.created_at * 1000) : null;
          if (!link || !/^https:\/\//i.test(link)) {
            skipped++;
            continue;
          }
          let country: string = source.fallbackCountry;
          try {
            const host = new URL(link).hostname.replace(/^www\./i, "");
            if (host !== "arbeitnow.com" && !Object.prototype.hasOwnProperty.call(COUNTRY_BY_HOST, host)) {
              skipped++;
              continue;
            }
            country = COUNTRY_BY_HOST[host] || country;
          } catch {
            skipped++;
            continue;
          }
          const locationTail = cleanText(item.location || "").split(",").map((part) => part.trim()).at(-1) || "";
          const countryAliases: Record<string, string> = {
            Deutschland: "Germany", Germany: "Germany", Nederland: "Netherlands", Netherlands: "Netherlands",
            "United Kingdom": "United Kingdom", UK: "United Kingdom", France: "France", España: "Spain",
            Italia: "Italy", Polska: "Poland", Sverige: "Sweden", Ireland: "Ireland", België: "Belgium",
            Österreich: "Austria", Schweiz: "Switzerland", Danmark: "Denmark", Norge: "Norway",
            Suomi: "Finland", Portugal: "Portugal",
          };
          if (countryAliases[locationTail]) country = countryAliases[locationTail];
          if (!title || !tradeSlug || !link || !/^https:\/\//i.test(link) || description.length < 80 ||
              !createdAt || Number.isNaN(createdAt.getTime()) ||
              createdAt.getTime() > Date.now() + 86400000 ||
              Date.now() - createdAt.getTime() > 30 * 86400000) {
            skipped++;
            continue;
          }

          const externalId = item.slug || createHash("sha256").update(link).digest("hex");
          if (seen.has(externalId)) {
            skipped++;
            continue;
          }
          seen.add(externalId);
          const locationParts = cleanText(item.location || "").split(",").map((part) => part.trim()).filter(Boolean);
          const type = employmentType(item.job_types);
          candidates.push({
            externalId,
            data: {
              title,
              description,
              companyId: null,
              externalCompanyName: cleanText(item.company_name || "") || "Employer not listed",
              source: "ARBEITNOW",
              externalId,
              sourceUrl: link,
              tradeId: tradeMap.get(tradeSlug) || null,
              country,
              city: locationParts[0] || null,
              region: locationParts.length > 1 ? locationParts.slice(1).join(", ") : null,
              salaryMin: null,
              salaryMax: null,
              salaryCurrency: CURRENCY_BY_COUNTRY[country] || "EUR",
              salaryType: "UNSPECIFIED" as const,
              employmentType: type,
              experience: null,
              skills: (item.tags || []).map(cleanText).filter(Boolean).slice(0, 20),
              requirements: null,
              benefits: null,
              locationType: item.remote ? "REMOTE" as const : "ON_SITE" as const,
              applicationMethod: "URL",
              applicationTarget: link,
              postedAt: createdAt,
              expiresAt: new Date(createdAt.getTime() + 30 * 86400000),
              tier: "FREE" as const,
              status: "ACTIVE" as const,
              isApprenticeship: type === "APPRENTICESHIP",
              isSeed: false,
            },
          });
        }

        const ids = candidates.map((item) => item.externalId);
        const existingRows = ids.length ? await db.job.findMany({
          where: { source: "ARBEITNOW", externalId: { in: ids } },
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
              where: { source_externalId: { source: "ARBEITNOW", externalId: candidate.externalId } },
              create: { ...candidate.data, slug: uniqueSlug(candidate.data.title) },
              update: candidate.data,
            });
            if (existing.has(candidate.externalId)) updated++;
            else imported++;
          } catch (error) {
            errors.push(`Job ${candidate.externalId.slice(0, 16)}: ${error instanceof Error ? error.message : "Unknown error"}`);
          }
        }

        if (!payload.links?.next) break;
      } catch (error) {
        errors.push(`${source.fallbackCountry}: ${error instanceof Error ? error.message : "Unknown error"}`);
        break;
      }
    }
  }

  return { dryRun, fetched, imported, updated, skipped, searches, errors };
}
