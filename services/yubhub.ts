import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { readBoundedJson, readBoundedText } from "@/lib/bounded-response";
import { parseImportedSalary } from "@/lib/salary";
import { jobFingerprint } from "@/lib/job-fingerprint";

const COUNTRIES = [
  { country: "Canada", code: "CA", currency: "CAD" },
  { country: "United States", code: "US", currency: "USD" },
  { country: "United Kingdom", code: "GB", currency: "GBP" },
  { country: "Germany", code: "DE", currency: "EUR" },
  { country: "France", code: "FR", currency: "EUR" },
  { country: "Netherlands", code: "NL", currency: "EUR" },
  { country: "Ireland", code: "IE", currency: "EUR" },
  { country: "Spain", code: "ES", currency: "EUR" },
  { country: "Italy", code: "IT", currency: "EUR" },
] as const;

const CATEGORY_FACETS = ["skilled-trades", "facilities & maintenance", "manufacturing", "engineering", "hospitality"] as const;

const MAX_SOURCE_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_EMPLOYER_PAGE_BYTES = 256 * 1024;
const MAX_SOURCE_PAGES_PER_RUN = 45;
const MAX_MATCHED_JOBS_PER_RUN = 360;
const MAX_MATCHES_PER_FACET = 8;
const RUN_BUDGET_MS = 50_000;

const TRADE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical fitter|electrical technician|elektriker|elektroinstallateur|elektroniker|electricien|technicien electricite)\b/i,
  hvac: /\b(hvac|heating technician|ventilation technician|refrigeration technician|klimatechniker|kaeltetechniker|frigoriste|technicien cvc|installateur chauffage)\b/i,
  plumber: /\b(plumber|plumbing technician|pipefitter|sanitarinstallateur|anlagenmechaniker shk|plombier|canalisateur)\b/i,
  welder: /\b(welder|welding technician|schweisser|schweissfachkraft|soudeur|chaudronnier)\b/i,
  construction: /\b(construction worker|construction operative|bauarbeiter|maurer|hochbauer|tiefbauer|macon|ouvrier btp|ouvrier du batiment)\b/i,
  carpenter: /\b(carpenter|joiner|zimmerer|tischler|schreiner|menuisier|charpentier)\b/i,
  mechanic: /\b(automotive mechanic|vehicle mechanic|automotive technician|kfz-mechatroniker|kfz-mechaniker|mecanicien automobile|technicien automobile)\b/i,
  roofer: /\b(roofer|roofing technician|dachdecker|couvreur|etancheur)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|crane operator|baggerfahrer|kranfuhrer|conducteur d'engins|conducteur engins|grutier)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance technician|maintenance mechanic|maintenance agent|agent de maintenance|responsable maintenance|instandhalter|instandhaltungstechniker|technicien de maintenance|technicien maintenance|maintenance industrielle)\b/i,
};

type YubHubJob = {
  id?: string;
  title?: string;
  company?: string | null;
  location?: string | null;
  salary_range?: string | null;
  work_arrangement?: string | null;
  experience_level?: string | null;
  category?: string | null;
  source_url?: string | null;
  enriched_at?: number | string | null;
  job_type?: string | null;
  description?: string | null;
  skills?: string | string[];
};

function extractJobs(payload: unknown): YubHubJob[] {
  if (!payload || typeof payload !== "object") return [];
  const value = payload as Record<string, unknown>;
  const nested = value.data && typeof value.data === "object" ? value.data as Record<string, unknown> : null;
  const candidates = [value.jobs, value.results, value.items, nested?.jobs, nested?.results, nested?.items, value.data];
  return candidates.find(Array.isArray) as YubHubJob[] | undefined || [];
}

function safeHttpsUrl(value: string): string | null {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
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
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}


const DESCRIPTION_HOSTS = new Set([
  "jobs.smartrecruiters.com",
  "careers.tekever.com",
  "gsk.wd5.myworkdayjobs.com",
]);

export type EmployerPageFetcher = (input: URL, init?: RequestInit) => Promise<Response>;

