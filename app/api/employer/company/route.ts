import { companySchema } from "@/validation/content";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { fail, ok, readBody } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    const body = await readBody(request);
    const parsed = companySchema.safeParse(body);
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the company." } }, { status: 400 });
    const logoUrl = String(body.logoUrl || "");
    if (logoUrl) {
      if (logoUrl.length > 2048) throw new AppError(400, "logo", "Logo URL is too long.");
      try { if (new URL(logoUrl).protocol !== "https:") throw new Error("https_required"); }
      catch { throw new AppError(400, "logo", "Enter a valid HTTPS logo URL."); }
    }
    const data = { name: parsed.data.name, website: parsed.data.website || null, description: parsed.data.description || null, country: parsed.data.country || null, region: parsed.data.region || null, city: parsed.data.city || null, size: parsed.data.size || null, logoUrl: logoUrl || null };
    const existing = await db.company.findUnique({ where: { ownerId: user.id } });
    const company = existing
      ? await db.company.update({ where: { id: existing.id }, data: { ...data, ...(existing.status === "REJECTED" ? { status: "PENDING" as const } : {}) } })
      : await db.company.create({ data: { ...data, ownerId: user.id, slug: uniqueSlug(parsed.data.name), status: "PENDING" } });
    await audit(user.id, "company.profile_saved", "Company", company.id, { status: company.status, resubmitted: existing?.status === "REJECTED" });
    return ok(request, { message: "Company saved. Publishing still requires admin approval." }, "/employer/profile");
  } catch (error) { return fail(error); }
}
