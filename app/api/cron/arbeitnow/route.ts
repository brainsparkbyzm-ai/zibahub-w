export const maxDuration = 300;

import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { importArbeitnowJobs } from "@/services/arbeitnow";

async function runImport(request: Request, defaultDryRun: boolean) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new AppError(503, "cron_not_configured", "CRON_SECRET is not configured.");
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
      throw new AppError(401, "unauthorized", "Invalid cron secret.");
    }
    const dryRunParam = new URL(request.url).searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const result = await importArbeitnowJobs({ dryRun });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return fail(error);
  }
}

// Scheduled GET imports current verified listings. Manual POST previews by default.
export async function GET(request: Request) {
  return runImport(request, false);
}

export async function POST(request: Request) {
  return runImport(request, true);
}
