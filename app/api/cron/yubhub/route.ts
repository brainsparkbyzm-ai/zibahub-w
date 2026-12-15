export const maxDuration = 60;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { importYubHubJobs } from "@/services/yubhub";

async function runYubHubImport(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);

    const url = new URL(request.url);
    const dryRunParam = url.searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const requestedOffset = Number(url.searchParams.get("pageOffset") ?? "0");
    const pageOffset = Number.isSafeInteger(requestedOffset) ? Math.min(500, Math.max(0, requestedOffset)) : 0;
    const result = await importYubHubJobs({ dryRun, pageOffset });
    console.info("yubhub_import_complete", { dryRun, fetched: result.fetched, matched: result.matched, imported: result.imported, updated: result.updated, skipped: result.skipped, searches: result.searches, detailFetches: result.detailFetches, detailFailures: result.detailFailures, countries: result.countries, pageOffset: result.pageOffset, countryStats: result.countryStats });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron uses GET; scheduled calls import current source-verified roles.
export async function GET(request: Request) {
  return runYubHubImport(request, false);
}

// Manual POST defaults to dry-run; pass ?dryRun=false only for a deliberate import.
export async function POST(request: Request) {
  return runYubHubImport(request, true);
}
