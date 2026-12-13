import { NextResponse } from "next/server";
import { AppError, jsonError } from "@/lib/errors";
import { assertSameOrigin } from "@/lib/origin";

const JSON_BODY_LIMIT = 1024 * 1024;
const FORM_BODY_LIMIT = 4 * 1024 * 1024;

async function readLimitedBytes(request: Request, limit: number): Promise<Uint8Array> {
  if (!request.body) return new Uint8Array();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new AppError(413, "payload_too_large", "The submitted data is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readTextBody(request: Request, limit = JSON_BODY_LIMIT) {
  const bytes = await readLimitedBytes(request, limit);
  return new TextDecoder().decode(bytes);
}

export async function readBody(request: Request) {
  assertSameOrigin(request);

  const type = request.headers.get("content-type") || "";
  const isJson = type.toLowerCase().includes("application/json");
  const isMultipart = type.toLowerCase().includes("multipart/form-data");
  const isUrlEncoded = type.toLowerCase().includes("application/x-www-form-urlencoded");

  // Logout and other state-changing endpoints may legitimately send no body.
  // The same-origin check still runs first, and any supplied payload remains
  // subject to the normal size and content-type validation below.
  if (!request.body) return {};

  if (!isJson && !isMultipart && !isUrlEncoded) {
    const emptyBody = await readLimitedBytes(request, JSON_BODY_LIMIT);
    if (emptyBody.byteLength === 0) return {};
    throw new AppError(415, "unsupported_content_type", "Use JSON or a supported form submission.");
  }

  const limit = isJson ? JSON_BODY_LIMIT : FORM_BODY_LIMIT;
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > limit) {
    throw new AppError(413, "payload_too_large", "The submitted data is too large.");
  }

  // Enforce the cap while streaming, before JSON/form parsers allocate the full body.
  const bytes = await readLimitedBytes(request, limit);
  if (bytes.byteLength === 0) return {};

  if (isJson) {
    try {
      const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new AppError(400, "invalid_body", "A JSON object is required.");
      }
      return parsed as Record<string, unknown>;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(400, "invalid_body", "The submitted JSON is invalid.");
    }
  }

  try {
    // Copy into a concrete ArrayBuffer for compatible BodyInit typing.
    const formBytes = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(formBytes).set(bytes);
    const form = await new Response(formBytes, { headers: { "content-type": type } }).formData();
    return Object.fromEntries(form.entries()) as Record<string, unknown>;
  } catch {
    throw new AppError(400, "invalid_body", "The submitted form is invalid.");
  }
}

export function ok(request: Request, data: Record<string, unknown> = {}, redirectTo?: string) {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json") && redirectTo) {
    return NextResponse.redirect(new URL(redirectTo, request.url), 303);
  }
  return Response.json({ ok: true, redirect: redirectTo, ...data });
}

export function fail(error: unknown) {
  return jsonError(error);
}
