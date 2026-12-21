import { requireRole } from "@/lib/session";
import { requestCompanyListing, requestJobUpgrade } from "@/services/billing";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`billing-checkout:${user.id}`, 5, 10 * 60 * 1000);
    const body = await readBody(request);
    const product = String(body.product || body.tier || "");
    const result = product === "COMPANY_LISTING"
      ? await requestCompanyListing(user.id)
      : product === "FEATURED" || product === "PREMIUM"
        ? await requestJobUpgrade(user.id, typeof body.jobId === "string" ? body.jobId.trim() : "", product)
        : null;
    if (!result) throw new AppError(400, "invalid_product", "Choose a company listing, Featured or Premium option.");
    if ("creditApplied" in result && result.creditApplied) {
      return Response.json({ ok: true, message: "One recruiter membership Featured credit was applied to this job." });
    }
    return Response.json({ ok: true, redirect: result.url, message: "Secure checkout created. Publishing happens automatically after Stripe confirms payment." });
  } catch (error) { return fail(error); }
}
