import { requireRole } from "@/lib/session";
import { requestRecruiterSubscription } from "@/services/billing";
import { fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function POST() {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`recruiter-subscription:${user.id}`, 3, 60 * 60 * 1000);
    const result = await requestRecruiterSubscription(user.id);
    return Response.json({
      ok: true,
      redirect: result.url,
      message: "Continue to Stripe to start your monthly recruiter membership.",
    });
  } catch (error) {
    return fail(error);
  }
}