export async function fetchEmployerDescription(
  sourceUrl: string,
  fetchPage: EmployerPageFetcher = fetch,
): Promise<string | null> {
  let current: URL;
  try {
    current = new URL(sourceUrl);
  } catch {
    return null;
  }

  for (let redirect = 0; redirect <= 2; redirect++) {
    if (current.protocol !== "https:" || !DESCRIPTION_HOSTS.has(current.hostname) || current.username || current.password || (current.port && current.port !== "443")) return null;
    try {
      const response = await fetchPage(current, {
        redirect: "manual",
        headers: {
          Accept: "text/html",
          "User-Agent": "Mozilla/5.0 (compatible; ZibaHubJobAggregator/1.0; +https://zibahub.vercel.app)",
        },
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) return null;
        await response.body?.cancel().catch(() => undefined);
        current = new URL(location, current);
        continue;
      }
      const mediaType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
      if (!response.ok || mediaType !== "text/html") return null;
      const html = await readBoundedText(response, MAX_EMPLOYER_PAGE_BYTES, "Employer description page");
      const tags = html.match(/<meta\b[^>]*>/gi) || [];
      const descriptionTag = tags.find((tag) => /\bname\s*=\s*["']description["']/i.test(tag))
        || tags.find((tag) => /\bproperty\s*=\s*["']og:description["']/i.test(tag));
      const content = descriptionTag?.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
      const description = content ? cleanText(content) : "";
      return description.length >= 80 ? description.slice(0, 12000) : null;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeTitle(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLowerCase();
}

function matchTrade(title: string): string | null {
  const normalized = normalizeTitle(title);
  if (/\b(manager|management|director|project manager|intern(ship)?|student)\b/i.test(normalized)) return null;
  const matches = Object.entries(TRADE_RULES).filter(([, pattern]) => pattern.test(normalized));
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
  return parseImportedSalary(value, currency);
}

function locationType(job: YubHubJob): "REMOTE" | "HYBRID" | "ON_SITE" {
  const value = (job.work_arrangement || "").toLowerCase();
  if (value.includes("remote") || value.includes("telecommute")) return "REMOTE";
  if (value.includes("hybrid")) return "HYBRID";
  return "ON_SITE";
}

export async function importYubHubJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? true;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 86400000);
  const deadline = Date.now() + RUN_BUDGET_MS;
  let sourcePages = 0;
  let budgetReached = false;
  const tradeRows = dryRun ? [] : await db.trade.findMany({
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
  let deduplicated = 0;
  let descriptionFetches = 0;

  // Load active third-party listings once and dedupe by stable content identity.
  const existingJobs = await db.job.findMany({
    where: {
      source: { in: ["JOOBLE", "YUBHUB"] },
      isSeed: false,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: {
      source: true, externalId: true, title: true, externalCompanyName: true,
      country: true, region: true, city: true, description: true,
    },
  });
  const preferredByFingerprint = new Map<string, { source: string; externalId: string }>();
  for (const existingJob of existingJobs) {
    if (!existingJob.source || !existingJob.externalId) continue;
    const fingerprint = jobFingerprint(existingJob);
    if (fingerprint && !preferredByFingerprint.has(fingerprint)) {
      preferredByFingerprint.set(fingerprint, { source: existingJob.source, externalId: existingJob.externalId });
    }
  }

  for (const market of COUNTRIES) {
    if (budgetReached) break;
    for (const facet of CATEGORY_FACETS) {
      if (budgetReached) break;
      let facetMatched = 0;
      for (let page = 1; page <= 1; page++) {
      if (sourcePages >= MAX_SOURCE_PAGES_PER_RUN || Date.now() >= deadline || matched >= MAX_MATCHED_JOBS_PER_RUN) {
        budgetReached = true;
        break;
      }
      try {
        const url = new URL(`https://api.yubhub.co/stats/by-facet/category/${encodeURIComponent(facet)}`);
        url.searchParams.set("country", market.code);
        url.searchParams.set("page", String(page));
        url.searchParams.set("perPage", "100");
        const response = await fetch(url, {
          headers: { Accept: "application/json", "User-Agent": "ZibaHub Job Aggregator (https://zibahub.vercel.app)" },
          signal: AbortSignal.timeout(Math.max(1, Math.min(2500, deadline - Date.now()))),
          cache: "no-store",
        });
        sourcePages++;
        if (!response.ok) {
          errors.push(`YubHub ${market.country}/${facet} page ${page}: HTTP ${response.status}`);
          break;
        }
        const payload = await readBoundedJson(response, MAX_SOURCE_RESPONSE_BYTES, "YubHub API");
        searches++;
        const jobs = extractJobs(payload);
        if (jobs.length > 100) throw new Error("YubHub returned more than the requested 100 jobs per page.");
        const payloadData = payload && typeof payload === "object" && "data" in payload
          ? (payload as { data?: { totalPages?: number } }).data
          : undefined;
        const totalPages = Math.max(1, Number(payloadData?.totalPages) || 1);
        fetched += jobs.length;
        if (!jobs.length) break;

        for (const rawItem of jobs) {
          if (facetMatched >= MAX_MATCHES_PER_FACET) break;
          if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
            skipped++;
            continue;
          }
          const item = rawItem as YubHubJob;
          const title = cleanText(typeof item.title === "string" ? item.title.slice(0, 140) : "");
          const tradeSlug = matchTrade(title);
          const link = safeHttpsUrl(typeof item.source_url === "string" ? item.source_url.trim() : "");
          const employer = cleanText(typeof item.company === "string" ? item.company.slice(0, 160) : "") || "Employer not listed";
          const locality = cleanText(typeof item.location === "string" ? item.location.slice(0, 160) : "");
          const postedAt = item.enriched_at
            ? new Date(typeof item.enriched_at === "number" ? item.enriched_at : typeof item.enriched_at === "string" ? item.enriched_at.slice(0, 80) : Number.NaN)
            : now;
          const identifier = (typeof item.id === "string" && item.id.trim().length <= 512 ? item.id.trim() : "") || link;
          const tradeAvailable = tradeSlug && (dryRun || tradeMap.has(tradeSlug));
          if (!title || !tradeSlug || !tradeAvailable || !link ||
              Number.isNaN(postedAt.getTime()) || postedAt.getTime() > now.getTime() + 86400000 ||
              now.getTime() - postedAt.getTime() > 45 * 86400000 || !identifier) {
            skipped++;
            continue;
          }
          let description = cleanText(typeof item.description === "string" ? item.description.slice(0, 12000) : "");
          if (description.length < 80 && descriptionFetches < 6) {
            descriptionFetches++;
            description = cleanText(await fetchEmployerDescription(link) || "");
          }
          if (description.length < 80) {
            skipped++;
            continue;
          }
          if (seen.has(identifier)) {
            skipped++;
            continue;
          }
          seen.add(identifier);

          const externalId = createHash("sha256").update(identifier).digest("hex");
          const locationParts = locality.split(",").map((part) => part.trim()).filter(Boolean);
          const pay = salary(typeof item.salary_range === "string" ? item.salary_range.slice(0, 120) : null, market.currency);
          const type = employmentType(typeof item.job_type === "string" ? item.job_type.slice(0, 80) : null);
          const skillValues = (Array.isArray(item.skills) ? item.skills : typeof item.skills === "string" ? item.skills.split(",") : []).slice(0, 30);
          const skills = skillValues
            .filter((value): value is string => typeof value === "string")
            .map((value) => cleanText(value.slice(0, 100)))
            .filter(Boolean)
            .filter((value, index, all) => all.indexOf(value) === index);

          const data = {
            title,
            description: `${description}\n\nData by YubHub (https://yubhub.co).`,
            companyId: null,
            externalCompanyName: employer,
            source: "YUBHUB",
            externalId,
            sourceUrl: link,
            tradeId: tradeMap.get(tradeSlug) || null,
            country: market.country,
            city: locationParts[0] || null,
            region: locationParts.length > 1 ? locationParts.slice(1).join(", ") : null,
            salaryMin: pay.salaryMin,
            salaryMax: pay.salaryMax,
            salaryCurrency: pay.salaryCurrency,
            salaryType: pay.salaryType,
            employmentType: type,
            experience: typeof item.experience_level === "string" ? item.experience_level.slice(0, 80) : null,
            skills,
            requirements: null,
            benefits: null,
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

          const fingerprint = jobFingerprint(data);
          const preferred = fingerprint ? preferredByFingerprint.get(fingerprint) : undefined;
          if (fingerprint && preferred && !(preferred.source === "YUBHUB" && preferred.externalId === externalId)) {
            deduplicated++;
            skipped++;
            continue;
          }
          if (fingerprint && !preferred) {
            preferredByFingerprint.set(fingerprint, { source: "YUBHUB", externalId });
          }

          matched++;
          facetMatched++;
          const jobCapReached = matched >= MAX_MATCHED_JOBS_PER_RUN;
          if (jobCapReached) budgetReached = true;

          if (dryRun) {
            if (jobCapReached) break;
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
          if (jobCapReached) break;
        }

        if (matched >= MAX_MATCHED_JOBS_PER_RUN) budgetReached = true;
        if (page >= totalPages || jobs.length < 100 || budgetReached) break;
      } catch (error) {
        errors.push(`YubHub ${market.country}/${facet} page ${page}: ${error instanceof Error ? error.message : "Unknown error"}`);
        break;
      }
      }
    }
  }

  if (budgetReached) errors.push("YubHub safety budget reached; remaining source pages will be handled by the next scheduled run.");

  return {
    dryRun,
    scope: dryRun ? "source-only" : "database-import",
    sourcePages,
    budgetReached,
    fetched,
    matched,
    deduplicated,
    imported,
    updated,
    skipped,
    searches,
    descriptionFetches,
    countries: COUNTRIES.map(({ country }) => country),
    categories: CATEGORY_FACETS,
    errors,
  };
}
