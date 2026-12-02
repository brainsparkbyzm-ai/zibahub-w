import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";

const COUNTRIES = [
  { country: "Germany", code: "DE", currency: "EUR" },
  { country: "France", code: "FR", currency: "EUR" },
] as const;

const CATEGORY_FACETS = ["skilled-trades", "facilities-maintenance", "manufacturing", "engineering", "hospitality"] as const;

const TRADE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical fitter|electrical technician|elektriker|elektroinstallateur|elektroniker|électricien|electricien|technicien électricité|technicien electricite)\b/i,
  hvac: /\b(hvac|heating technician|ventilation technician|refrigeration technician|klimatechniker|kältetechniker|kaeltetechniker|frigoriste|technicien cvc|installateur chauffage)\b/i,
  plumber: /\b(plumber|plumbing technician|pipefitter|sanitärinstallateur|sanitaerinstallateur|anlagenmechaniker shk|plombier|canalisateur)\b/i,
  welder: /\b(welder|welding technician|schweißer|schweisser|schweißfachkraft|schweissfachkraft|soudeur|chaudronnier)\b/i,
  construction: /\b(construction worker|construction operative|bauarbeiter|maurer|hochbauer|tiefbauer|maçon|macon|ouvrier btp|ouvrier du bâtiment|ouvrier du batiment)\b/i,
  carpenter: /\b(carpenter|joiner|zimmerer|tischler|schreiner|menuisier|charpentier)\b/i,
  mechanic: /\b(automotive mechanic|vehicle mechanic|automotive technician|kfz-mechatroniker|kfz-mechaniker|mécanicien automobile|mecanicien automobile|technicien automobile)\b/i,
  roofer: /\b(roofer|roofing technician|dachdecker|couvreur|étancheur|etancheur)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|crane operator|baggerfahrer|kranführer|kranfuehrer|conducteur d'engins|conducteur engins|grutier)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance technician|maintenance mechanic|maintenance agent|agent de maintenance|responsable maintenance|instandhalter|instandhaltungstechniker|technicien de maintenance|technicien maintenance|maintenance industrielle)\b/i,
};

type YubHubJob = {
  "@type"?: string;
  identifier?: { value?: string; name?: string };
  title?: string;
  description?: string;
  url?: string;
  datePosted?: string;
  employmentType?: string | string[];
  hiringOrganization?: { name?: string };
  jobLocation?: { address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } };
  jobLocationType?: string;
  occupationalCategory?: string;
  skills?: string | string[];
  "x-apply-url"?: string;
  "x-work-arrangement"?: string | null;
  "x-experience-level"?: string | null;
  "x-job-type"?: string | null;
  "x-salary-range"?: string | null;
  "x-skills-required"?: string[];
  "x-skills-preferred"?: string[];
  "x-benefits"?: string[];
};

function extractJobs(payload: unknown): YubHubJob[] {
  if (!payload || typeof payload !== "object") return [];
  const value = payload as Record<string, unknown>;
  const nested = value.data && typeof value.data === "object" ? value.data as Record<string, unknown> : null;
  const candidates = [value.jobs, value.results, value.items, nested?.jobs, nested?.results, nested?.items, value.data];
  return candidates.find(Array.isArray) as YubHubJob[] | undefined || [];
}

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
    .replace(/\s+/g, " ")
    .trim();
}

