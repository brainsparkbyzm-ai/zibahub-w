import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { readBoundedJson, readBoundedText } from "@/lib/bounded-response";
import { parseImportedSalary } from "@/lib/salary";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { sourceUrlIdentity } from "@/lib/source-url-identity";
import { matchYubHubSectorTitle } from "@/lib/yubhub-sector";
import { isLikelyNonTradeCommercialTitle, isLikelyServiceRequestTitle, normalizeEmployerName } from "@/lib/job-quality";
import { selectYubHubPage } from "@/lib/yubhub-page";
import { selectRotatingSourceTasks } from "@/lib/rotating-source-tasks";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";
import { parseYubHubPublicCountryFeed } from "@/lib/yubhub-public-feed";

const COUNTRIES = [
  { country: "Canada", code: "CA", slug: "canada", currency: "CAD" },
  { country: "United States", code: "US", slug: "united-states", currency: "USD" },
  { country: "United Kingdom", code: "GB", slug: "united-kingdom", currency: "GBP" },
  { country: "Germany", code: "DE", slug: "germany", currency: "EUR" },
  { country: "Australia", code: "AU", slug: "australia", currency: "AUD" },
  { country: "France", code: "FR", slug: "france", currency: "EUR" },
  { country: "New Zealand", code: "NZ", slug: "new-zealand", currency: "NZD" },
] as const;

const CATEGORY_FACETS = [
  "skilled-trades",
  "engineering",
  "manufacturing",
  "facilities & maintenance",
  "hospitality",
  "retail",
  "logistics & supply chain",
  "operations",
] as const;

const MAX_SOURCE_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_EMPLOYER_PAGE_BYTES = 256 * 1024;
// YubHub documents a 30 requests/minute ceiling. Share a 24-request
// rolling budget: up to 14 stats pages, one country feed and 9 detail lookups.
const MAX_YUBHUB_REQUESTS_PER_MINUTE = 24;
const MAX_SOURCE_PAGES_PER_RUN = 14;
const MAX_SOURCE_TASKS_PER_RUN = 7;
const MAX_DETAIL_FETCHES_PER_RUN = 9;
// Nine offset batches plus the daily base run rotate through all core markets.
const MAX_MATCHED_JOBS_PER_RUN = 1_750;
const MAX_MATCHES_PER_FACET = 60;
const MAX_MATCHES_PER_MARKET = 250;
const MAX_DETAIL_CONCURRENCY = 6;
const MAX_IMPORT_CONCURRENCY = 12;
const RUN_BUDGET_MS = 52_000;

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
  skills?: unknown;
};

type YubHubJobDetail = YubHubJob & {
  status?: string | null;
  is_stale?: boolean;
  expired_at?: string | number | null;
  posted_at?: string | number | null;
  expires_at?: string | number | null;
  salary_min?: number | string | null;
  salary_max?: number | string | null;
  salary_currency?: string | null;
  salary_period?: string | null;
  address_locality?: string | null;
  address_region?: string | null;
  address_country?: string | null;
  city_display?: string | null;
  postal_code?: string | null;
  benefits?: unknown;
  licences?: unknown;
  visa_sponsorship_text?: string | null;
  work_authorisation_text?: string | null;
};

type Market = (typeof COUNTRIES)[number];
type Facet = (typeof CATEGORY_FACETS)[number] | "country";

type SourceTask = {
  market: Market;
  facet: Facet;
};

type SourceCandidate = {
  market: Market;
  facet: Facet;
  item: YubHubJob;
  tradeSlug: string | null;
};

function extractJobs(payload: unknown): YubHubJob[] {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return [];
  const value = payload as Record<string, unknown>;
  const nested = value.data && typeof value.data === "object" && !Array.isArray(value.data)
    ? value.data as Record<string, unknown>
    : null;
  const jobs = nested?.jobs;
  return Array.isArray(jobs) ? jobs.filter((job): job is YubHubJob =>
    Boolean(job && typeof job === "object" && !Array.isArray(job))
  ) : [];
}

function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password || url.port) return null;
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

