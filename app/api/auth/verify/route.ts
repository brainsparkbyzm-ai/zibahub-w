import { verifyEmail, verifyEmailCode, resendVerification } from "@/services/auth";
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
        ? "This email is already verified."
        : result.sent
          ? "A fresh verification code has been sent."
          : result.reason === "send_failed"
            ? "Email delivery failed. Please try again after email service is restored."
            : "Email verification service is not configured yet.";
      return Response.json({ ok: true, message });
    }
    if (typeof body.code === "string") {
      const user = await requireUser();
      const verified = await verifyEmailCode(user.id, body.code);
      return Response.json({ ok: true, message: "Email verified.", redirect: verified.role === "EMPLOYER" ? "/employer/profile?checkout=company-listing" : verified.role === "ADMIN" ? "/admin" : "/dashboard" });
    }
    const verified = await verifyEmail(String(body.token || ""));
    return Response.json({ ok: true, message: "Email verified.", redirect: verified.role === "EMPLOYER" ? "/employer/profile?checkout=company-listing" : verified.role === "ADMIN" ? "/admin" : "/dashboard" });
  } catch (error) { return fail(error); }
}
