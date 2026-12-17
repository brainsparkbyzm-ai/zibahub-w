import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { putPrivateDocument } from "@/lib/blob";
import { randomToken } from "@/lib/password";

const categories = new Set(["CERTIFICATE", "LICENSE", "INSURANCE", "BUSINESS_REGISTRATION", "SAFETY", "OTHER"]);
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 3_500_000;

function validFileSignature(bytes: Uint8Array, type: string) {
  if (type === "application/pdf") return new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (type === "image/webp") return new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  return false;
}

export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before uploading company documents.");
    await rateLimit(`employer:documents:${user.id}`, 20, 60 * 60 * 1000);
    const body = await readBody(request);
    const file = body.file;
    if (!(file instanceof File)) throw new AppError(400, "file_required", "Choose a PDF, JPG, PNG or WebP file.");
    if (file.size < 8 || file.size > MAX_FILE_SIZE) throw new AppError(413, "file_size", "Documents must be no larger than 3.5 MB.");
    if (!allowedTypes.has(file.type)) throw new AppError(400, "file_type", "Only PDF, JPG, PNG and WebP files are accepted.");
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const category = typeof body.category === "string" ? body.category : "OTHER";
    if (title.length < 2 || title.length > 100) throw new AppError(400, "title", "Enter a document name between 2 and 100 characters.");
    if (!categories.has(category)) throw new AppError(400, "category", "Choose a valid document category.");
    const company = await db.company.findUnique({ where: { ownerId: user.id } });
    if (!company) throw new AppError(400, "company_required", "Save your company profile before uploading documents.");
    const jobId = typeof body.jobId === "string" && body.jobId.trim() ? body.jobId.trim() : null;
    if (jobId) {
      const job = await db.job.findFirst({ where: { id: jobId, companyId: company.id }, select: { id: true } });
      if (!job) throw new AppError(404, "job_not_found", "That job does not belong to your company.");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!validFileSignature(bytes, file.type)) throw new AppError(400, "file_content", "The file contents do not match the selected file type.");
    const originalName = file.name.replace(/[\\/\\r\\n\\0]/g, "_").slice(0, 180) || "document";
    const pathname = `employers/${company.id}/${jobId || "company"}/${randomToken().slice(0, 18)}-${originalName}`;
    const stored = await putPrivateDocument(pathname, bytes, file.type);
    const document = await db.employerDocument.create({
      data: { companyId: company.id, jobId, title, category, originalName, pathname: stored.pathname, contentType: file.type, sizeBytes: file.size },
      select: { id: true, title: true, category: true, originalName: true, sizeBytes: true, createdAt: true },
    });
    return Response.json({ ok: true, message: "Private document uploaded.", document });
  } catch (error) { return fail(error); }
}
