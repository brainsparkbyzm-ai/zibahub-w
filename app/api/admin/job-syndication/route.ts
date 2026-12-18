import { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { requireRole } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

const schema = z.object({
  jobId: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  rightsReference: z.string().trim().min(3).max(240).optional(),
});

const externalSources = ["JOOBLE", "YUBHUB", "USAJOBS", "PARTNER"] as const;

export async function POST(request: Request) {
  try {
    const actor = await requireRole(["ADMIN"]);
    await rateLimit(`admin:job-syndication:${actor.id}`, 60, 60 * 60 * 1000);

    const parsed = schema.safeParse(await readBody(request));
    if (!parsed.success) {
      throw new AppError(400, "invalid_syndication_review", parsed.error.issues[0]?.message || "Check the redistribution review.");
    }

    const { jobId, enabled, rightsReference } = parsed.data;
    const job = await db.job.findUnique({
      where: { id: jobId },
      select: { id: true, title: true, companyId: true, source: true, isSeed: true, status: true, expiresAt: true },
    });
    if (!job) throw new AppError(404, "job_not_found", "The job listing was not found.");
    if (job.companyId !== null || !job.source || !externalSources.includes(job.source as typeof externalSources[number]) || job.isSeed) {
      throw new AppError(400, "not_external_job", "Only genuine non-sample external feed listings can use this review.");
    }

    if (enabled) {
      if (!rightsReference?.trim()) {
        throw new AppError(400, "rights_reference_required", "Record the written redistribution licence or permission reference before approving this external listing.");
      }
      if (job.status !== "ACTIVE" || (job.expiresAt && job.expiresAt <= new Date())) {
        throw new AppError(400, "job_not_active", "Only active, unexpired external listings can be approved for partner sharing.");
      }
      await db.jobSyndicationConsent.upsert({
        where: { jobId },
        create: { jobId, approvedBy: actor.id, rightsReference: rightsReference.trim() },
        update: { approvedBy: actor.id, rightsReference: rightsReference.trim() },
      });
      await audit(actor.id, "job.syndication.approve", "Job", jobId, {
        source: job.source,
        rightsReference: rightsReference.trim(),
      });
      return Response.json({ ok: true, enabled: true, message: "External job approved for partner redistribution." }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const removed = await db.jobSyndicationConsent.deleteMany({ where: { jobId } });
    await audit(actor.id, "job.syndication.revoke", "Job", jobId, { source: job.source, removed: removed.count });
    return Response.json({ ok: true, enabled: false, message: "External job removed from partner redistribution." }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return fail(error);
  }
}
