import { AppError } from "@/lib/errors";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) throw new AppError(403, "csrf", "This request was rejected.");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError(403, "csrf", "This request was rejected.");
  }
  if (originHost !== host) throw new AppError(403, "csrf", "This request was rejected.");
}

export function clientIp(request: Request) {
  // Prefer the hosting edge-provided client IP; do not trust the left-most user-supplied X-Forwarded-For value.
  const trusted = request.headers.get("x-real-ip")?.trim();
  if (trusted) return trusted;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").map((value) => value.trim()).filter(Boolean);
  return forwarded?.at(-1) || "local";
}
