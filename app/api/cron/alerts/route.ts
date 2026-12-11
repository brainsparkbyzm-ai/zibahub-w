export const maxDuration = 300;

import { runDigest } from "@/services/alerts";
import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";

async function runAlertsDigest(request: Request) {
  try {
    requireCronAuthorization(request);
    const frequency = new URL(request.url).searchParams.get("frequency") === "WEEKLY" ? "WEEKLY" : "DAILY";
    const result = await runDigest(frequency);
    return Response.json({ ok: true, ...result, emailConfigured: result.email.configured });
  } catch (error) {
    return fail(error);
  }
}

// Vercel Cron invokes GET; POST remains available for authenticated manual runs.
export async function GET(request: Request) {
  return runAlertsDigest(request);
}

export async function POST(request: Request) {
  return runAlertsDigest(request);
}
