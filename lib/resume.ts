export const MAX_RESUME_BYTES = 3_500_000;
export const RESUME_CONTENT_TYPE = "application/pdf";

export function isValidResumeFile(bytes: Uint8Array, type: string) {
  return type === RESUME_CONTENT_TYPE
    && bytes.length >= 8
    && bytes.length <= MAX_RESUME_BYTES
    && new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
}

export function safeResumeFileName(name: string) {
  const cleaned = name.replace(/[\\/\r\n\0"]/g, "_").slice(0, 156);
  const base = cleaned.replace(/\.pdf$/i, "") || "resume";
  return `${base}.pdf`;
}