function cleanOptionalText(value: unknown, maxLength = 12000): string | null {
  if (typeof value === "string") {
    const cleaned = cleanText(value.slice(0, maxLength));
    return cleaned || null;
  }
  if (Array.isArray(value)) {
    const cleaned = value
      .map((entry) => {
        if (typeof entry === "string") return entry;
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
          const record = entry as Record<string, unknown>;
          return typeof record.name === "string" ? record.name : typeof record.value === "string" ? record.value : "";
        }
        return "";
      })
      .filter(Boolean)
      .join("; ");
    return cleanText(cleaned.slice(0, maxLength)) || null;
  }
  return null;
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
          "User-Agent": "Mozilla/5.0 (compatible; ZibaHubJobAggregator/1.0; +https://www.zibahub.site)",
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


function sourceDate(value: unknown, fallback: Date): Date {
  if (typeof value === "number" && Number.isFinite(value)) {
    const milliseconds = value < 1_000_000_000_000 ? value * 1000 : value;
    const parsed = new Date(milliseconds);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value.slice(0, 80));
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
  }
  return fallback;
}

function normalizeTitle(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLowerCase();
}

function matchTrade(title: string): string | null {
  const normalized = normalizeTitle(title);
  if (/\b(manager|management|director|project manager|intern(ship)?|student|software|data|cloud|network|cyber|devops)\b/i.test(normalized)) return null;
  const matches = Object.entries(TRADE_RULES).filter(([, pattern]) => pattern.test(normalized));
  return matches.length === 1 ? matches[0][0] : null;
}

function employmentType(value?: string | null) {
  const text = (value || "").toLowerCase();
  if (text.includes("apprentice") || text.includes("ausbildung")) return "APPRENTICESHIP" as const;
  if (text.includes("part")) return "PART_TIME" as const;
  if (text.includes("contract")) return "CONTRACT" as const;
  if (text.includes("temporary") || text.includes("temp")) return "TEMPORARY" as const;
  if (text.includes("season")) return "SEASONAL" as const;
  return "FULL_TIME" as const;
}

function salaryFromDetail(detail: YubHubJobDetail, item: YubHubJob, fallbackCurrency: string) {
  const currencyCandidate = typeof detail.salary_currency === "string" ? detail.salary_currency.toUpperCase() : "";
  const currency = /^[A-Z]{3}$/.test(currencyCandidate) ? currencyCandidate : fallbackCurrency;
  const range = typeof detail.salary_range === "string" && detail.salary_range.trim()
    ? detail.salary_range
    : typeof item.salary_range === "string" && item.salary_range.trim()
      ? item.salary_range
      : "";
  const min = typeof detail.salary_min === "number" || typeof detail.salary_min === "string"
    ? Number(detail.salary_min)
    : Number.NaN;
  const max = typeof detail.salary_max === "number" || typeof detail.salary_max === "string"
    ? Number(detail.salary_max)
    : Number.NaN;
  const period = typeof detail.salary_period === "string" ? detail.salary_period : "";
  const amountText = range || (Number.isFinite(min) || Number.isFinite(max)
    ? `${Number.isFinite(min) ? min : max} - ${Number.isFinite(max) ? max : min}`
    : "");
  return parseImportedSalary(amountText ? `${amountText} ${period} ${currency}` : undefined, currency);
}

function locationType(job: YubHubJobDetail): "REMOTE" | "HYBRID" | "ON_SITE" {
  const value = (job.work_arrangement || "").toLowerCase();
  if (value.includes("remote") || value.includes("telecommute")) return "REMOTE";
  if (value.includes("hybrid")) return "HYBRID";
  return "ON_SITE";
}

async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }));
  return results;
}

async function reserveYubHubRequest(): Promise<boolean> {
  try {
    await rateLimit("provider:yubhub:public-api", MAX_YUBHUB_REQUESTS_PER_MINUTE, 60_000);
    return true;
  } catch (error) {
    if (error instanceof AppError && error.status === 429) return false;
    throw error;
  }
}

