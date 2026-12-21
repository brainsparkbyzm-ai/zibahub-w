import { requireRole } from "@/lib/session";
import { createRecruiterPortalSession } from "@/services/billing";
import { fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function POST() {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`recruiter-portal:${user.id}`, 5, 60 * 60 * 1000);
    const result = await createRecruiterPortalSession(user.id);
    return Response.json({ ok: true, redirect: result.url, message: "Opening your secure Stripe billing portal." });
  } catch (error) {
    return fail(error);
  }
}
