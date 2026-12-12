import { supportMessageSchema } from "@/validation/content";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";
import { fail, readBody } from "@/lib/http";

export async function POST(request: Request) {
  try {
    await rateLimit(`support:${clientIp(request)}`, 5, 60 * 60 * 1000);
    const parsed = supportMessageSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the support request." } }, { status: 400 });
    }

    // Honeypot: return a neutral success response without sending spam.
    if (parsed.data.website) return Response.json({ ok: true, message: "Your request has been received." });

    const recipient = process.env.SUPPORT_EMAIL?.trim();
    if (!recipient) {
      return Response.json({ ok: false, error: { message: "Support messaging is temporarily unavailable. Please use the Help Centre." } }, { status: 503 });
    }

    const result = await sendTransactionalEmail({
      to: recipient,
      subject: `ZibaHub support request: ${parsed.data.topic}`,
      text: [
        `Name: ${parsed.data.name}`,
        `Reply email: ${parsed.data.email}`,
        `Topic: ${parsed.data.topic}`,
        "",
        parsed.data.message,
      ].join("\n"),
    });
    if (!result.sent) {
      return Response.json({ ok: false, error: { message: "We could not send your request right now. Please try again later." } }, { status: 503 });
    }

    return Response.json({ ok: true, message: "Your support request has been sent. We will reply to the email address you provided." });
  } catch (error) {
    return fail(error);
  }
}
