export const maxDuration = 60;

import { runYubHubCron } from "@/services/yubhub-cron";

// Vercel Cron uses GET; the scheduled import follows the daily page rotation.
export async function GET(request: Request) {
  return runYubHubCron(request, false);
}

// Manual POST defaults to dry-run; pass ?dryRun=false only for an authorised import.
export async function POST(request: Request) {
  return runYubHubCron(request, true);
}
