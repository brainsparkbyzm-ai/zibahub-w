import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashToken } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";

export type PartnerApiScope = "jobs:read" | "jobs:write";

export async function requirePartnerApiClient(request: Request, requiredScope: PartnerApiScope) {
  const authorization = request.headers.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(zh_live_[A-Za-z0-9_-]{40,})$/i);
  if (!match) {
    throw new AppError(401, "partner_api_unauthorized", "A valid ZibaHub partner API key is required.");
  }

  const client = await db.jobFeedApiClient.findUnique({
    where: { keyHash: hashToken(match[1]) },
    select: {
      id: true,
      name: true,
      scopes: true,
      countryAllowlist: true,
      status: true,
      expiresAt: true,
      termsAcceptedAt: true,
      rightsReference: true,
    },
  });

  if (!client || client.status !== "ACTIVE" || client.expiresAt <= new Date()) {
    throw new AppError(401, "partner_api_unauthorized", "The partner API key is invalid, revoked or expired.");
  }
  if (!client.scopes.includes(requiredScope)) {
    throw new AppError(403, "partner_api_scope_denied", "This partner API key does not have the required permission.");
  }
  if (requiredScope === "jobs:write" && !client.termsAcceptedAt) {
    throw new AppError(403, "partner_api_rights_unverified", "The partner's written content rights have not been confirmed.");
  }

  const limit = requiredScope === "jobs:write" ? 30 : 300;
  await rateLimit(`partner:job-feed:${client.id}:${requiredScope}`, limit, 60 * 60 * 1000);
  await db.jobFeedApiClient.update({
    where: { id: client.id },
    data: { lastUsedAt: new Date() },
  });

  return client;
}
