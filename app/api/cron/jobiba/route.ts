export const maxDuration = 300;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { importJobibaJobs } from "@/services/jobiba";
import { reconcileAggregatedJobFeed } from "@/services/job-feed-maintenance";

async function run(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);
    const dryRunParam = new URL(request.url).searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const result = await importJobibaJobs({ dryRun });
    let maintenance: Awaited<ReturnType<typeof reconcileAggregatedJobFeed>> | null = null;
    if (!dryRun && result.enabled) {
      try {
        maintenance = await reconcileAggregatedJobFeed();
      } catch (error) {
        console.error("jobiba_reconciliation_failed", error instanceof Error ? error.message : "Unknown error");
      }
    }
    return Response.json({ ok: true, ...result, maintenance });
  } catch (error) {
    return fail(error);
  }
}

// Scheduled GET imports only after JOBIBA_FEED_APPROVED=true.
export async function GET(request: Request) {
  return run(request, false);
}

// Manual POST defaults to a dry-run and still respects the provider approval gate.
export async function POST(request: Request) {
  return run(request, true);
}
