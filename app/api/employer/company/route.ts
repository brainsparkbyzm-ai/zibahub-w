import { companySchema } from "@/validation/content";
import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/format";
import { fail, ok, readBody } from "@/lib/http";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`employer:company-profile:${user.id}`, 20, 60 * 60 * 1000);
    const body = await readBody(request);
    const parsed = companySchema.safeParse(body);
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the company." } }, { status: 400 });
    const logoUrl = typeof body.logoUrl === "string" ? body.logoUrl.trim() : "";
    if (logoUrl) {
      try {
        const parsedLogoUrl = new URL(logoUrl);
        if (parsedLogoUrl.protocol !== "https:" || !parsedLogoUrl.hostname || parsedLogoUrl.username || parsedLogoUrl.password) throw new Error("invalid_logo_url");
      } catch {
        throw new AppError(400, "logo", "Logo must be a valid HTTPS URL.");
      }
    }
    const data = { name: parsed.data.name, website: parsed.data.website || null, description: parsed.data.description || null, country: parsed.data.country || null, region: parsed.data.region || null, city: parsed.data.city || null, size: parsed.data.size || null, logoUrl: logoUrl || null };
    const existing = await db.company.findUnique({ where: { ownerId: user.id } });
    const saved = existing
      ? await db.company.update({ where: { id: existing.id }, data, select: { status: true } })
      : await db.company.create({ data: { ...data, ownerId: user.id, slug: uniqueSlug(parsed.data.name), status: "PENDING" }, select: { status: true } });
    const redirect = saved.status === "PENDING"
      ? "/employer/profile?checkout=company-listing"
      : "/employer/profile";
    const message = saved.status === "PENDING"
      ? "Company profile saved. Review the one-time listing fee to activate your company page."
      : "Company profile saved.";
    return ok(request, { message }, redirect);
  } catch (error) { return fail(error); }
}
