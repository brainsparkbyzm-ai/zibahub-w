import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { isValidResumeFile, MAX_RESUME_BYTES, RESUME_CONTENT_TYPE, safeResumeFileName } from "@/lib/resume";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`profile:resume-upload:${user.id}`, 10, 60 * 60 * 1000);
    const body = await readBody(request);
    const file = body.file;
    if (!(file instanceof File)) throw new AppError(400, "file_required", "Choose a PDF resume to upload.");
    if (file.size < 8 || file.size > MAX_RESUME_BYTES) throw new AppError(413, "file_size", "Resume files must be no larger than 3.5 MB.");
    if (file.type !== RESUME_CONTENT_TYPE) throw new AppError(400, "file_type", "Only PDF resumes are accepted.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!isValidResumeFile(bytes, file.type)) throw new AppError(400, "file_content", "The file contents are not a valid PDF resume.");
    const resumeFileName = safeResumeFileName(file.name);
    await db.user.update({
      where: { id: user.id },
      data: { resumeBytes: bytes, resumeFileName, resumeContentType: RESUME_CONTENT_TYPE },
      select: { id: true },
    });
    return Response.json({ ok: true, message: "Resume uploaded privately.", resumeFileName });
  } catch (error) {
    return fail(error);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    await rateLimit(`profile:resume-download:${user.id}`, 60, 60 * 60 * 1000);
    const profile = await db.user.findUnique({
      where: { id: user.id },
      select: { resumeBytes: true, resumeFileName: true, resumeContentType: true },
    });
    if (!profile?.resumeBytes || !profile.resumeFileName) {
      throw new AppError(404, "resume_not_found", "No uploaded resume was found.");
    }
    const buffer = new ArrayBuffer(profile.resumeBytes.byteLength);
    new Uint8Array(buffer).set(profile.resumeBytes);
    return new Response(buffer, {
      headers: {
        "Content-Type": profile.resumeContentType || RESUME_CONTENT_TYPE,
        "Content-Length": String(profile.resumeBytes.byteLength),
        "Content-Disposition": `attachment; filename="${safeResumeFileName(profile.resumeFileName)}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`profile:resume-delete:${user.id}`, 10, 60 * 60 * 1000);
    await readBody(request);
    await db.user.update({
      where: { id: user.id },
      data: { resumeBytes: null, resumeFileName: null, resumeContentType: null },
      select: { id: true },
    });
    return Response.json({ ok: true, message: "Uploaded resume removed." });
  } catch (error) {
    return fail(error);
  }
}
