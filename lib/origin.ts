import { isIP } from "node:net";
import { AppError } from "@/lib/errors";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) throw new AppError(403, "csrf", "This request was rejected.");

  let originUrl: URL;
  let requestUrl: URL;
  try {
    originUrl = new URL(origin);
    requestUrl = new URL(request.url);
  } catch {
    throw new AppError(403, "csrf", "This request was rejected.");
  }

  if (
    (originUrl.protocol !== "https:" && originUrl.protocol !== "http:") ||
    originUrl.origin !== requestUrl.origin
  ) {
    throw new AppError(403, "csrf", "This request was rejected.");
  }
}

export function clientIp(request: Request) {
  // Vercel overwrites X-Forwarded-For at its trusted edge. The first entry is
  // the originating client; later entries are proxies. Validate before using
  // the value in security rate-limit keys.
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((value) => value.trim());

  const candidates = [
    request.headers.get("x-real-ip")?.trim(),
    forwarded?.at(-1),
  ];

  for (const candidate of candidates) {
    if (candidate && isIP(candidate) !== 0) return candidate;
  }

  // A shared fallback is safer than trusting arbitrary user-supplied text.
  return "unknown";
}
