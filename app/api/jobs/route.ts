import { listJobs } from "@/services/jobs";
import { fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/origin";

const FILTER_KEYS = [
  "page", "country", "region", "city", "trade", "sector", "company",
  "employment", "location", "experience", "apprenticeship", "featured",
  "salary", "posted", "q",
] as const;

export async function GET(request: Request) {
  try {
    await rateLimit(`jobs:list:${clientIp(request)}`, 120, 60 * 1000);

    const search = new URL(request.url).searchParams;
    const params: Record<string, string> = {};
    for (const key of FILTER_KEYS) {
      const value = search.get(key);
      if (value !== null) params[key] = value.trim().slice(0, key === "q" ? 100 : 80);
    }

    const data = await listJobs(params);
    return Response.json(
      {
        ok: true,
        data: {
          total: data.total,
          page: data.page,
          pages: data.pages,
          jobs: data.jobs.map((job) => ({
            slug: job.slug,
            title: job.title,
            country: job.country,
            city: job.city,
          })),
        },
      },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } },
    );
  } catch (error) {
    return fail(error);
  }
}
