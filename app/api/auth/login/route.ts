import { loginSchema } from "@/validation/auth";
import { loginUser } from "@/services/auth";
import { fail, ok, readBody } from "@/lib/http";
import { clientIp } from "@/lib/origin";
import { db } from "@/lib/db";
import { isSupportedEmployerMarket } from "@/lib/employer-pricing";

export async function POST(request: Request) {
  try {
    const body = await readBody(request);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return Response.json({ ok: false, error: { message: "Enter a valid email and password." } }, { status: 400 });
    const user = await loginUser(parsed.data, { ip: clientIp(request), userAgent: request.headers.get("user-agent") });
    let redirect = !user.emailVerified ? "/verify-email" : user.role === "ADMIN" ? "/admin" : user.role === "EMPLOYER" ? "/employer" : "/dashboard";
    if (user.emailVerified && user.role === "EMPLOYER") {
      const company = await db.company.findUnique({ where: { ownerId: user.id }, select: { status: true, country: true } });
      if (company?.status === "PENDING") {
        redirect = isSupportedEmployerMarket(company.country) ? "/employer/profile?checkout=company-listing" : "/employer/profile";
      }
    }
    return ok(request, { message: "Signed in." }, redirect);
  } catch (error) { return fail(error); }
}
