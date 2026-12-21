import { guestPostSchema } from "@/validation/content";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
import { fail, readBody } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { paymentsConfigured } from "@/lib/payments";
import { requestSponsoredGuestPost } from "@/services/billing";

export async function POST(request: Request) {
  try {
    await rateLimit(`guest-post:${clientIp(request)}`, 3, 60 * 60 * 1000);

    const body = await readBody(request);
    const parsed = guestPostSchema.safeParse({ ...body, sponsored: body.sponsored === "true" || body.sponsored === true });
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the submission." } }, { status: 400 });
    const user = await getCurrentUser();
    if (parsed.data.sponsored) {
      if (!user || (user.role !== "EMPLOYER" && user.role !== "ADMIN")) {
        throw new AppError(403, "employer_account_required", "Paid sponsored content requires a verified employer account. Sign in or submit this as an editorial guest post.");
      }
      if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your employer email before purchasing sponsored content.");
      if (!paymentsConfigured()) throw new AppError(503, "payments_not_configured", "Sponsored checkout opens after Stripe onboarding is completed.");
      const company = await db.company.findUnique({ where: { ownerId: user.id } });
      if (!company || company.status !== "PUBLISHED") {
        throw new AppError(403, "company_not_published", "Publish your company profile before purchasing a sponsored article placement.");
      }
    }

    const guestPost = await db.guestPost.create({
      data: {
        ...parsed.data,
        website: parsed.data.website || null,
        requestedDate: parsed.data.requestedDate ? new Date(parsed.data.requestedDate) : null,
        sponsored: Boolean(parsed.data.sponsored),
        submitterId: user?.id || null,
        status: "SUBMITTED",
      },
      select: { id: true },
    });

    if (parsed.data.sponsored && user) {
      try {
        const checkout = await requestSponsoredGuestPost(user.id, guestPost.id);
        return Response.json({
          ok: true,
          redirect: checkout.url,
          message: "Continue to secure checkout. Payment does not skip editorial review or guarantee publication.",
        });
      } catch (error) {
        await db.guestPost.update({ where: { id: guestPost.id }, data: { sponsored: false } });
        throw error;
      }
    }
    return Response.json({ ok: true, message: "Submitted for editorial review. It will not publish automatically." });
  } catch (error) {
    return fail(error);
  }
}
