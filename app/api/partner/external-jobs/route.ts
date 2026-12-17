import { partnerJobsResponse } from "@/services/partner-jobs";

export async function GET(request: Request) {
  return partnerJobsResponse(request, "external");
}
