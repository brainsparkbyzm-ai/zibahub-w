import { alertSchema } from "@/validation/content";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { fail, ok, readBody } from "@/lib/http";
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await readBody(request);
    if (typeof body.id === "string" && (body.active === "true" || body.active === "false" || body.active === true || body.active === false)) {
      const changed = await db.jobAlert.updateMany({
        where: { id: body.id.trim(), userId: user.id },
        data: { active: body.active === true || body.active === "true" },
      });
      if (changed.count !== 1) return Response.json({ ok: false, error: { message: "Alert not found." } }, { status: 404 });
      return ok(request, { message: "Alert updated." }, "/jobs/alerts");
    }
    const parsed = alertSchema.safeParse(body);
    if (!parsed.success) return Response.json({ ok: false, error: { message: parsed.error.issues[0]?.message || "Check the alert." } }, { status: 400 });
    if (parsed.data.tradeId) {
      const trade = await db.trade.findFirst({
        where: { id: parsed.data.tradeId, status: "PUBLISHED" },
        select: { id: true },
      });
      if (!trade) return Response.json({ ok: false, error: { message: "Choose an available published trade." } }, { status: 400 });
    }
    await db.jobAlert.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        frequency: parsed.data.frequency,
        filters: {
          keywords: parsed.data.keywords || "",
          country: parsed.data.country || "",
          tradeId: parsed.data.tradeId || "",
          salaryMin: parsed.data.salaryMin ?? undefined,
        },
      },
    });
    return ok(request, { message: "Alert saved." }, "/jobs/alerts");
  } catch (error) { return fail(error); }
}
