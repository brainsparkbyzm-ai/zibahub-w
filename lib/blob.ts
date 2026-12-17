import { randomToken } from "@/lib/password";
import { AppError } from "@/lib/errors";

function blobCredentials() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) throw new AppError(503, "document_storage_unavailable", "Private document storage is not configured.");
  const storeId = token.split("_")[3];
  if (!storeId) throw new AppError(503, "document_storage_unavailable", "Private document storage credentials are invalid.");
  return { token, storeId };
}

export async function putPrivateDocument(pathname: string, body: Uint8Array, contentType: string) {
  const { token, storeId } = blobCredentials();
  const query = new URLSearchParams({ pathname });
  const response = await fetch(`https://vercel.com/api/blob/?${query.toString()}`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${token}`,
      "x-vercel-blob-store-id": storeId,
      "x-api-version": "13",
      "x-api-blob-request-id": randomToken(),
      "x-api-blob-request-attempt": "0",
      "x-vercel-blob-access": "private",
      "x-content-type": contentType,
      "x-add-random-suffix": "1",
      "x-allow-overwrite": "0",
      "x-content-length": String(body.byteLength),
    },
    body: body as BodyInit,
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as { pathname?: string; url?: string } | null;
  if (!response.ok || !payload?.pathname) {
    throw new AppError(502, "document_upload_failed", "The file could not be stored securely. Please try again.");
  }
  return { pathname: payload.pathname, url: payload.url || null };
}

export async function getPrivateDocument(pathname: string) {
  const { token, storeId } = blobCredentials();
  const safePath = pathname.split("/").map((part) => encodeURIComponent(part)).join("/");
  const url = `https://${storeId}.private.blob.vercel-storage.com/${safePath}`;
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok || !response.body) {
    throw new AppError(response.status === 404 ? 404 : 502, "document_unavailable", "The private document could not be retrieved.");
  }
  return response;
}