function matchTrade(title: string): string | null {
  const matches = Object.entries(TRADE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}

function employmentType(value?: string | string[] | null) {
  const text = (Array.isArray(value) ? value.join(" ") : value || "").toLowerCase();
  if (text.includes("apprentice") || text.includes("ausbildung")) return "APPRENTICESHIP" as const;
  if (text.includes("part")) return "PART_TIME" as const;
  if (text.includes("contract")) return "CONTRACT" as const;
  if (text.includes("temporary") || text.includes("temp")) return "TEMPORARY" as const;
  if (text.includes("season")) return "SEASONAL" as const;
  return "FULL_TIME" as const;
}

function salary(value: string | null | undefined, currency: string) {
  if (!value) return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType: "UNSPECIFIED" as const };
  const values = [...value.matchAll(/[\d,.]+\s*k?/gi)].map((match) => {
    const raw = match[0].replace(/,/g, "").replace(/\s/g, "");
    const multiplier = /k$/i.test(raw) ? 1000 : 1;
    const number = Number(raw.replace(/k$/i, ""));
    return Number.isFinite(number) ? Math.round(number * multiplier * 100) : null;
  }).filter((item): item is number => item !== null && item > 0);
  const salaryType = /hour|heure|stunde|\/h/i.test(value) ? "HOURLY" as const
    : /day|jour|tag/i.test(value) ? "DAILY" as const
    : /year|annuel|jährlich|jaehrlich|\/an/i.test(value) ? "ANNUAL" as const
    : "UNSPECIFIED" as const;
  return {
    salaryMin: values.length ? Math.min(...values) : null,
    salaryMax: values.length ? Math.max(...values) : null,
    salaryCurrency: currency,
    salaryType,
  };
}

function locationType(job: YubHubJob): "REMOTE" | "HYBRID" | "ON_SITE" {
  const value = (job["x-work-arrangement"] || job.jobLocationType || "").toLowerCase();
  if (value.includes("remote") || value.includes("telecommute")) return "REMOTE";
  if (value.includes("hybrid")) return "HYBRID";
  return "ON_SITE";
}

