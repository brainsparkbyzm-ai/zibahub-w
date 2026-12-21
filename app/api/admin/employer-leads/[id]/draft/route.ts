import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { buildEmployerOutreachDraft } from "@/services/employer-crm";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(["ADMIN"]);
    const { id } = await context.params;
    const lead = await db.employerLead.findUnique({ where: { id } });
    if (!lead) throw new AppError(404, "not_found", "Employer lead not found.");
    const draft = buildEmployerOutreachDraft(lead);
    if (!draft) throw new AppError(403, "outreach_suppressed", "This lead has opted out or is suppressed. No draft can be generated.");
    return Response.json({ ok: true, draft });
  } catch (error) {
    return fail(error);
  }
}
