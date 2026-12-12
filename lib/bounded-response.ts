export async function readBoundedText(
  response: Response,
  maxBytes: number,
  sourceName = "Upstream",
): Promise<string> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new TypeError("A positive safe response-size limit is required.");
  }

  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error(`${sourceName} response exceeded the configured size limit.`);
  }

  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error(`${sourceName} response exceeded the configured size limit.`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`${sourceName} response was not valid UTF-8.`);
  }
}

export async function readBoundedJson(
  response: Response,
  maxBytes: number,
  sourceName = "Upstream",
): Promise<unknown> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType && !contentType.includes("application/json") && !contentType.includes("+json")) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error(`${sourceName} returned an unexpected content type.`);
  }

  const text = await readBoundedText(response, maxBytes, sourceName);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`${sourceName} returned invalid JSON.`);
  }
}
