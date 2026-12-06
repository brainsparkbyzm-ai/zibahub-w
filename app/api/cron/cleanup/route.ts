import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new AppError(503, "cron_not_configured", "CRON_SECRET is not configured.");
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
      throw new AppError(401, "unauthorized", "Invalid cron secret.");
    }

    const now = new Date();
    const tokenRetentionCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const [rateBuckets, sessions, resetTokens, verificationTokens] = await Promise.all([
      db.rateBucket.deleteMany({
        where: { windowStart: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
      }),
      db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
      db.passwordResetToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: tokenRetentionCutoff } },
            { usedAt: { lt: tokenRetentionCutoff } },
          ],
        },
      }),
      db.emailVerificationToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: tokenRetentionCutoff } },
            { usedAt: { lt: tokenRetentionCutoff } },
          ],
        },
      }),
    ]);

    return Response.json({
      ok: true,
      deleted: {
        rateLimitBuckets: rateBuckets.count,
        expiredSessions: sessions.count,
        oldPasswordResetTokens: resetTokens.count,
        oldEmailVerificationTokens: verificationTokens.count,
      },
    });
  } catch (error) {
    return fail(error);
  }
}
