import { timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/errors";

const BEARER_PREFIX = "Bearer ";
const MIN_SECRET_BYTES = 32;

export function hasValidCronAuthorization(header: string | null, secret: string | undefined): boolean {
  if (!secret || Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES) return false;
  if (!header?.startsWith(BEARER_PREFIX)) return false;

  const expected = Buffer.from(secret, "utf8");
  const supplied = Buffer.from(header.slice(BEARER_PREFIX.length), "utf8");
  if (expected.length !== supplied.length) return false;

  return timingSafeEqual(supplied, expected);
}

export function requireCronAuthorization(request: Request): void {
  const secret = process.env.CRON_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES) {
    throw new AppError(503, "cron_not_configured", "CRON_SECRET must be configured with at least 32 bytes.");
  }
  if (!hasValidCronAuthorization(request.headers.get("authorization"), secret)) {
    throw new AppError(401, "unauthorized", "Invalid cron secret.");
  }
}