async function fetchYubHubPublicCountryFeed(market: Market, deadline: number): Promise<{task:SourceTask;jobs:YubHubJob[];rawCount:number;rejected:number}|null> {
  const remaining=deadline-Date.now();
  if(remaining<=100 || !await reserveYubHubRequest()) return null;
  const url=new URL("https://feeds.yubhub.co/facet/country/"+market.slug+".json");
  const response=await fetch(url,{
    headers:{Accept:"application/json","User-Agent":"ZibaHub Job Aggregator (https://www.zibahub.site)"},
    signal:AbortSignal.timeout(Math.max(1,Math.min(8000,remaining-25))),
    cache:"no-store",
  });
  if(!response.ok) throw new Error("YubHub public "+market.country+" feed: HTTP "+response.status);
  const payload=await readBoundedJson(response,MAX_SOURCE_RESPONSE_BYTES,"YubHub public country feed");
  const parsed=parseYubHubPublicCountryFeed(payload,market);
  if(!parsed.authorized) throw new Error("YubHub public "+market.country+" feed was not accepted: "+(parsed.error||"rights validation failed"));
  const jobs=parsed.jobs.map(job=>({
    id:job.id,title:job.title,company:job.company,location:job.location,salary_range:job.salaryRange,
    work_arrangement:job.workArrangement,experience_level:job.experienceLevel,category:job.category,
    source_url:job.sourceUrl,enriched_at:job.postedAt,job_type:job.jobType,description:job.description,
    skills:job.skills,posted_at:job.postedAt,expires_at:job.expiresAt,salary_min:job.salaryMin,
    salary_max:job.salaryMax,salary_currency:job.salaryCurrency,salary_period:job.salaryPeriod,
    address_locality:job.city,address_region:job.region,address_country:market.code,city_display:job.city,
    benefits:job.benefits,licences:job.licences,visa_sponsorship_text:job.visaSponsorshipText,
    work_authorisation_text:job.workAuthorisationText,
  }) as unknown as YubHubJob);
  return {task:{market,facet:"country"},jobs,rawCount:parsed.rawCount,rejected:parsed.rejected};
}

async function fetchYubHubJobDetail(
  id: string,
  deadline: number,
): Promise<YubHubJobDetail | null> {
  const remaining = deadline - Date.now();
  if (remaining <= 50) return null;
  try {
    if (!await reserveYubHubRequest()) return null;
    const url = new URL(`https://api.yubhub.co/stats/job/${encodeURIComponent(id)}`);
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "ZibaHub Job Aggregator (https://www.zibahub.site)",
      },
      signal: AbortSignal.timeout(Math.max(1, Math.min(2500, remaining - 25))),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = await readBoundedJson(response, MAX_SOURCE_RESPONSE_BYTES, "YubHub job detail");
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    const record = payload as Record<string, unknown>;
    const detail = record.data && typeof record.data === "object" && !Array.isArray(record.data)
      ? record.data as Record<string, unknown>
      : record;
    return detail as YubHubJobDetail;
  } catch {
    return null;
  }
}

