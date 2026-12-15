export const maxDuration = 60;

import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";
import { runYubHubCron } from "@/services/yubhub-cron";

export async function GET(request: Request) {
  try {
    requireCronAuthorization(request);
    return await runYubHubCron(request, false, 1);
  } catch (error) {
    return fail(error);
  }
}
