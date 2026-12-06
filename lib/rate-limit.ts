import { db } from "@/lib/db";
import { hashToken } from "@/lib/password";
import { AppError } from "@/lib/errors";

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  // Never persist raw IP addresses, email identifiers, or user IDs in rate-limit keys.
  const bucketKey = hashToken(key);

  // Atomic PostgreSQL upsert prevents parallel requests from bypassing the counter.
  const rows = await db.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateBucket" ("key", "count", "windowStart")
    VALUES (${bucketKey}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE
        WHEN "RateBucket"."windowStart" <= ${cutoff} THEN 1
        ELSE "RateBucket"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateBucket"."windowStart" <= ${cutoff} THEN ${now}
        ELSE "RateBucket"."windowStart"
      END
    RETURNING "count"
  `;

  const count = Number(rows[0]?.count ?? 1);

  // Opportunistically expire stale buckets without adding a cleanup query to every request.
  if (count === 1) {
    await db.rateBucket.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } } });
  }
  if (count > limit) {
    throw new AppError(429, "rate_limited", "Too many attempts. Wait a few minutes and try again.");
  }
  return count;
}
