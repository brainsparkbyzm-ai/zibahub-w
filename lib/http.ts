import { NextResponse } from "next/server";
import { AppError, jsonError } from "@/lib/errors";

const JSON_BODY_LIMIT = 1024 * 1024;
const FORM_BODY_LIMIT = 4 * 1024 * 1024;

export async function readBody(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) throw new AppError(403, "csrf", "This request was rejected.");
  if (new URL(origin).host !== host) throw new AppError(403, "csrf", "This request was rejected.");
  const type = request.headers.get("content-type") || "";
  const declaredLength = Number(request.headers.get("content-length") || 0);
  const isJson = type.includes("application/json");
  const limit = isJson ? JSON_BODY_LIMIT : FORM_BODY_LIMIT;
  if (declaredLength > limit) throw new AppError(413, "payload_too_large", "The submitted data is too large.");

  if (isJson) {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > limit) {
      throw new AppError(413, "payload_too_large", "The submitted data is too large.");
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new AppError(400, "invalid_body", "A JSON object is required.");
      }
      return parsed as Record<string, unknown>;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(400, "invalid_body", "The submitted JSON is invalid.");
    }
  }

  const form = await request.formData();
  let actualSize = 0;
  for (const [key, value] of form.entries()) {
    actualSize += new TextEncoder().encode(key).byteLength;
    actualSize += typeof value === "string" ? new TextEncoder().encode(value).byteLength : value.size;
    if (actualSize > limit) throw new AppError(413, "payload_too_large", "The submitted data is too large.");
  }
  return Object.fromEntries(form.entries()) as Record<string, unknown>;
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
