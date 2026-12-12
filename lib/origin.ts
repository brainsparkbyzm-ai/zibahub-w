import { isIP } from "node:net";
import { AppError } from "@/lib/errors";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) throw new AppError(403, "csrf", "This request was rejected.");

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new AppError(403, "csrf", "This request was rejected.");
  }

  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  let requestProtocol: string;
  try {
    requestProtocol = forwardedProtocol || new URL(request.url).protocol.replace(/:$/, "");
  } catch {
    throw new AppError(403, "csrf", "This request was rejected.");
  }

  // Compare against the inbound Host header rather than request.url: Next.js
  // and serverless adapters may expose an internal URL while preserving the
  // original public Host header. The edge-provided forwarded protocol covers
  // HTTPS termination at the hosting proxy.
  if (
    (originUrl.protocol !== "https:" && originUrl.protocol !== "http:") ||
    originUrl.host.toLowerCase() !== host.toLowerCase() ||
    originUrl.protocol.replace(/:$/, "") !== requestProtocol
  ) {
    throw new AppError(403, "csrf", "This request was rejected.");
  }
}

export function clientIp(request: Request) {
  // Vercel overwrites x-real-ip at its trusted edge; prefer it over
  // user-supplied forwarding chains and validate both sources before use.
  const candidates = [
    request.headers.get("x-real-ip")?.trim(),
    request.headers
      .get("x-forwarded-for")
      ?.split(",")
      .map((value) => value.trim())
      .at(-1),
  ];

  for (const candidate of candidates) {
    if (candidate && isIP(candidate) !== 0) return candidate;
  }

  return "unknown";
}
