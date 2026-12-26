import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail, readBody } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { randomToken } from "@/lib/password";
import { isValidEmployerDocumentFile, MAX_EMPLOYER_DOCUMENT_BYTES, safeEmployerDocumentFileName } from "@/lib/employer-document";

const categories = new Set(["CERTIFICATE", "LICENSE", "INSURANCE", "BUSINESS_REGISTRATION", "SAFETY", "OTHER"]);
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
export async function POST(request: Request) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before uploading company documents.");
    await rateLimit(`employer:documents:${user.id}`, 20, 60 * 60 * 1000);
    const body = await readBody(request);
    const file = body.file;
    if (!(file instanceof File)) throw new AppError(400, "file_required", "Choose a PDF, JPG, PNG or WebP file.");
    if (file.size < 8 || file.size > MAX_EMPLOYER_DOCUMENT_BYTES) throw new AppError(413, "file_size", "Documents must be no larger than 3.5 MB.");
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
    if (!isValidEmployerDocumentFile(bytes, file.type)) throw new AppError(400, "file_content", "The file contents do not match the selected file type.");
    const originalName = safeEmployerDocumentFileName(file.name);
    const pathname = `db/employers/${company.id}/${jobId || "company"}/${randomToken().slice(0, 18)}`;
    const document = await db.employerDocument.create({
      data: { companyId: company.id, jobId, title, category, originalName, pathname, contentType: file.type, sizeBytes: file.size, contentBytes: bytes },
      select: { id: true, title: true, category: true, originalName: true, sizeBytes: true, createdAt: true },
    });
    return Response.json({ ok: true, message: "Private document uploaded.", document });
  } catch (error) { return fail(error); }
}
