import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { fail, ok, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { countries } from "@/config/geo";
import { z } from "zod";

function safeHttps(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

const leadSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  country: z.string().refine((value) => (countries as readonly string[]).includes(value), "Choose one of the seven core markets."),
  website: z.string().url().refine(safeHttps, "Use the company's HTTPS website."),
  tradeFocus: z.string().trim().min(2).max(120),
  publicContact: z.string().trim().email().max(254).optional().or(z.literal("")),
  sourceUrl: z.string().url().refine(safeHttps, "The source URL must be HTTPS."),
  hiringEvidenceUrl: z.string().url().refine(safeHttps, "The hiring evidence URL must be HTTPS."),
  notes: z.string().max(2000).optional(),
});

export async function POST(request: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    await rateLimit(`admin:employer-lead-create:${admin.id}`, 30, 60 * 60 * 1000);
    const parsed = leadSchema.safeParse(await readBody(request));
    if (!parsed.success) {
      return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the prospect details." } }, { status: 400 });
    }

    const duplicate = await db.employerLead.findFirst({
      where: { country: parsed.data.country, website: parsed.data.website },
      select: { id: true, status: true, optOut: true },
    });
    if (duplicate) throw new AppError(409, "lead_exists", "This company website is already in the employer pipeline.");

    const lead = await db.employerLead.create({
      data: {
        companyName: parsed.data.companyName,
        country: parsed.data.country,
        website: parsed.data.website,
        tradeFocus: parsed.data.tradeFocus,
        publicContact: parsed.data.publicContact || null,
        sourceUrl: parsed.data.sourceUrl,
        hiringEvidenceUrl: parsed.data.hiringEvidenceUrl,
        notes: parsed.data.notes || null,
        status: "RESEARCHED",
        createdById: admin.id,
      },
    });
    await audit(admin.id, "employer_lead.create", "EmployerLead", lead.id, { country: lead.country, tradeFocus: lead.tradeFocus });
    return ok(request, { message: "Qualified employer lead saved for human review." }, "/admin/employer-leads");
  } catch (error) {
    return fail(error);
  }
}
