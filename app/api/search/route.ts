import { globalSearch } from "@/services/content";
import { hashToken } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { fail } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
    await rateLimit(`search:${hashToken(ip)}`, 40, 60 * 1000);

    const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 100);
    const result = await globalSearch(q);
    // Expose only the public fields needed to render search suggestions/results.
    // Never serialize complete Prisma records or internal source/payment metadata.
    const data = {
      jobs: result.jobs.map((job) => ({
        id: job.id,
        slug: job.slug,
        title: job.title,
        country: job.country,
        city: job.city,
        company: job.company ? { name: job.company.name, slug: job.company.slug } : null,
      })),
      trades: result.trades.map((item) => ({ id: item.id, slug: item.slug, name: item.name })),
      apprenticeships: result.apprenticeships.map((item) => ({
        id: item.id, slug: item.slug, title: item.title, country: item.country, city: item.city,
      })),
      courses: result.courses.map((item) => ({
        id: item.id, slug: item.slug, title: item.title, country: item.country, delivery: item.delivery,
      })),
      guides: result.guides.map((item) => ({ id: item.id, slug: item.slug, title: item.title, category: item.category })),
      employers: result.employers.map((item) => ({
        id: item.id, slug: item.slug, name: item.name, country: item.country, city: item.city,
      })),
    };
    return Response.json(
      { ok: true, data },
      { headers: { "Cache-Control": "public, s-maxage=20, stale-while-revalidate=90" } },
    );
  } catch (error) {
    return fail(error);
  }
}
