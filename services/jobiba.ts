import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { readBoundedJson } from "@/lib/bounded-response";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { sourceUrlIdentity } from "@/lib/source-url-identity";
import { uniqueSlug } from "@/lib/format";
import { JOBIBA_MARKETS, mapJobibaJob, type JobibaJob, type JobibaMappedJob, type JobibaMarket } from "@/lib/jobiba";

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_PAGES_PER_MARKET = 15;
const MAX_IMPORT_PER_MARKET = 5_000;
const MAX_IMPORT_PER_RUN = 20_000;
const MAX_IMPORT_CONCURRENCY = 8;
const RUN_BUDGET_MS = 240_000;
const MIN_FEED_INTERVAL_MS = 60 * 60 * 1000;

type JobibaFeedPage = {
  publisher?: unknown;
  publisher_url?: unknown;
  generated_at?: unknown;
  count?: unknown;
  next_url?: unknown;
  jobs?: unknown;
};

type Candidate = {
  market: JobibaMarket;
  job: JobibaMappedJob;
};

function safeNextPageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "jobiba.com" ||
      url.username ||
      url.password ||
      url.port ||
      !url.pathname.startsWith("/feed/after-") ||
      url.search ||
      url.hash
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

async function fetchJobibaPage(url: string, deadline: number): Promise<JobibaFeedPage> {
  if (Date.now() >= deadline) throw new Error("Jobiba import time budget reached.");
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "ZibaHubJobAggregator/1.0 (+https://www.zibahub.site)",
    },
    redirect: "error",
    signal: AbortSignal.timeout(Math.max(1, Math.min(8000, deadline - Date.now()))),
    cache: "no-store",
  });
  if (!response.ok) {
    const retryAfter = response.headers.get("retry-after");
    throw new Error(`Jobiba returned HTTP ${response.status}${retryAfter ? ` (Retry-After ${retryAfter})` : ""}.`);
  }
  const payload = await readBoundedJson(response, MAX_RESPONSE_BYTES, "Jobiba country feed");
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Jobiba feed did not return a JSON object.");
  }
  const page = payload as JobibaFeedPage;
  if (page.publisher !== "Jobiba" || !Array.isArray(page.jobs)) {
    throw new Error("Jobiba feed publisher or jobs array did not match the documented contract.");
  }
  return page;
}

async function saveJob(candidate: Candidate, tradeId: string | null) {
  const { job } = candidate;
  return db.job.upsert({
    where: { source_externalId: { source: "JOBIBA", externalId: job.externalId } },
    create: {
      slug: uniqueSlug(job.title),
      title: job.title,
      description: job.description,
      companyId: null,
      externalCompanyName: job.externalCompanyName,
      source: "JOBIBA",
      externalId: job.externalId,
      sourceUrl: job.sourceUrl,
      tradeId,
      country: job.country,
      region: job.region,
      city: job.city,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryCurrency: job.salaryCurrency,
      salaryType: job.salaryType,
      employmentType: job.employmentType,
      experience: null,
      skills: job.skills,
      requirements: null,
      benefits: null,
      locationType: job.locationType,
      applicationMethod: "URL",
      // Jobiba rules require this exact URL to receive the candidate directly.
      applicationTarget: job.applicationTarget,
      postedAt: job.postedAt,
      expiresAt: job.expiresAt,
      tier: "FREE",
      status: "ACTIVE",
      isApprenticeship: job.isApprenticeship,
      isSeed: false,
    },
    update: {
      title: job.title,
      description: job.description,
      externalCompanyName: job.externalCompanyName,
      sourceUrl: job.sourceUrl,
      tradeId,
      country: job.country,
      region: job.region,
      city: job.city,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryCurrency: job.salaryCurrency,
      salaryType: job.salaryType,
      employmentType: job.employmentType,
      skills: job.skills,
      locationType: job.locationType,
      applicationMethod: "URL",
      applicationTarget: job.applicationTarget,
      postedAt: job.postedAt,
      expiresAt: job.expiresAt,
      status: "ACTIVE",
    },
  });
}

