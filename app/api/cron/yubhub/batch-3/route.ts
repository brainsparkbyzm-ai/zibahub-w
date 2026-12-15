export const maxDuration = 60;

import { runYubHubCron } from "@/services/yubhub-cron";

export async function GET(request: Request) {
  return runYubHubCron(request, false, 3);
}
