import { db } from "@/lib/db";
import { hashToken } from "@/lib/password";
import { AppError } from "@/lib/errors";
import { readBoundedJson } from "@/lib/bounded-response";

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  // Never persist raw IP addresses, email identifiers, or user IDs in rate-limit keys.
  const bucketKey = hashToken(key);

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    // Redis executes INCR + expiry atomically, keeping hot-path throttling off PostgreSQL.
    const script = "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); end; return n";
    let endpoint: string;
    try {
      const parsed = new URL(redisUrl);
      if (parsed.protocol !== "https:") throw new Error("Redis REST endpoint must use HTTPS.");
      endpoint = parsed.toString();
    } catch {
      throw new AppError(503, "rate_limiter_not_configured", "The distributed rate limiter endpoint is invalid.");
    }

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redisToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["EVAL", script, "1", `zibahub:rl:${bucketKey}`, String(windowMs)]),
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      });
    } catch {
      throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable. Please retry shortly.");
    }

    if (!response.ok) {
      throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable. Please retry shortly.");
    }
    let payload: { result?: number | string; error?: string };
    try {
      const parsed: unknown = await readBoundedJson(response, 4096, "Distributed rate limiter");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid Redis response.");
      payload = parsed as { result?: number | string; error?: string };
    } catch {
      throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable. Please retry shortly.");
    }
    if (payload.error || payload.result == null) {
      throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable. Please retry shortly.");
    }
    const count = Number(payload.result);
    if (!Number.isSafeInteger(count) || count < 1) {
      throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable. Please retry shortly.");
    }
    if (count > limit) {
      throw new AppError(429, "rate_limited", "Too many attempts. Wait a few minutes and try again.");
    }
    return count;
  }

  // Safe PostgreSQL fallback until a distributed Redis store is connected.
  // Atomic upsert prevents parallel requests from bypassing the counter.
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

  if (count > limit) {
    throw new AppError(429, "rate_limited", "Too many attempts. Wait a few minutes and try again.");
  }
  return count;
}


/** Remove a specific rate-limit bucket after a successful authenticated action. */
export async function clearRateLimit(key: string): Promise<void> {
  const bucketKey = hashToken(key);
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    const endpoint = new URL(redisUrl);
    if (endpoint.protocol !== "https:") {
      throw new AppError(503, "rate_limiter_not_configured", "The distributed rate limiter endpoint is invalid.");
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["DEL", `zibahub:rl:${bucketKey}`]),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!response.ok) throw new AppError(503, "rate_limiter_unavailable", "Security protection is temporarily unavailable.");
    return;
  }

  await db.rateBucket.deleteMany({ where: { key: bucketKey } });
}
