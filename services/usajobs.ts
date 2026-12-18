import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { readBoundedJson } from "@/lib/bounded-response";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { sourceUrlIdentity } from "@/lib/source-url-identity";
import { mapUsajobsJob, type UsajobsMappedJob } from "@/lib/usajobs";

const SEARCHES = [
  { tradeSlug: "electrician", title: "Electrician" },
  { tradeSlug: "hvac", title: "HVAC" },
  { tradeSlug: "plumber", title: "Plumber" },
  { tradeSlug: "welder", title: "Welder" },
  { tradeSlug: "construction", title: "Construction Worker" },
  { tradeSlug: "carpenter", title: "Carpenter" },
  { tradeSlug: "mechanic", title: "Mechanic" },
  { tradeSlug: "roofer", title: "Roofer" },
  { tradeSlug: "heavy-equipment", title: "Equipment Operator" },
  { tradeSlug: "industrial-maintenance", title: "Maintenance Mechanic" },
] as const;

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const RESULTS_PER_PAGE = 100;
const RUN_BUDGET_MS = 45_000;

export async function importUsajobsJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? false;
  const apiKey = process.env.USAJOBS_API_KEY;
  const userAgent = process.env.USAJOBS_USER_AGENT_EMAIL;
  if (!apiKey || !userAgent) {
    return {
      enabled: false, dryRun, imported: 0, updated: 0, skipped: 0, deduplicated: 0, searches: 0,
      message: "USAJOBS integration is ready but requires USAJOBS_API_KEY and USAJOBS_USER_AGENT_EMAIL.",
      missingConfiguration: [!apiKey ? "USAJOBS_API_KEY" : null, !userAgent ? "USAJOBS_USER_AGENT_EMAIL" : null].filter(Boolean),
      errors: [],
    };
  }

  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let deduplicated = 0;
  let searches = 0;
  const errors: string[] = [];
  const deadline = Date.now() + RUN_BUDGET_MS;
  const candidates: UsajobsMappedJob[] = [];
  const seenIds = new Set<string>();
  const tradeRows = await db.trade.findMany({
    where: { slug: { in: SEARCHES.map((search) => search.tradeSlug) } },
    select: { id: true, slug: true },
  });
  const tradeMap = new Map(tradeRows.map((trade) => [trade.slug, trade.id]));

  for (const search of SEARCHES) {
    if (Date.now() >= deadline) {
      errors.push("USAJOBS request budget reached; remaining trade searches will run on the next scheduled import.");
      break;
    }
    if (!tradeMap.has(search.tradeSlug)) {
      errors.push(`Trade not found in ZibaHub taxonomy: ${search.tradeSlug}`);
      continue;
    }

    try {
      const url = new URL("https://data.usajobs.gov/api/search");
      url.searchParams.set("PositionTitle", search.title);
      url.searchParams.set("DatePosted", "30");
      url.searchParams.set("WhoMayApply", "Public");
      url.searchParams.set("Fields", "Full");
      url.searchParams.set("ResultsPerPage", String(RESULTS_PER_PAGE));
      url.searchParams.set("Page", "1");
      url.searchParams.set("SortField", "openingdate");
      url.searchParams.set("SortDirection", "desc");
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": userAgent,
          "Authorization-Key": apiKey,
        },
        signal: AbortSignal.timeout(Math.max(1, Math.min(5000, deadline - Date.now()))),
        cache: "no-store",
      });
      searches++;
      if (!response.ok) {
        errors.push(`USAJOBS ${search.tradeSlug}: HTTP ${response.status}`);
        continue;
      }
      const payloadValue = await readBoundedJson(response, MAX_RESPONSE_BYTES, "USAJOBS API");
      const payload = payloadValue && typeof payloadValue === "object" && !Array.isArray(payloadValue)
        ? payloadValue as { SearchResult?: { SearchResultItems?: unknown } }
        : null;
      const rawItems = payload?.SearchResult?.SearchResultItems;
      if (!Array.isArray(rawItems)) {
        errors.push(`USAJOBS ${search.tradeSlug}: response did not contain SearchResultItems.`);
        continue;
      }
      for (const item of rawItems) {
        if (Date.now() >= deadline) break;
        const mapped = mapUsajobsJob(item);
        if (!mapped || mapped.tradeSlug !== search.tradeSlug || seenIds.has(mapped.externalId)) {
          skipped++;
          continue;
        }
        seenIds.add(mapped.externalId);
        candidates.push(mapped);
      }
    } catch (error) {
      errors.push(`USAJOBS ${search.tradeSlug}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  if (!candidates.length) {
    return { enabled: true, dryRun, imported, updated, skipped, deduplicated, searches, matched: 0, errors };
  }

  const existingJobs = await db.job.findMany({
    where: {
      source: { in: ["JOOBLE", "YUBHUB", "USAJOBS"] },
      isSeed: false, status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: { source: true, externalId: true, title: true, externalCompanyName: true, country: true, region: true, city: true, description: true, sourceUrl: true },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
  });
  const existingUsajobsIds = new Set(existingJobs.filter((job) => job.source === "USAJOBS").map((job) => job.externalId).filter((id): id is string => Boolean(id)));
  const sourceUrls = new Map<string, { source: string; externalId: string }>();
  const preferredByFingerprint = new Map<string, { source: string; externalId: string }>();
  for (const job of existingJobs) {
    if (!job.source || !job.externalId) continue;
    const urlKey = sourceUrlIdentity(job.sourceUrl);
    if (urlKey && !sourceUrls.has(urlKey)) sourceUrls.set(urlKey, { source: job.source, externalId: job.externalId });
    const fingerprint = jobFingerprint(job);
    if (fingerprint && !preferredByFingerprint.has(fingerprint)) {
      preferredByFingerprint.set(fingerprint, { source: job.source, externalId: job.externalId });
    }
  }

  for (const candidate of candidates) {
    const existingId = existingUsajobsIds.has(candidate.externalId);
    const sourceUrlKey = sourceUrlIdentity(candidate.sourceUrl);
    if (!sourceUrlKey) { skipped++; continue; }
    const existingSource = sourceUrls.get(sourceUrlKey);
    if (existingSource && !(existingSource.source === "USAJOBS" && existingSource.externalId === candidate.externalId)) {
      deduplicated++; skipped++; continue;
    }
    const fingerprint = jobFingerprint(candidate);
    const preferred = fingerprint ? preferredByFingerprint.get(fingerprint) : undefined;
    if (fingerprint && preferred && !(preferred.source === "USAJOBS" && preferred.externalId === candidate.externalId)) {
      deduplicated++; skipped++; continue;
    }
    if (fingerprint && !preferred) preferredByFingerprint.set(fingerprint, { source: "USAJOBS", externalId: candidate.externalId });
    sourceUrls.set(sourceUrlKey, { source: "USAJOBS", externalId: candidate.externalId });

    if (dryRun) {
      if (existingId) updated++; else imported++;
      continue;
    }
    try {
      const saved = await db.job.upsert({
        where: { source_externalId: { source: "USAJOBS", externalId: candidate.externalId } },
        create: {
          slug: uniqueSlug(candidate.title), title: candidate.title, description: candidate.description,
          companyId: null, externalCompanyName: candidate.externalCompanyName, source: "USAJOBS",
          externalId: candidate.externalId, sourceUrl: candidate.sourceUrl, tradeId: tradeMap.get(candidate.tradeSlug) || null,
          country: candidate.country, region: candidate.region, city: candidate.city,
          salaryMin: candidate.salaryMin, salaryMax: candidate.salaryMax, salaryCurrency: candidate.salaryCurrency,
          salaryType: candidate.salaryType, employmentType: candidate.employmentType, experience: null,
          skills: [], requirements: candidate.requirements, benefits: candidate.benefits,
          locationType: candidate.locationType, applicationMethod: "URL", applicationTarget: candidate.applicationTarget,
          postedAt: candidate.postedAt, expiresAt: candidate.expiresAt, tier: "FREE", status: "ACTIVE",
          isApprenticeship: candidate.isApprenticeship, isSeed: false,
        },
        update: {
          title: candidate.title, description: candidate.description, externalCompanyName: candidate.externalCompanyName,
          sourceUrl: candidate.sourceUrl, tradeId: tradeMap.get(candidate.tradeSlug) || null,
          country: candidate.country, region: candidate.region, city: candidate.city,
          salaryMin: candidate.salaryMin, salaryMax: candidate.salaryMax, salaryCurrency: candidate.salaryCurrency,
          salaryType: candidate.salaryType, employmentType: candidate.employmentType, requirements: candidate.requirements,
          benefits: candidate.benefits, locationType: candidate.locationType, applicationTarget: candidate.applicationTarget,
          postedAt: candidate.postedAt, expiresAt: candidate.expiresAt, status: "ACTIVE",
          isApprenticeship: candidate.isApprenticeship,
        },
      });
      // Government-source jobs are not partner-shareable unless a separate rights review approves them.
      await db.jobSyndicationConsent.deleteMany({ where: { jobId: saved.id } });
      if (existingId) updated++; else imported++;
    } catch (error) {
      errors.push(`USAJOBS job ${candidate.externalId.slice(0, 12)}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  console.info("usajobs_import_complete", { dryRun, imported, updated, skipped, deduplicated, searches, matched: candidates.length, errorCount: errors.length });
  return { enabled: true, dryRun, imported, updated, skipped, deduplicated, searches, matched: candidates.length, errors };
}
