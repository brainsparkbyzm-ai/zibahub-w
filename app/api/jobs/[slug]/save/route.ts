import { toggleSave } from "@/services/jobs";
import { requireUser } from "@/lib/session";
import { fail, ok, readBody } from "@/lib/http";
import { assertSameOrigin } from "@/lib/origin";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await requireUser();
    await rateLimit(`job-save:${user.id}`, 60, 60 * 60 * 1000);
    assertSameOrigin(request);
    if (request.headers.get("content-type")) await readBody(request);
    const result = await toggleSave(user.id, slug);
    return ok(request, { message: result.saved ? "Saved." : "Removed.", saved: result.saved }, `/jobs/${slug}`);
  } catch (error) { return fail(error); }
}
