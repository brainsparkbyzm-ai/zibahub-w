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

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = await db.rateBucket.deleteMany({
      where: { windowStart: { lt: cutoff } },
    });

    return Response.json({ ok: true, deletedRateLimitBuckets: result.count });
  } catch (error) {
    return fail(error);
  }
}
