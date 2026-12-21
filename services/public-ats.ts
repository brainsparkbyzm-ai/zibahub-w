import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { readBoundedJson } from "@/lib/bounded-response";
import { parseImportedSalary } from "@/lib/salary";
import { jobFingerprint } from "@/lib/job-fingerprint";
import { sourceUrlIdentity } from "@/lib/source-url-identity";
import { matchYubHubSectorTitle } from "@/lib/yubhub-sector";
import { hasMinimumImportedJobDescription, isLikelyServiceRequestTitle, normalizeEmployerName } from "@/lib/job-quality";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";
import { parsePublicAtsBoardConfig, parsePublicAtsResponse, publicAtsCurrency, type PublicAtsBoard, type PublicAtsJob } from "@/lib/public-ats";

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const MAX_BOARDS_PER_RUN = 40;
const MAX_IMPORTS_PER_RUN = 1_500;
const RUN_BUDGET_MS = 240_000;
const FETCH_CONCURRENCY = 4;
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
function tradeSlug(title: string): string | null {
  const matches = Object.entries(TRADE_TITLE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}
function url(board: PublicAtsBoard): URL {
  if (board.provider === "greenhouse") {
    const target = new URL(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board.board)}/jobs`);
    target.searchParams.set("content", "true"); return target;
  }
  if (board.provider === "lever") {
    const host = board.region === "eu" ? "api.eu.lever.co" : "api.lever.co";
    const target = new URL(`https://${host}/v0/postings/${encodeURIComponent(board.board)}`);
    target.searchParams.set("mode", "json"); target.searchParams.set("limit", "500"); return target;
  }
  const target = new URL(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board.board)}`);
  target.searchParams.set("includeCompensation", "true"); return target;
}
async function reserve(provider: PublicAtsBoard["provider"]): Promise<boolean> {
  try { await rateLimit(`provider:public-ats:${provider}`, 20, 60_000); return true; }
  catch (error) { if (error instanceof AppError && error.status === 429) return false; throw error; }
}
async function fetchBoard(board: PublicAtsBoard, deadline: number) {
  const remaining = deadline - Date.now();
  if (remaining < 250 || !await reserve(board.provider)) {
    return { board, jobs: [] as PublicAtsJob[], fetched: 0, rejected: 0, error: "Run budget or provider rate limit reached." };
  }
  try {
    const response = await fetch(url(board), {
      headers: { Accept: "application/json", "User-Agent": "ZibaHub Employer Job Board Importer (https://www.zibahub.site)" },
      signal: AbortSignal.timeout(Math.max(1, Math.min(15_000, remaining - 100))),
      cache: "no-store",
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return { board, jobs: [] as PublicAtsJob[], fetched: 0, rejected: 0, error: `${board.provider} ${board.board}: HTTP ${response.status}` };
    }
    const payload = await readBoundedJson(response, MAX_RESPONSE_BYTES, "Public employer ATS board");
    return { board, ...parsePublicAtsResponse(board, payload), error: null as string | null };
  } catch (error) {
    return { board, jobs: [] as PublicAtsJob[], fetched: 0, rejected: 0, error: `${board.provider} ${board.board}: ${error instanceof Error ? error.message : "Unknown upstream error"}` };
  }
}
async function concurrent<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length); let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    while (true) { const index = cursor++; if (index >= items.length) return; results[index] = await worker(items[index]); }
  }));
  return results;
}
function salaryValue(job: PublicAtsJob): string | undefined {
  return job.salaryText?.replace(/per-year-salary/gi, "per year").replace(/per-hour-salary/gi, "per hour").replace(/per-day-salary/gi, "per day") || undefined;
}
function stableId(board: PublicAtsBoard, job: PublicAtsJob): string {
  return createHash("sha256").update(`${board.provider}|${board.board}|${job.id}`).digest("hex");
}

export async function importPublicAtsJobs(options: { dryRun?: boolean } = {}) {
  const dryRun = options.dryRun ?? true;
  const config = parsePublicAtsBoardConfig(process.env.PUBLIC_ATS_JOB_BOARDS);
  const errors = [...config.errors];
  const boards = config.boards.slice(0, MAX_BOARDS_PER_RUN);
  const deadline = Date.now() + RUN_BUDGET_MS;
  let fetched = 0, rejected = 0, matched = 0, imported = 0, updated = 0, skipped = 0, deduplicated = 0;
  if (config.boards.length > MAX_BOARDS_PER_RUN) errors.push(`Only the first ${MAX_BOARDS_PER_RUN} authorized boards will run in this batch.`);
  if (!boards.length) return { dryRun, configuredBoards: 0, attemptedBoards: 0, fetched, matched, imported, updated, skipped, deduplicated, rejected, errors };

  let tradeMap: Map<string, string>;
  try {
    const rows = await db.trade.findMany({ where: { slug: { in: Object.keys(TRADE_TITLE_RULES) } }, select: { id: true, slug: true } });
    tradeMap = new Map(rows.map((row) => [row.slug, row.id]));
  } catch (error) {
    return { dryRun, configuredBoards: boards.length, attemptedBoards: 0, fetched, matched, imported, updated, skipped, deduplicated, rejected,
      errors: [...errors, `Trade lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`] };
  }
  const results = await concurrent(boards, FETCH_CONCURRENCY, (board) =>
    Date.now() >= deadline
      ? Promise.resolve({ board, jobs: [] as PublicAtsJob[], fetched: 0, rejected: 0, error: "Run budget reached." })
      : fetchBoard(board, deadline));
  for (const result of results) {
    fetched += result.fetched; rejected += result.rejected;
    if (result.error) errors.push(result.error);
  }

  const candidates: Array<{ job: PublicAtsJob; id: string; data: Record<string, unknown> }> = [];
  const seenUrls = new Set<string>();
  for (const result of results) for (const job of result.jobs) {
    if (candidates.length >= MAX_IMPORTS_PER_RUN) { skipped++; continue; }
    const employer = normalizeEmployerName(job.company);
    if (!employer || isLikelyServiceRequestTitle(job.title) || !hasMinimumImportedJobDescription(job.description)) { rejected++; continue; }
    const slug = tradeSlug(job.title);
    const sector = slug ? null : matchYubHubSectorTitle(job.title, "country");
    if (!slug && !sector) { rejected++; continue; }
    if (slug && !tradeMap.has(slug)) { rejected++; errors.push(`Trade missing from database: ${slug}`); continue; }
    const identity = sourceUrlIdentity(job.sourceUrl);
    if (!identity || seenUrls.has(identity)) { deduplicated++; skipped++; continue; }
    seenUrls.add(identity);
    const id = stableId(result.board, job);
    const salary = parseImportedSalary(salaryValue(job), publicAtsCurrency(job.country));
    const data: Record<string, unknown> = {
      title: job.title, description: job.description, companyId: null, externalCompanyName: employer,
      source: "PARTNER", externalId: id, sourceUrl: job.sourceUrl,
      tradeId: slug ? tradeMap.get(slug) ?? null : null, country: job.country, region: job.region, city: job.city,
      salaryMin: salary.salaryMin, salaryMax: salary.salaryMax, salaryCurrency: salary.salaryCurrency, salaryType: salary.salaryType,
      employmentType: job.employmentType, experience: null, skills: [], requirements: null, benefits: null,
      locationType: job.locationType, applicationMethod: "URL", applicationTarget: job.applyUrl,
      postedAt: job.postedAt, expiresAt: job.expiresAt, tier: "FREE", status: "ACTIVE",
      isApprenticeship: job.employmentType === "APPRENTICESHIP", isSeed: false,
    };
    candidates.push({ job, id, data });
    matched++;
  }
  if (!candidates.length) return { dryRun, configuredBoards: boards.length, attemptedBoards: results.length, fetched, matched, imported, updated, skipped, deduplicated, rejected, errors };

  let existing;
  try {
    existing = await db.job.findMany({
      where: { source: { in: ["JOOBLE", "YUBHUB", "PARTNER"] }, isSeed: false, status: "ACTIVE",
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      select: { source: true, externalId: true, sourceUrl: true, title: true, externalCompanyName: true, country: true,
        region: true, city: true, postedAt: true, description: true },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
  } catch (error) {
    return { dryRun, configuredBoards: boards.length, attemptedBoards: results.length, fetched, matched, imported, updated, skipped, deduplicated,
      rejected: rejected + candidates.length, errors: [...errors, `Existing-job lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`] };
  }
  const ids = new Set(existing.filter((job) => job.source === "PARTNER").map((job) => job.externalId).filter((id): id is string => Boolean(id)));
  const urls = new Set(existing.map((job) => sourceUrlIdentity(job.sourceUrl)).filter((url): url is string => Boolean(url)));
  const fingerprints = new Map<string, { source: string; externalId: string }>();
  for (const job of existing) {
    if (!job.source || !job.externalId) continue;
    const fingerprint = jobFingerprint(job);
    if (fingerprint && !fingerprints.has(fingerprint)) fingerprints.set(fingerprint, { source: job.source, externalId: job.externalId });
  }
  const writeQueue: Array<{ candidate: (typeof candidates)[number]; current: boolean }> = [];
  for (const candidate of candidates) {
    const current = ids.has(candidate.id);
    const urlKey = sourceUrlIdentity(candidate.job.sourceUrl);
    const fingerprint = jobFingerprint(candidate.data as Parameters<typeof jobFingerprint>[0]);
    const preferred = fingerprint ? fingerprints.get(fingerprint) : undefined;
    if (!current && ((urlKey && urls.has(urlKey)) || (fingerprint && preferred))) { deduplicated++; skipped++; continue; }
    if (fingerprint && !preferred) fingerprints.set(fingerprint, { source: "PARTNER", externalId: candidate.id });
    if (urlKey) urls.add(urlKey);
    ids.add(candidate.id);
    if (dryRun) { if (current) updated++; else imported++; continue; }
    writeQueue.push({ candidate, current });
  }
  const writes = await concurrent(writeQueue, 8, async ({ candidate, current }) => {
    try {
      await db.job.upsert({
        where: { source_externalId: { source: "PARTNER", externalId: candidate.id } },
        create: { ...candidate.data, slug: uniqueSlug(candidate.job.title) } as never,
        update: candidate.data as never,
      });
      return { current, error: null as string | null };
    } catch (error) {
      return { current, error: `Public ATS job ${candidate.id.slice(0, 12)}: ${error instanceof Error ? error.message : "Database write failed"}` };
    }
  });
  for (const result of writes) {
    if (result.error) { errors.push(result.error); skipped++; }
    else if (result.current) updated++;
    else imported++;
  }
  return { dryRun, configuredBoards: boards.length, attemptedBoards: results.length, fetched, matched, imported, updated, skipped, deduplicated, rejected, errors };
}
