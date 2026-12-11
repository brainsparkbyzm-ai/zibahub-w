import { NextResponse } from "next/server";
import { createCspNonce, createContentSecurityPolicy } from "@/lib/security-headers";
import type { NextRequest } from "next/server";
import {
  LEGACY_SESSION_COOKIE,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/session-edge";

function isProtectedPath(pathname: string) {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/jobs/saved" ||
    pathname === "/jobs/alerts" ||
    /^\/jobs\/[^/]+\/apply$/.test(pathname) ||
    pathname === "/employers/post" ||
    pathname === "/employer" ||
    pathname.startsWith("/employer/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

function applyResponseSecurity(
  response: NextResponse,
  csp: string,
  legacyToken?: string,
  migrateLegacy = false,
) {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "0");

  if (migrateLegacy && legacyToken && process.env.NODE_ENV === "production") {
    response.cookies.set(SESSION_COOKIE, legacyToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    response.cookies.delete(LEGACY_SESSION_COOKIE);
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = createCspNonce();
  const csp = createContentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Next.js reads this request-side policy and attaches the nonce to its
  // framework scripts; the same policy is also sent to the browser below.
  requestHeaders.set("Content-Security-Policy", csp);

  if (pathname === "/employers/post") {
    return applyResponseSecurity(
      NextResponse.redirect(new URL("/employer/jobs/new", request.url)),
      csp,
    );
  }

  const primaryToken = request.cookies.get(SESSION_COOKIE)?.value;
  const legacyToken =
    SESSION_COOKIE !== LEGACY_SESSION_COOKIE
      ? request.cookies.get(LEGACY_SESSION_COOKIE)?.value
      : undefined;
  const token = primaryToken ?? legacyToken;
  const claims = await verifySessionToken(token);
  const protectedPath = isProtectedPath(pathname);

  if (protectedPath && !claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", pathname);
    return applyResponseSecurity(NextResponse.redirect(url), csp);
  }

  if (protectedPath && pathname.startsWith("/admin") && claims?.role !== "ADMIN") {
    return applyResponseSecurity(
      NextResponse.redirect(new URL("/dashboard", request.url)),
      csp,
    );
  }

  if (protectedPath && pathname.startsWith("/employer") && claims?.role === "USER") {
    return applyResponseSecurity(
      NextResponse.redirect(new URL("/dashboard", request.url)),
      csp,
    );
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  return applyResponseSecurity(
    response,
    csp,
    legacyToken,
    Boolean(legacyToken && claims && !primaryToken),
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