export async function importYubHubJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? true;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 86400000);
  const tradeRows = await db.trade.findMany({
    where: { slug: { in: Object.keys(TRADE_RULES) } },
    select: { id: true, slug: true },
  });
  const tradeMap = new Map(tradeRows.map((row) => [row.slug, row.id]));
  if (!dryRun && !tradeMap.has("industrial-maintenance")) {
    const maintenanceTrade = await db.trade.upsert({
      where: { slug: "industrial-maintenance" },
      create: {
        name: "Industrial Maintenance",
        slug: "industrial-maintenance",
        summary: "Find industrial maintenance and facilities technician roles across Europe.",
        description: "Explore active industrial maintenance, facilities maintenance, and technical maintenance roles. Always check the employer's required qualifications, local language expectations, and any regulated trade certification before applying.",
        status: "PUBLISHED",
        isSeed: false,
      },
      update: {},
      select: { id: true, slug: true },
    });
    tradeMap.set(maintenanceTrade.slug, maintenanceTrade.id);
  }
  const seen = new Set<string>();
  const errors: string[] = [];
  let fetched = 0;
  let skipped = 0;
  let imported = 0;
  let updated = 0;
  let searches = 0;
  let matched = 0;

  for (const market of COUNTRIES) {
    for (const facet of CATEGORY_FACETS) {
      for (let page = 1; page <= 3; page++) {
      try {
        const url = new URL(`https://api.yubhub.co/stats/by-facet/category/${facet}`);
        url.searchParams.set("country", market.code);
        url.searchParams.set("page", String(page));
        url.searchParams.set("perPage", "100");
        const response = await fetch(url, {
          headers: { Accept: "application/json", "User-Agent": "ZibaHub Job Aggregator (https://zibahub.vercel.app)" },
          signal: AbortSignal.timeout(8000),
          cache: "no-store",
        });
        if (!response.ok) {
          errors.push(`YubHub ${market.country}/${facet} page ${page}: HTTP ${response.status}`);
          break;
        }
        const payload: unknown = await response.json();
        searches++;
        const jobs = extractJobs(payload);
        fetched += jobs.length;
        if (!jobs.length) break;

        for (const item of jobs) {
          const title = cleanText(item.title || "");
          const tradeSlug = matchTrade(title);
          const link = (item["x-apply-url"] || item.url || "").trim();
          const description = cleanText(item.description || "");
          const postedAt = item.datePosted ? new Date(item.datePosted) : now;
          const identifier = item.identifier?.value || link;
          const tradeAvailable = tradeSlug && (tradeMap.has(tradeSlug) || (dryRun && tradeSlug === "industrial-maintenance"));
          if (!title || !tradeSlug || !tradeAvailable || !/^https:\/\//i.test(link) ||
              !/^https:\/\//i.test(item.url || "") || description.length < 80 ||
              Number.isNaN(postedAt.getTime()) || postedAt.getTime() > now.getTime() + 86400000 ||
              now.getTime() - postedAt.getTime() > 120 * 86400000 || !identifier) {
            skipped++;
            continue;
          }
          if (seen.has(identifier)) {
            skipped++;
            continue;
          }
          seen.add(identifier);
          matched++;

          const externalId = createHash("sha256").update(identifier).digest("hex");
          const place = item.jobLocation?.address;
          const locality = cleanText(place?.addressLocality || "");
          const locationParts = locality.split(",").map((part) => part.trim()).filter(Boolean);
          const pay = salary(item["x-salary-range"], market.currency);
          const type = employmentType(item.employmentType || item["x-job-type"]);
          const skills = [
            ...(item["x-skills-required"] || []),
            ...(item["x-skills-preferred"] || []),
            ...(Array.isArray(item.skills) ? item.skills : typeof item.skills === "string" ? item.skills.split(",") : []),
          ].map(cleanText).filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).slice(0, 30);

          const data = {
            title,
            description: `${description}\n\nData by YubHub (https://yubhub.co).`,
            companyId: null,
            externalCompanyName: cleanText(item.hiringOrganization?.name || "") || "Employer not listed",
            source: "YUBHUB",
            externalId,
            sourceUrl: item.url,
            tradeId: tradeMap.get(tradeSlug) || null,
            country: market.country,
            city: locationParts[0] || null,
            region: place?.addressRegion || (locationParts.length > 1 ? locationParts.slice(1).join(", ") : null),
            salaryMin: pay.salaryMin,
            salaryMax: pay.salaryMax,
            salaryCurrency: pay.salaryCurrency,
            salaryType: pay.salaryType,
            employmentType: type,
            experience: item["x-experience-level"] || null,
            skills,
            requirements: null,
            benefits: (item["x-benefits"] || []).map(cleanText).join(", ") || null,
            locationType: locationType(item),
            applicationMethod: "URL",
            applicationTarget: link,
            postedAt,
            expiresAt,
            tier: "FREE" as const,
            status: "ACTIVE" as const,
            isApprenticeship: type === "APPRENTICESHIP",
            isSeed: false,
          };

          if (dryRun) {
            const existing = await db.job.findUnique({
              where: { source_externalId: { source: "YUBHUB", externalId } },
              select: { id: true },
            });
            if (existing) updated++;
            else imported++;
            continue;
          }

          try {
            const existing = await db.job.findUnique({
              where: { source_externalId: { source: "YUBHUB", externalId } },
              select: { id: true },
            });
            await db.job.upsert({
              where: { source_externalId: { source: "YUBHUB", externalId } },
              create: { ...data, slug: uniqueSlug(title) },
              update: data,
            });
            if (existing) updated++;
            else imported++;
          } catch (error) {
            errors.push(`YubHub job ${externalId.slice(0, 12)}: ${error instanceof Error ? error.message : "Unknown error"}`);
          }
        }

        if (jobs.length < 100) break;
      } catch (error) {
        errors.push(`YubHub ${market.country}/${facet} page ${page}: ${error instanceof Error ? error.message : "Unknown error"}`);
        break;
      }
      }
    }
  }

  return { dryRun, fetched, matched, imported, updated, skipped, searches, countries: COUNTRIES.map(({ country }) => country), categories: CATEGORY_FACETS, errors };
}
