import { registerSchema } from "@/validation/auth";
import { registerUser } from "@/services/auth";
import { fail, ok, readBody } from "@/lib/http";
import { clientIp } from "@/lib/origin";

export async function POST(request: Request) {
  try {
    const body = await readBody(request);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the form." } }, { status: 400 });
    const result = await registerUser(parsed.data, { ip: clientIp(request), userAgent: request.headers.get("user-agent") });
    const message = result.email.sent
      ? "Verification code sent. Enter the six-digit code to activate your account."
      : result.email.reason === "send_failed"
        ? "Your account is saved, but email delivery failed. Use resend after email service is restored."
        : "Email delivery is unavailable because SMTP is not configured. Your account is saved; sign in to request a fresh verification code after email delivery is restored.";
    return ok(request, { message, reused: result.reused }, "/verify-email");
  } catch (error) { return fail(error); }
}
