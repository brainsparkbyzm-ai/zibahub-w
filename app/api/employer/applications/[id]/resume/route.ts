import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { RESUME_CONTENT_TYPE, safeResumeFileName } from "@/lib/resume";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    await rateLimit(`employer:application-resume:${user.id}`, 60, 60 * 60 * 1000);
    const { id } = await context.params;
    const application = await db.application.findFirst({
      where: user.role === "ADMIN" ? { id } : { id, job: { company: { ownerId: user.id } } },
      select: {
        user: { select: { resumeFileName: true, resumeContentType: true, resumeFile: { select: { contentBytes: true } } } },
      },
    });
    if (!application?.user.resumeFile?.contentBytes || !application.user.resumeFileName) {
      throw new AppError(404, "resume_not_found", "This candidate has not uploaded a PDF resume.");
    }
    const bytes = application.user.resumeFile.contentBytes;
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return new Response(buffer, {
      headers: {
        "Content-Type": application.user.resumeContentType || RESUME_CONTENT_TYPE,
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename="${safeResumeFileName(application.user.resumeFileName)}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return fail(error);
  }
}
