import { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { requireRole } from "@/lib/session";
import { randomToken, hashToken } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Germany", "France",
  "Netherlands", "Ireland", "Spain", "Italy", "Australia", "New Zealand",
] as const;

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  countryAllowlist: z.array(z.enum(COUNTRIES)).max(COUNTRIES.length).default([]),
  scopes: z.array(z.enum(["jobs:read", "jobs:write"])).min(1).max(2).default(["jobs:read"]),
  rightsConfirmed: z.boolean().optional(),
  rightsReference: z.string().trim().min(3).max(160).optional(),
  expiresAt: z.string().max(40).optional().refine(
    (value) => !value || Number.isFinite(Date.parse(value)),
    "Enter a valid expiry date.",
  ),
}).superRefine((client, context) => {
  if (client.scopes.includes("jobs:write") && client.rightsConfirmed !== true) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["rightsConfirmed"],
      message: "Confirm the partner has written permission to provide these job listings to ZibaHub.",
    });
  }
  if (client.scopes.includes("jobs:write") && !client.rightsReference?.trim()) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["rightsReference"],
      message: "Record the agreement, licence or evidence reference before enabling inbound job submission.",
    });
  }
});

const revokeSchema = z.object({ id: z.string().trim().min(1).max(100) });

export async function GET() {
  try {
    const user = await requireRole(["ADMIN"]);
    await rateLimit(`admin:job-feed-clients:${user.id}`, 60, 60 * 60 * 1000);
    const clients = await db.jobFeedApiClient.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, keyPrefix: true, scopes: true,
        countryAllowlist: true, status: true, expiresAt: true,
        lastUsedAt: true, revokedAt: true, termsAcceptedAt: true,
        rightsReference: true, createdAt: true,
      },
    });
    return Response.json({ ok: true, data: clients }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["ADMIN"]);
    await rateLimit(`admin:job-feed-client-create:${user.id}`, 10, 60 * 60 * 1000);
    const parsed = createSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      throw new AppError(400, "invalid_job_feed_client", parsed.error.issues[0]?.message || "Check the partner API client.");
    }

    const rawKey = `zh_live_${randomToken()}`;
    const expiresAt = parsed.data.expiresAt
      ? new Date(parsed.data.expiresAt)
      : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    if (expiresAt <= new Date() || expiresAt.getTime() > Date.now() + 366 * 24 * 60 * 60 * 1000) {
      throw new AppError(400, "invalid_expiry", "API keys must expire within the next 12 months.");
    }

    const client = await db.jobFeedApiClient.create({
      data: {
        name: parsed.data.name,
        keyHash: hashToken(rawKey),
        keyPrefix: rawKey.slice(0, 16),
        scopes: parsed.data.scopes,
        countryAllowlist: parsed.data.countryAllowlist,
        expiresAt,
        termsAcceptedAt: parsed.data.scopes.includes("jobs:write") ? new Date() : null,
        rightsReference: parsed.data.rightsReference || null,
      },
      select: { id: true, name: true, keyPrefix: true, countryAllowlist: true, scopes: true, termsAcceptedAt: true, rightsReference: true, expiresAt: true, createdAt: true },
    });
    await audit(user.id, "job_feed_client.create", "JobFeedApiClient", client.id, {
      countryAllowlist: client.countryAllowlist,
      scopes: client.scopes,
      termsAcceptedAt: client.termsAcceptedAt?.toISOString() || null,
      rightsReference: client.rightsReference,
      expiresAt: client.expiresAt.toISOString(),
    });

    // The raw credential is returned exactly once. The database stores only its one-way hash.
    return Response.json({
      ok: true,
      data: { ...client, apiKey: rawKey, warning: "Copy this key now. It cannot be retrieved again." },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireRole(["ADMIN"]);
    await rateLimit(`admin:job-feed-client-revoke:${user.id}`, 20, 60 * 60 * 1000);
    const parsed = revokeSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      throw new AppError(400, "invalid_job_feed_client", "A valid partner API client ID is required.");
    }
    const revoked = await db.jobFeedApiClient.updateMany({
      where: { id: parsed.data.id, status: "ACTIVE" },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    if (revoked.count !== 1) throw new AppError(404, "job_feed_client_not_found", "Active API client not found.");
    await audit(user.id, "job_feed_client.revoke", "JobFeedApiClient", parsed.data.id);
    return Response.json({ ok: true, message: "Partner API key revoked." }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