export async function importJobibaJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? false;
  if (process.env.JOBIBA_FEED_APPROVED !== "true") {
    return {
      enabled: false,
      dryRun,
      imported: 0,
      updated: 0,
      skipped: 0,
      deduplicated: 0,
      requests: 0,
      pages: 0,
      markets: [],
      missingConfiguration: ["JOBIBA_FEED_APPROVED"],
      errors: [],
      message: "Jobiba feeds are locked until the provider approves ZibaHub for full-page job-site access.",
    };
  }

  const startedAt = Date.now();
  const deadline = startedAt + RUN_BUDGET_MS;
  const errors: string[] = [];
  const candidates: Candidate[] = [];
  const seenValidIdsByCountry = new Map<string, Set<string>>();
  const completedMarkets: string[] = [];
  const skippedMarkets: string[] = [];
  const marketResults: Array<Record<string, string | number | boolean>> = [];
  let requests = 0;
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let deduplicated = 0;
  let pagesRead = 0;

  const trades = await db.trade.findMany({
    where: { slug: { in: ["electrician","hvac","plumber","welder","construction","carpenter","mechanic","roofer","heavy-equipment","industrial-maintenance"] } },
    select: { id: true, slug: true },
  });
  const tradeMap = new Map(trades.map((trade) => [trade.slug, trade.id]));

  for (const market of JOBIBA_MARKETS) {
    if (Date.now() >= deadline || candidates.length >= MAX_IMPORT_PER_RUN) {
      errors.push("Run budget reached; remaining Jobiba markets will be handled by the next scheduled import.");
      break;
    }

    const settingKey = `jobiba_feed_last_attempt_${market.code}`;
    const lastAttempt = await db.siteSetting.findUnique({ where: { key: settingKey }, select: { updatedAt: true } });
    if (lastAttempt && Date.now() - lastAttempt.updatedAt.getTime() < MIN_FEED_INTERVAL_MS) {
      skippedMarkets.push(market.country);
      marketResults.push({ country: market.country, status: "SKIPPED", reason: "Feed has already been read within the last hour." });
      continue;
    }

    // Persist the attempt before the request, including dry runs, so manual
    // tests cannot accidentally violate Jobiba's one-read-per-hour rule.
    await db.siteSetting.upsert({
      where: { key: settingKey },
      create: { key: settingKey, value: { requestedBy: "zibahub", dryRun } },
      update: { value: { requestedBy: "zibahub", dryRun } },
    });

    let nextUrl: string | null = `https://jobiba.com/feeds/${market.code}/feed.json`;
    let pagesForMarket = 0;
    let completed = false;
    const marketValidIds = new Set<string>();
    const marketCandidateStart = candidates.length;

    try {
      while (nextUrl && pagesForMarket < MAX_PAGES_PER_MARKET && Date.now() < deadline && candidates.length < MAX_IMPORT_PER_RUN) {
        const pageUrl = nextUrl;
        const page = await fetchJobibaPage(pageUrl, deadline);
        requests++;
        pagesRead++;
        pagesForMarket++;

        for (const rawJob of page.jobs as JobibaJob[]) {
          const mapped = mapJobibaJob(rawJob, market);
          if (!mapped) {
            skipped++;
            continue;
          }
          marketValidIds.add(mapped.externalId);
          if (candidates.length >= MAX_IMPORT_PER_MARKET || candidates.length - marketCandidateStart >= MAX_IMPORT_PER_MARKET) {
            skipped++;
            continue;
          }
          candidates.push({ market, job: mapped });
        }

        if (page.next_url == null || page.next_url === "") {
          nextUrl = null;
          completed = true;
        } else {
          nextUrl = safeNextPageUrl(page.next_url);
          if (!nextUrl) throw new Error("Jobiba returned an unsafe or undocumented next-page URL.");
        }
      }

      if (!nextUrl) completed = true;
      if (!completed && pagesForMarket >= MAX_PAGES_PER_MARKET) {
        errors.push(`Jobiba ${market.country}: reached the ${MAX_PAGES_PER_MARKET}-page safety cap; missing jobs were not expired.`);
      }
      seenValidIdsByCountry.set(market.country, marketValidIds);
      if (completed) completedMarkets.push(market.country);
      marketResults.push({
        country: market.country,
        status: completed ? "COMPLETE" : "PARTIAL",
        pages: pagesForMarket,
        validated: marketValidIds.size,
      });
    } catch (error) {
      errors.push(`Jobiba ${market.country}: ${error instanceof Error ? error.message : "Unknown error"}`);
      marketResults.push({ country: market.country, status: "ERROR", pages: pagesForMarket });
    }
  }

  if (!candidates.length) {
    return {
      enabled: true, dryRun, imported, updated, skipped, deduplicated, requests, pages: pagesRead,
      markets: completedMarkets, skippedMarkets, marketResults, errors,
    };
  }

  const now = new Date();
  const existingJobs = await db.job.findMany({
    where: {
      source: { in: ["JOOBLE", "YUBHUB", "USAJOBS", "JOBIBA"] },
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
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
  });

  const existingJobibaIds = new Set(existingJobs
    .filter((job) => job.source === "JOBIBA")
    .map((job) => job.externalId)
    .filter((id): id is string => Boolean(id)));
  const sourceUrls = new Map<string, { source: string; externalId: string }>();
  const preferredByFingerprint = new Map<string, { source: string; externalId: string }>();
  for (const job of existingJobs) {
    if (!job.source || !job.externalId) continue;
    const urlIdentity = sourceUrlIdentity(job.sourceUrl);
    if (urlIdentity && !sourceUrls.has(urlIdentity)) {
      sourceUrls.set(urlIdentity, { source: job.source, externalId: job.externalId });
    }
    const fingerprint = jobFingerprint(job);
    if (fingerprint && !preferredByFingerprint.has(fingerprint)) {
      preferredByFingerprint.set(fingerprint, { source: job.source, externalId: job.externalId });
    }
  }

  const seenCandidates = new Set<string>();
  const planned: Candidate[] = [];
  for (const candidate of candidates) {
    const { job } = candidate;
    if (seenCandidates.has(job.externalId)) {
      skipped++;
      continue;
    }
    seenCandidates.add(job.externalId);
    const existing = existingJobibaIds.has(job.externalId);
    const urlIdentity = sourceUrlIdentity(job.sourceUrl);
    if (!urlIdentity) {
      skipped++;
      continue;
    }
    const urlMatch = sourceUrls.get(urlIdentity);
    if (urlMatch && !(urlMatch.source === "JOBIBA" && urlMatch.externalId === job.externalId)) {
      deduplicated++;
      skipped++;
      continue;
    }
    const fingerprint = jobFingerprint(job);
    const preferred = fingerprint ? preferredByFingerprint.get(fingerprint) : undefined;
    if (fingerprint && preferred && !(preferred.source === "JOBIBA" && preferred.externalId === job.externalId)) {
      deduplicated++;
      skipped++;
      continue;
    }
    if (fingerprint && !preferred) {
      preferredByFingerprint.set(fingerprint, { source: "JOBIBA", externalId: job.externalId });
    }
    sourceUrls.set(urlIdentity, { source: "JOBIBA", externalId: job.externalId });
    planned.push(candidate);
    if (dryRun) {
      if (existing) updated++;
      else imported++;
    }
  }

  if (!dryRun) {
    const writeResults = await mapConcurrent(planned, MAX_IMPORT_CONCURRENCY, async (candidate) => {
      try {
        await saveJob(candidate, tradeMap.get(candidate.job.tradeSlug) || null);
        return { ok: true as const, externalId: candidate.job.externalId };
      } catch (error) {
        errors.push(`Jobiba job ${candidate.job.externalId.slice(0, 12)}: ${error instanceof Error ? error.message : "Unknown error"}`);
        return { ok: false as const, externalId: candidate.job.externalId };
      }
    });
    const succeeded = new Set(writeResults.filter((result) => result.ok).map((result) => result.externalId));
    imported = planned.filter((candidate) => !existingJobibaIds.has(candidate.job.externalId) && succeeded.has(candidate.job.externalId)).length;
    updated = planned.filter((candidate) => existingJobibaIds.has(candidate.job.externalId) && succeeded.has(candidate.job.externalId)).length;

    // Only fully read feeds may expire missing records. A page cap or upstream
    // error must never make the unvisited tail look closed.
    for (const country of completedMarkets) {
      const keepIds = [...(seenValidIdsByCountry.get(country) || new Set<string>())];
      const expired = await db.job.updateMany({
        where: {
          source: "JOBIBA",
          country,
          isSeed: false,
          status: "ACTIVE",
          externalId: { notIn: keepIds },
        },
        data: { status: "EXPIRED" },
      });
      if (expired.count) marketResults.push({ country, expired: expired.count });
    }
  }

  console.info("jobiba_import_complete", {
    approved: true,
    dryRun,
    imported,
    updated,
    skipped,
    deduplicated,
    requests,
    pages: pagesRead,
    marketsCompleted: completedMarkets.length,
    errorCount: errors.length,
  });

  return {
    enabled: true,
    dryRun,
    imported,
    updated,
    skipped,
    deduplicated,
    requests,
    pages: pagesRead,
    markets: completedMarkets,
    skippedMarkets,
    marketResults,
    errors,
  };
}
