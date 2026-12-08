import { emailConfig, sendTransactionalEmail } from "@/lib/email";
import { fail, readBody } from "@/lib/http";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireRole } from "@/lib/session";

const privateHeaders = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const startedAt = performance.now();
    try {
      await db.$queryRaw`SELECT 1`;
      return Response.json(
        {
          ok: true,
          database: { ok: true, latencyMs: Number((performance.now() - startedAt).toFixed(1)) },
          email: { configured: emailConfig().configured },
        },
        { headers: privateHeaders },
      );
    } catch {
      return Response.json(
        { ok: false, database: { ok: false }, email: { configured: emailConfig().configured } },
        { status: 503, headers: privateHeaders },
      );
    }
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["ADMIN"]);
    const body = await readBody(request);
    if (body.action !== "send-test-email") {
      return Response.json({ ok: false, message: "Unsupported system-check action." }, { status: 400, headers: privateHeaders });
    }

    if (!emailConfig().configured) {
      return Response.json(
        { ok: false, code: "email_not_configured", message: "SMTP delivery is not configured." },
        { status: 503, headers: privateHeaders },
      );
    }

    await rateLimit(`admin-email-self-test:${user.id}`, 2, 10 * 60 * 1000);
    const result = await sendTransactionalEmail({
      to: user.email,
      subject: "ZibaHub email delivery test",
      text: "This is a ZibaHub system-check email. Successful receipt confirms the configured SMTP delivery path.",
    });

    return Response.json(
      result.sent
        ? { ok: true, email: { sent: true }, message: "Test email accepted by the SMTP server. Check your inbox." }
        : { ok: false, email: { sent: false }, message: "SMTP could not send the test email. Review the provider settings in Vercel." },
      { status: result.sent ? 200 : 502, headers: privateHeaders },
    );
  } catch (error) {
    return fail(error);
  }
}
