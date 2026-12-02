export const maxDuration = 300;

import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { importYubHubJobs } from "@/services/yubhub";

async function runYubHubImport(request: Request, defaultDryRun: boolean) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new AppError(503, "cron_not_configured", "CRON_SECRET is not configured.");
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
      throw new AppError(401, "unauthorized", "Invalid cron secret.");
    }

    const dryRunParam = new URL(request.url).searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const result = await importYubHubJobs({ dryRun });
    console.info("yubhub_import_complete", { dryRun, ...result });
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
