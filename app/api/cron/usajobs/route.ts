export const maxDuration = 60;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { importUsajobsJobs } from "@/services/usajobs";

async function run(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);
    const dryRunParam = new URL(request.url).searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    return Response.json({ ok: true, ...(await importUsajobsJobs({ dryRun })) });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron uses GET and imports when credentials are configured.
export async function GET(request: Request) {
  return run(request, false);
}

// Manual POST defaults to dry-run; add ?dryRun=false for an authorised import.
export async function POST(request: Request) {
  return run(request, true);
}
