import { applyToJob } from "@/services/jobs";
import { requireUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, readBody } from "@/lib/http";
import { applicationSchema } from "@/validation/content";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await requireUser();
    await rateLimit(`job-apply:${user.id}`, 10, 60 * 60 * 1000);
    const parsed = applicationSchema.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ ok: false, error: { message: "Check your cover letter (maximum 2,000 characters)." } }, { status: 400 });
    await applyToJob(user.id, slug, parsed.data.coverLetter || "");
    return ok(request, { message: "Application submitted." }, "/dashboard/applications");
  } catch (error) {
    return fail(error);
  }
}
