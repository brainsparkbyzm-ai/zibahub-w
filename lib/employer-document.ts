export const MAX_EMPLOYER_DOCUMENT_BYTES = 3_500_000;

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export function isValidEmployerDocumentFile(bytes: Uint8Array, type: string) {
  if (!allowedTypes.has(type)) return false;
  if (type === "application/pdf") return new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (type === "image/webp") {
    return bytes.length >= 12
      && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF"
      && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

export function safeEmployerDocumentFileName(name: string) {
  return name.replace(/[\\/\r\n\0]/g, "_").slice(0, 180) || "document";
}
