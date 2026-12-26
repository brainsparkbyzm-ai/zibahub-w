import { requireRole } from "@/lib/session";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/http";
import { getPrivateDocument } from "@/lib/blob";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(["EMPLOYER", "ADMIN"]);
    const { id } = await context.params;
    const document = await db.employerDocument.findFirst({
      where: user.role === "ADMIN" ? { id } : { id, company: { ownerId: user.id } },
    });
    if (!document) throw new AppError(404, "not_found", "Document not found.");
    // New uploads are stored in PostgreSQL. Keep the Vercel Blob read fallback for documents uploaded before this migration.
    let body: BodyInit;
    if (document.contentBytes) {
      // Copy Prisma's Uint8Array into a standalone ArrayBuffer for BlobPart compatibility.
      const buffer = new ArrayBuffer(document.contentBytes.byteLength);
      new Uint8Array(buffer).set(document.contentBytes);
      body = new Blob([buffer], { type: document.contentType });
    } else {
      const legacyDocument = await getPrivateDocument(document.pathname);
      if (!legacyDocument.body) throw new AppError(502, "document_unavailable", "The private document could not be retrieved.");
      body = legacyDocument.body;
    }
    const filename = document.originalName.replace(/[\\r\\n"]/g, "_");
    return new Response(body, {
      headers: {
        "Content-Type": document.contentType,
        "Content-Length": String(document.sizeBytes),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) { return fail(error); }
}