export async function importYubHubJobs(options: { dryRun?: boolean; pageOffset?: number } = {}) {
  const dryRun = options.dryRun ?? true;
  const pageOffset = Number.isSafeInteger(options.pageOffset) ? Math.min(500, Math.max(0, options.pageOffset ?? 0)) : 0;
  const now = new Date();
  const deadline = Date.now() + RUN_BUDGET_MS;
  const errors: string[] = [];
  let sourcePages = 0;
  let fetched = 0;
  let skipped = 0;
  let imported = 0;
  let updated = 0;
  let searches = 0;
  let matched = 0;
  let deduplicated = 0;
  let detailFetches = 0;
  let detailFailures = 0;
  let listDetailHits = 0;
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
        summary: "Find industrial maintenance and facilities technician roles across the markets we cover.",
        description: "Explore active industrial maintenance, facilities maintenance and technical maintenance roles. Check each employer's stated qualifications, local language expectations and regulated trade requirements before applying.",
        status: "PUBLISHED",
        isSeed: false,
      },
      update: {},
      select: { id: true, slug: true },
    });
    tradeMap.set(maintenanceTrade.slug, maintenanceTrade.id);
  }

  // Existing Jooble and YubHub jobs are both checked so the same vacancy
  // cannot enter under a second aggregator ID or a refreshed timestamp.
  const existingJobs = await db.job.findMany({
    where: {
      source: { in: ["JOOBLE", "YUBHUB"] },
      isSeed: false,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: {
      source: true,
      externalId: true,
      title: true,
      externalCompanyName: true,
      country: true,
      region: true,
      city: true,
      description: true,
      sourceUrl: true,
    },
  });
  const existingSourceUrls = new Map<string, { source: string; externalId: string }>();
  for (const job of existingJobs) {
    const sourceUrl = sourceUrlIdentity(job.sourceUrl);
    if (sourceUrl && job.source && job.externalId && !existingSourceUrls.has(sourceUrl)) {
      existingSourceUrls.set(sourceUrl, { source: job.source, externalId: job.externalId });
    }
  }
  const existingYubHubIds = new Set(
    existingJobs
      .filter((job) => job.source === "YUBHUB")
      .map((job) => job.externalId)
      .filter((id): id is string => Boolean(id)),
  );
  const preferredByFingerprint = new Map<string, { source: string; externalId: string }>();
  for (const existingJob of existingJobs) {
    if (!existingJob.source || !existingJob.externalId) continue;
    const fingerprint = jobFingerprint(existingJob);
    if (fingerprint && !preferredByFingerprint.has(fingerprint)) {
      preferredByFingerprint.set(fingerprint, { source: existingJob.source, externalId: existingJob.externalId });
    }
  }

  const facets: Facet[] = ["country", ...CATEGORY_FACETS];
  const tasks: SourceTask[] = facets.flatMap((facet) =>
    COUNTRIES.map((market) => ({ market, facet }))
  );
  // Scheduled batches rotate across all seven markets and facets rather than
  // repeatedly exhausting the request budget on the first country in the array.
  const scheduledTasks = selectRotatingSourceTasks(tasks, pageOffset, MAX_SOURCE_TASKS_PER_RUN);
  const sourceResults = await mapConcurrent(scheduledTasks, 6, async (task) => {
    if (Date.now() >= deadline - 500) {
      budgetReached = true;
      return { task, jobs: [] as YubHubJob[] };
    }
    try {
      const facetPath = task.facet === "country"
        ? `country/${task.market.slug}`
        : `category/${encodeURIComponent(task.facet)}`;
      const url = new URL(`https://api.yubhub.co/stats/by-facet/${facetPath}`);
      if (task.facet !== "country") url.searchParams.set("country", task.market.code);
      url.searchParams.set("page", "1");
      url.searchParams.set("perPage", "100");
      if (!await reserveYubHubRequest()) {
        budgetReached = true;
        return { task, jobs: [] as YubHubJob[] };
      }
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "ZibaHub Job Aggregator (https://www.zibahub.site)",
        },
        signal: AbortSignal.timeout(Math.max(1, Math.min(5000, deadline - Date.now() - 25))),
        cache: "no-store",
      });
      sourcePages++;
      searches++;
      if (!response.ok) {
        errors.push(`YubHub ${task.market.country}/${task.facet}: HTTP ${response.status}`);
        return { task, jobs: [] as YubHubJob[] };
      }
      const payload = await readBoundedJson(response, MAX_SOURCE_RESPONSE_BYTES, "YubHub API");
      const pageOneJobs = extractJobs(payload);
      if (pageOneJobs.length > 100) throw new Error("YubHub returned more than the requested 100 jobs per page.");
      const data = payload && typeof payload === "object" && "data" in payload
        ? (payload as { data?: { totalPages?: number } }).data
        : undefined;
      const totalPages = Math.max(1, Number(data?.totalPages) || 1);
      // Rotate through provider pages daily so fresh records are discovered.
      const utcDay = Math.floor(now.getTime() / 86400000);
      const marketIndex = COUNTRIES.findIndex((market) => market.code === task.market.code);
      const facetIndex = task.facet === "country" ? CATEGORY_FACETS.length : CATEGORY_FACETS.indexOf(task.facet);
      const page = selectYubHubPage(totalPages, utcDay, marketIndex, facetIndex, pageOffset);
      if (page === 1 || totalPages <= 1) {
        fetched += pageOneJobs.length;
        return { task, jobs: pageOneJobs, page, totalPages };
      }
      if (sourcePages >= MAX_SOURCE_PAGES_PER_RUN) {
        budgetReached = true;
        fetched += pageOneJobs.length;
        return { task, jobs: pageOneJobs, page: 1, totalPages };
      }
      if (!await reserveYubHubRequest()) {
        budgetReached = true;
        fetched += pageOneJobs.length;
        return { task, jobs: pageOneJobs, page: 1, totalPages };
      }
      sourcePages++;
      const nextUrl = new URL(url);
      nextUrl.searchParams.set("page", String(page));
      const nextResponse = await fetch(nextUrl, {
        headers: {
          Accept: "application/json",
          "User-Agent": "ZibaHub Job Aggregator (https://www.zibahub.site)",
        },
        signal: AbortSignal.timeout(Math.max(1, Math.min(4000, deadline - Date.now() - 25))),
        cache: "no-store",
      });
      if (!nextResponse.ok) {
        errors.push("YubHub " + task.market.country + "/" + task.facet + " page " + page + ": HTTP " + nextResponse.status);
        return { task, jobs: [] as YubHubJob[], page, totalPages };
      }
      const nextPayload = await readBoundedJson(nextResponse, MAX_SOURCE_RESPONSE_BYTES, "YubHub API");
      const jobs = extractJobs(nextPayload);
      if (jobs.length > 100) throw new Error("YubHub returned more than the requested 100 jobs per page.");
      fetched += jobs.length;
      return { task, jobs, page, totalPages };
    } catch (error) {
      errors.push(`YubHub ${task.market.country}/${task.facet}: ${error instanceof Error ? error.message : "Unknown error"}`);
      return { task, jobs: [] as YubHubJob[] };
    }
  });

  const publicFeedMarket = COUNTRIES[pageOffset % COUNTRIES.length];
  let publicFeedResult: Awaited<ReturnType<typeof fetchYubHubPublicCountryFeed>> = null;
  let publicFeedFetched = 0, publicFeedRejected = 0, publicFeedRequests = 0;
  try {
    if (Date.now() < deadline - 500) {
      publicFeedResult = await fetchYubHubPublicCountryFeed(publicFeedMarket, deadline);
      if (publicFeedResult) {
        publicFeedRequests = 1;
        publicFeedFetched = publicFeedResult.rawCount;
        publicFeedRejected = publicFeedResult.rejected;
        fetched += publicFeedResult.rawCount;
      } else budgetReached = true;
    }
  } catch (error) {
    errors.push("YubHub public "+publicFeedMarket.country+" feed: "+(error instanceof Error?error.message:"Unknown error"));
  }
  const candidates: SourceCandidate[] = [];
  const seenIds = new Set<string>();
  const matchCountByMarket = new Map<string, number>();
  const matchCountByFacet = new Map<string, number>();
  let publicFeedMatched = 0;
  // Full-description feed entries precede compact facet summaries for deduplication.
  const candidateResults = publicFeedResult ? [publicFeedResult,...sourceResults] : sourceResults;
  for (const result of candidateResults) {
    const fromPublicFeed = result === publicFeedResult;
    const { market, facet } = result.task;
    const marketCount = matchCountByMarket.get(market.code) || 0;
    if (marketCount >= MAX_MATCHES_PER_MARKET) continue;
    for (const item of result.jobs) {
      if (Date.now() >= deadline - 250 || candidates.length >= MAX_MATCHED_JOBS_PER_RUN) {
        budgetReached = true;
        break;
      }
      if (!item || typeof item !== "object") {
        skipped++;
        continue;
      }
      const title = cleanText(typeof item.title === "string" ? item.title.slice(0, 160) : "");
      const identifier = typeof item.id === "string" && item.id.trim().length <= 512 ? item.id.trim() : "";
      const link = safeHttpsUrl(item.source_url);
      const tradeSlug = title ? matchTrade(title) : null;
      const sector = title && !tradeSlug ? matchYubHubSectorTitle(title, facet) : null;
      const employer = normalizeEmployerName(typeof item.company === "string" ? cleanText(item.company.slice(0, 180)) : "");
      const key = `${market.code}:${facet}`;
      const facetCount = matchCountByFacet.get(key) || 0;

      if (!title || !identifier || !link || !employer || isLikelyServiceRequestTitle(title) || isLikelyNonTradeCommercialTitle(title) || (!tradeSlug && !sector)) {
        skipped++;
        continue;
      }
      if (tradeSlug && !dryRun && !tradeMap.has(tradeSlug)) {
        skipped++;
        continue;
      }
      if (seenIds.has(identifier) || existingYubHubIds.has(createHash("sha256").update(identifier).digest("hex"))) {
        // Existing IDs are still refreshed later only when full detail can be fetched.
        if (seenIds.has(identifier)) {
          skipped++;
          continue;
        }
      }
      if (facetCount >= MAX_MATCHES_PER_FACET || matchCountByMarket.get(market.code)! >= MAX_MATCHES_PER_MARKET) continue;

      seenIds.add(identifier);
      candidates.push({ market, facet, item, tradeSlug });
      if (fromPublicFeed) publicFeedMatched++;
      matchCountByFacet.set(key, facetCount + 1);
      matchCountByMarket.set(market.code, (matchCountByMarket.get(market.code) || 0) + 1);
    }
  }

  let detailFetchReservations = 0;
  const detailed = await mapConcurrent(candidates, MAX_DETAIL_CONCURRENCY, async (candidate) => {
    const summaryDescription = typeof candidate.item.description === "string"
      ? cleanText(candidate.item.description.slice(0, 20000))
      : "";

    // The public facet feed can already include the full employer-linked job.
    // Use that record directly when its description is long enough, avoiding
    // an unnecessary detail request. If detail lookup fails, retain only a
    // usable source record with a real description rather than discarding it.
    if (summaryDescription.length >= 160) {
      listDetailHits++;
      return { candidate, detail: candidate.item as YubHubJobDetail };
    }

    if (detailFetchReservations >= MAX_DETAIL_FETCHES_PER_RUN) {
      detailFailures++;
      return { candidate, detail: null };
    }
    detailFetchReservations++;
    detailFetches++;
    const id = typeof candidate.item.id === "string" ? candidate.item.id : "";
    const fetchedDetail = id ? await fetchYubHubJobDetail(id, deadline) : null;
    if (fetchedDetail) return { candidate, detail: fetchedDetail };

    if (summaryDescription.length >= 120) {
      listDetailHits++;
      return { candidate, detail: candidate.item as YubHubJobDetail };
    }

    return { candidate, detail: null };
  });

  const readyToImport: {
    externalId: string;
    title: string;
    data: {
      title: string;
      description: string;
      companyId: null;
      externalCompanyName: string;
      source: "YUBHUB";
      externalId: string;
      sourceUrl: string;
      tradeId: string | null;
      country: string;
      region: string | null;
      city: string | null;
      salaryMin: number | null;
      salaryMax: number | null;
      salaryCurrency: string;
      salaryType: "HOURLY" | "DAILY" | "ANNUAL" | "UNSPECIFIED";
      employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "APPRENTICESHIP" | "TEMPORARY" | "SEASONAL";
      experience: string | null;
      skills: string[];
      requirements: string | null;
      benefits: string | null;
      locationType: "REMOTE" | "HYBRID" | "ON_SITE";
      applicationMethod: "URL";
      applicationTarget: string;
      postedAt: Date;
      expiresAt: Date;
      tier: "FREE";
      status: "ACTIVE";
      isApprenticeship: boolean;
      isSeed: false;
    };
  }[] = [];

  for (const { candidate, detail } of detailed) {
    if (Date.now() >= deadline - 150) {
      budgetReached = true;
      skipped++;
      continue;
    }
    if (!detail) {
      detailFailures++;
      skipped++;
      continue;
    }

    const item = candidate.item;
    const market = candidate.market;
    const status = typeof detail.status === "string" ? detail.status.toLowerCase() : "";
    if (detail.is_stale || detail.expired_at || ["expired", "closed", "deleted", "inactive"].includes(status)) {
      skipped++;
      continue;
    }

    const title = cleanText(typeof detail.title === "string" ? detail.title.slice(0, 160) : item.title || "");
    const employer = normalizeEmployerName(typeof detail.company === "string" ? cleanText(detail.company.slice(0, 180)) : item.company || "");
    const link = safeHttpsUrl(detail.source_url || item.source_url);
    const description = cleanText(typeof detail.description === "string"
      ? detail.description.slice(0, 20000)
      : typeof item.description === "string" ? item.description.slice(0, 20000) : "");

    if (!title || isLikelyServiceRequestTitle(title) || isLikelyNonTradeCommercialTitle(title) || !employer || !link || description.length < 120) {
      skipped++;
      continue;
    }

    const identifier = typeof item.id === "string" ? item.id.trim() : "";
    if (!identifier) {
      skipped++;
      continue;
    }
    const externalId = createHash("sha256").update(identifier).digest("hex");
    const sourceUrlKey = sourceUrlIdentity(link);
    if (!sourceUrlKey) {
      skipped++;
      continue;
    }
    const existingSourceUrl = existingSourceUrls.get(sourceUrlKey);
    if (existingSourceUrl && !(existingSourceUrl.source === "YUBHUB" && existingSourceUrl.externalId === externalId)) {
      deduplicated++;
      skipped++;
      continue;
    }

    const fallbackDate = sourceDate(item.enriched_at, now);
    const postedAt = sourceDate(detail.posted_at ?? detail.enriched_at ?? item.enriched_at, fallbackDate);
    if (postedAt.getTime() > now.getTime() + 86400000 || now.getTime() - postedAt.getTime() > 60 * 86400000) {
      skipped++;
      continue;
    }

    const cityValue = cleanText(
      (typeof detail.address_locality === "string" && detail.address_locality) ||
      (typeof detail.city_display === "string" && detail.city_display) ||
      (typeof detail.location === "string" && detail.location) ||
      (typeof item.location === "string" ? item.location : "")
    );
    const locationParts = cityValue.split(",").map((part) => part.trim()).filter(Boolean);
    const city = locationParts[0] || null;
    const region = cleanText(
      (typeof detail.address_region === "string" && detail.address_region) ||
      (locationParts.length > 1 ? locationParts.slice(1).join(", ") : "")
    ) || null;

    const pay = salaryFromDetail(detail, item, market.currency);
    const type = employmentType(typeof detail.job_type === "string" ? detail.job_type : item.job_type);
    const skillValues = Array.isArray(detail.skills) ? detail.skills : Array.isArray(item.skills)
      ? item.skills
      : typeof detail.skills === "string" ? detail.skills.split(",")
        : typeof item.skills === "string" ? item.skills.split(",") : [];
    const skills = skillValues
      .map((value) => {
        if (typeof value === "string") return value;
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const record = value as Record<string, unknown>;
          return typeof record.name === "string" ? record.name : typeof record.skill === "string" ? record.skill : "";
        }
        return "";
      })
      .map((value) => cleanText(value.slice(0, 100)))
      .filter(Boolean)
      .slice(0, 30)
      .filter((value, index, all) => all.indexOf(value) === index);

    const requirements = [
      cleanOptionalText(detail.licences, 3000),
      cleanOptionalText(detail.work_authorisation_text, 1000),
      cleanOptionalText(detail.visa_sponsorship_text, 1000),
    ].filter(Boolean).join("\n\n") || null;

    const expiresAtValue = sourceDate(detail.expires_at, new Date(now.getTime() + 30 * 86400000));
    if (detail.expires_at && expiresAtValue.getTime() <= now.getTime()) {
      skipped++;
      continue;
    }
    const expiresAt = detail.expires_at ? expiresAtValue : new Date(now.getTime() + 30 * 86400000);

    // Prefer the final enriched vacancy title; list-facet summaries can use
    // a broad or mismatched title that doesn't reflect the detailed role.
    const resolvedTradeSlug = matchTrade(title) || candidate.tradeSlug;
    const data = {
      title,
      description: `${description}\n\nData by YubHub (https://yubhub.co).`,
      companyId: null,
      externalCompanyName: employer,
      source: "YUBHUB" as const,
      externalId,
      sourceUrl: link,
      tradeId: resolvedTradeSlug ? tradeMap.get(resolvedTradeSlug) || null : null,
      country: market.country,
      region,
      city,
      salaryMin: pay.salaryMin,
      salaryMax: pay.salaryMax,
      salaryCurrency: pay.salaryCurrency,
      salaryType: pay.salaryType,
      employmentType: type,
      experience: typeof detail.experience_level === "string"
        ? detail.experience_level.slice(0, 80)
        : typeof item.experience_level === "string" ? item.experience_level.slice(0, 80) : null,
      skills,
      requirements,
      benefits: cleanOptionalText(detail.benefits, 4000),
      locationType: locationType(detail),
      applicationMethod: "URL" as const,
      applicationTarget: link,
      postedAt,
      expiresAt,
      tier: "FREE" as const,
      status: "ACTIVE" as const,
      isApprenticeship: type === "APPRENTICESHIP",
      isSeed: false as const,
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

    existingSourceUrls.set(sourceUrlKey, { source: "YUBHUB", externalId });
    readyToImport.push({ externalId, title, data });
  }

  matched = readyToImport.length;
  const countryStats: Record<string, { matched: number; imported: number; updated: number }> = Object.fromEntries(
    COUNTRIES.map(({ country }) => [country, { matched: 0, imported: 0, updated: 0 }]),
  );
  for (const candidate of readyToImport) {
    countryStats[candidate.data.country].matched++;
  }
  if (budgetReached || Date.now() >= deadline - 250) budgetReached = true;

  if (!dryRun) {
    await mapConcurrent(readyToImport, MAX_IMPORT_CONCURRENCY, async (candidate) => {
      try {
        const existing = existingYubHubIds.has(candidate.externalId);
        await db.job.upsert({
          where: { source_externalId: { source: "YUBHUB", externalId: candidate.externalId } },
          create: { ...candidate.data, slug: uniqueSlug(candidate.title) },
          update: candidate.data,
        });
        if (existing) {
          updated++;
          countryStats[candidate.data.country].updated++;
        } else {
          imported++;
          countryStats[candidate.data.country].imported++;
        }
      } catch (error) {
        errors.push(`YubHub job ${candidate.externalId.slice(0, 12)}: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
      return undefined;
    });
  } else {
    for (const candidate of readyToImport) {
      if (existingYubHubIds.has(candidate.externalId)) {
        updated++;
        countryStats[candidate.data.country].updated++;
      } else {
        imported++;
        countryStats[candidate.data.country].imported++;
      }
    }
  }

  if (budgetReached) {
    errors.push("YubHub safety budget reached; remaining country and category pages will be handled by the next scheduled run.");
  }

  return {
    dryRun,
    pageOffset,
    countryStats,
    scope: dryRun ? "source-only" : "database-import",
    sourcePages,
    budgetReached,
    fetched,
    matched,
    detailFetches,
    detailFailures,
    listDetailHits,
    publicFeedMarket: publicFeedMarket.country,
    publicFeedRequests,
    publicFeedFetched,
    publicFeedMatched,
    publicFeedRejected,
    imported,
    updated,
    skipped,
    deduplicated,
    searches,
    countries: COUNTRIES.map(({ country }) => country),
    categories: CATEGORY_FACETS,
    errors,
  };
}
