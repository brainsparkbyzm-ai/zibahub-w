import { db } from "@/lib/db";
import { fail } from "@/lib/http";
import { requireCronAuthorization } from "@/lib/cron-auth";

export async function GET(request: Request) {
  try {
    requireCronAuthorization(request);

    const now = new Date();
    const tokenRetentionCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const [rateBuckets, sessions, resetTokens, verificationTokens, expiredJobs, expiredCompanyPlacements, expiredCoursePlacements] = await Promise.all([
      db.job.updateMany({
        where: {
          status: "ACTIVE",
          isSeed: false,
          expiresAt: { lte: now },
        },
        data: { status: "EXPIRED" },
      }),
      db.company.updateMany({
        where: { featuredUntil: { lte: now } },
        data: { featuredUntil: null },
      }),
      db.course.updateMany({
        where: { featuredUntil: { lte: now } },
        data: { featuredUntil: null },
      }),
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
        expiredJobs: expiredJobs.count,
        expiredCompanyPlacements: expiredCompanyPlacements.count,
        expiredCoursePlacements: expiredCoursePlacements.count,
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
