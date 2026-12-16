export const maxDuration = 300;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { importJoobleJobs } from "@/services/jooble";
import { reconcileAggregatedJobFeed } from "@/services/job-feed-maintenance";

async function runJoobleImport(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);

    const dryRunParam = new URL(request.url).searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const result = await importJoobleJobs({ dryRun });
    console.info("jooble_import_complete", { dryRun, imported: result.imported, updated: result.updated, skipped: result.skipped, searches: result.searches, markets: result.markets, errorCount: result.errors.length });

    let maintenance: Awaited<ReturnType<typeof reconcileAggregatedJobFeed>> | null = null;
    if (!dryRun) {
      try {
        maintenance = await reconcileAggregatedJobFeed();
        console.info("job_feed_reconciliation_complete", maintenance);
      } catch (error) {
        console.error("job_feed_reconciliation_failed", error instanceof Error ? error.message : "Unknown error");
      }
    }
    return Response.json({ ok: true, ...result, maintenance });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron sends GET. GET defaults to a real import; add ?dryRun=true to preview.
export async function GET(request: Request) {
  return runJoobleImport(request, false);
}

// Manual POST stays dry-run by default to avoid accidental imports.
export async function POST(request: Request) {
  return runJoobleImport(request, true);
}
