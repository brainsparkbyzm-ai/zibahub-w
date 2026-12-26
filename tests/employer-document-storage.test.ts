import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { isValidEmployerDocumentFile, MAX_EMPLOYER_DOCUMENT_BYTES, safeEmployerDocumentFileName } from "../lib/employer-document";

test("accepts only matching PDF, JPEG, PNG and WebP file signatures", () => {
  assert.equal(isValidEmployerDocumentFile(new TextEncoder().encode("%PDF-1.7\\n"), "application/pdf"), true);
  assert.equal(isValidEmployerDocumentFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]), "image/jpeg"), true);
  assert.equal(isValidEmployerDocumentFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"), true);
  assert.equal(isValidEmployerDocumentFile(new TextEncoder().encode("RIFF0000WEBP"), "image/webp"), true);
  assert.equal(isValidEmployerDocumentFile(new TextEncoder().encode("%PDF-1.7"), "image/png"), false);
  assert.equal(isValidEmployerDocumentFile(new TextEncoder().encode("not a document"), "application/pdf"), false);
  assert.equal(isValidEmployerDocumentFile(new Uint8Array(12), "application/x-msdownload"), false);
});

test("keeps upload size limit and sanitizes original filenames", () => {
  assert.equal(MAX_EMPLOYER_DOCUMENT_BYTES, 3_500_000);
  assert.equal(safeEmployerDocumentFileName("../company\\nlicense.pdf"), ".._company_license.pdf");
  assert.equal(safeEmployerDocumentFileName(""), "document");
});

test("new employer uploads use database bytes; legacy Vercel documents keep read-only fallback", () => {
  const upload = readFileSync(join(process.cwd(), "app", "api", "employer", "documents", "route.ts"), "utf8");
  const download = readFileSync(join(process.cwd(), "app", "api", "employer", "documents", "[id]", "route.ts"), "utf8");
  assert.match(upload, /contentBytes:\\s*bytes/);
  assert.doesNotMatch(upload, /putPrivateDocument/);
  assert.match(download, /document\\.contentBytes/);
  assert.match(download, /getPrivateDocument/);
});
