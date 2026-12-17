import { setEmployerJobStatus } from "@/services/jobs";
import { requireRole } from "@/lib/session";
import { fail, ok, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`employer:job-status:${user.id}`, 60, 60 * 60 * 1000);
    const { id } = await context.params;
    const body = await readBody(request);
    const status = String(body.status || "");
    if (status !== "PAUSED" && status !== "CLOSED" && status !== "PENDING" && status !== "ACTIVE") return Response.json({ ok: false, error: { message: "Unsupported status." } }, { status: 400 });
    await setEmployerJobStatus(user.id, id, status);
    return ok(request, { message: "Status updated." }, "/employer/jobs");
  } catch (error) { return fail(error); }
}
