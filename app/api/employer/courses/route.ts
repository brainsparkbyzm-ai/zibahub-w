import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, ok, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getEmployerMarketPricing } from "@/lib/employer-pricing";
import { employerMarketCountries } from "@/lib/employer-pricing";
import { uniqueSlug } from "@/lib/format";
import { z } from "zod";

const courseSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().min(80).max(10000),
  country: z.enum(employerMarketCountries),
  city: z.string().trim().max(100).optional(),
  delivery: z.enum(["Online", "In person", "Hybrid"]),
  duration: z.string().trim().max(100).optional(),
  price: z.preprocess(
    (value) => value === "" || value === null || value === undefined ? undefined : Number(value),
    z.number().finite().min(0).max(1_000_000).optional(),
  ),
  tradeId: z.string().optional(),
  certification: z.string().trim().max(160).optional(),
  url: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before submitting training courses.");
    await rateLimit(`employer:course-create:${user.id}`, 10, 60 * 60 * 1000);
    const company = await db.company.findUnique({ where: { ownerId: user.id } });
    if (!company || company.status !== "PUBLISHED") {
      throw new AppError(403, "company_not_published", "Publish your employer profile before submitting a training course.");
    }

    const parsed = courseSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the course details." } }, { status: 400 });
    }
    const data = parsed.data;
    if (data.url) {
      try {
        const target = new URL(data.url);
        if (target.protocol !== "https:" || target.username || target.password) throw new Error("unsafe_url");
      } catch {
        throw new AppError(400, "invalid_course_url", "Course URLs must be valid HTTPS links.");
      }
    }
    if (data.tradeId) {
      const trade = await db.trade.findFirst({ where: { id: data.tradeId, status: "PUBLISHED" }, select: { id: true } });
      if (!trade) throw new AppError(400, "invalid_trade", "Choose a published trade category.");
    }

    const pricing = getEmployerMarketPricing(data.country);
    const course = await db.course.create({
      data: {
        slug: uniqueSlug(data.title),
        title: data.title,
        description: data.description,
        companyId: company.id,
        country: data.country,
        city: data.city || company.city,
        delivery: data.delivery,
        duration: data.duration || null,
        priceCents: data.price == null ? null : Math.round(data.price * 100),
        currency: pricing.currency,
        tradeId: data.tradeId || null,
        certification: data.certification || null,
        url: data.url || null,
        status: "PENDING",
        isSeed: false,
      },
      select: { id: true, title: true, status: true },
    });

    return ok(request, {
      message: "Training course submitted for moderation. It will appear publicly after approval.",
      course,
    }, "/employer/training");
  } catch (error) {
    return fail(error);
  }
}
