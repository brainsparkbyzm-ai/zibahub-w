import { jwtVerify } from "jose";
import type { Role, SessionClaims } from "@/types/domain";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-zibahub_session" : "zibahub_session";
export const LEGACY_SESSION_COOKIE = "zibahub_session";

export async function verifySessionToken(token: string | undefined): Promise<SessionClaims | null> {
  const value = process.env.AUTH_SECRET;
  if (!token || !value || value.length < 32) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(value), { algorithms: ["HS256"] });
    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.sid !== "string" ||
      !payload.sid ||
      (payload.role !== "USER" && payload.role !== "EMPLOYER" && payload.role !== "ADMIN")
    ) return null;
    return {
      sub: payload.sub,
      sid: payload.sid,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}
