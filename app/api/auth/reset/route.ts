import { resetSchema } from "@/validation/auth";
import { resetPassword } from "@/services/auth";
import { fail, ok, readBody } from "@/lib/http";
import { clientIp } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(request: Request) {
  try {
    await rateLimit(`password-reset-attempt:${clientIp(request)}`, 12, 60 * 60 * 1000);
    const parsed = resetSchema.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ ok: false, error: { message: "Reset link or password is invalid." } }, { status: 400 });
    await resetPassword(parsed.data);
    return ok(request, { message: "Password updated. Sign in again." }, "/sign-in");
  } catch (error) { return fail(error); }
}
