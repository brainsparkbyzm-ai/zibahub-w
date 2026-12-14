import { verifyEmail, resendVerification } from "@/services/auth";
import { requireUser } from "@/lib/session";
import { fail, readBody } from "@/lib/http";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(request: Request) {
  try {
    await rateLimit(`email-verify:${clientIp(request)}`, 12, 60 * 60 * 1000);
    const body = await readBody(request);
    if (body.resend) {
      const user = await requireUser();
      const result = await resendVerification(user.id);
      const message = result.alreadyVerified
        ? "Already verified."
        : result.sent
          ? "Verification email sent."
          : process.env.NODE_ENV === "development"
            ? "Email is not configured. Development verification link: " + result.devLink
            : "Email delivery is unavailable. Please contact support.";
      return Response.json({ ok: true, message });
    }
    await verifyEmail(String(body.token || ""));
    return Response.json({ ok: true, message: "Email verified.", redirect: "/dashboard" });
  } catch (error) { return fail(error); }
}
