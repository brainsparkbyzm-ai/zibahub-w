import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { fail, ok, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const statuses = ["RESEARCHED", "QUALIFIED", "DRAFT_READY", "CONTACTED", "REPLIED", "DEMO", "TRIAL", "PAID", "RENEWAL", "LOST", "SUPPRESSED"] as const;
const updateSchema = z.object({
  status: z.enum(statuses).optional(),
  notes: z.string().max(2000).optional(),
  nextActionAt: z.preprocess(
    (value) => value === "" ? null : value,
    z.string().refine((value) => Number.isFinite(Date.parse(value)), "Enter a valid next action date.").nullable().optional(),
  ),
  contacted: z.coerce.boolean().optional(),
  optOut: z.coerce.boolean().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { id } = await context.params;
    await rateLimit(`admin:employer-lead-update:${admin.id}`, 60, 60 * 60 * 1000);
    const parsed = updateSchema.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the pipeline update." } }, { status: 400 });

    const existing = await db.employerLead.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "not_found", "Employer lead not found.");

    const stageRequestsSuppression = parsed.data.status === "SUPPRESSED";
    const explicitlyChangesStage = parsed.data.status !== undefined;
    const optOut = stageRequestsSuppression || parsed.data.optOut === true
      ? true
      : parsed.data.optOut === false || (explicitlyChangesStage && existing.optOut)
        ? false
        : existing.optOut;
    const reactivating = existing.optOut && !optOut;
    const status = optOut ? "SUPPRESSED" : (reactivating && !parsed.data.status ? "RESEARCHED" : (parsed.data.status === "SUPPRESSED" ? "RESEARCHED" : parsed.data.status));
    const lead = await db.employerLead.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
        ...(parsed.data.nextActionAt !== undefined ? { nextActionAt: parsed.data.nextActionAt ? new Date(parsed.data.nextActionAt) : null } : {}),
        ...(parsed.data.contacted ? { lastContactedAt: new Date() } : {}),
        ...((parsed.data.optOut !== undefined || stageRequestsSuppression || (explicitlyChangesStage && existing.optOut))
          ? { optOut, suppressedAt: optOut ? (existing.suppressedAt || new Date()) : null }
          : {}),
      },
    });
    await audit(admin.id, "employer_lead.update", "EmployerLead", lead.id, {
      status: lead.status,
      optOut: lead.optOut,
    });
    return ok(request, { message: lead.optOut ? "Lead suppressed; outreach drafts are disabled." : "Employer pipeline updated." }, "/admin/employer-leads");
  } catch (error) {
    return fail(error);
  }
}
