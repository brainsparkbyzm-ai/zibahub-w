export const maxDuration = 60;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { runYubHubCron } from "@/services/yubhub-cron";

async function run(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);
    return await runYubHubCron(request, defaultDryRun);
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron uses GET; the scheduled import follows the daily page rotation.
export async function GET(request: Request) {
  return run(request, false);
}

// Manual POST defaults to dry-run; pass ?dryRun=false only for an authorised import.
export async function POST(request: Request) {
  return run(request, true);
}
