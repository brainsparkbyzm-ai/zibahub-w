import { listJobs } from "@/services/jobs";
import { fail } from "@/lib/http";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";

const FILTER_KEYS = new Set([
  "page", "q", "country", "region", "city", "location", "company",
  "trade", "sector", "origin", "source", "employment", "experience", "salary", "posted",
  "featured", "apprenticeship",
]);

export async function GET(request: Request) {
  try {
    await rateLimit("public:jobs:list:" + clientIp(request), 120, 60 * 1000);
    const searchParams = new URL(request.url).searchParams;
    const params = Object.fromEntries(
      [...searchParams.entries()]
        .filter(([key]) => FILTER_KEYS.has(key))
        .slice(0, 25)
        .map(([key, value]) => [key, value.slice(0, key === "q" ? 120 : 80)]),
    );
    const data = await listJobs(params);
    return Response.json({ ok: true, data: { total: data.total, page: data.page, pages: data.pages, jobs: data.jobs.map((job) => ({ slug: job.slug, title: job.title, country: job.country, city: job.city })) } });
  } catch (error) { return fail(error); }
}
