import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  LEGACY_SESSION_COOKIE,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/session-edge";

function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes));
}

function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://js.stripe.com`,
    `style-src 'self' 'nonce-${nonce}' 'unsafe-inline'`,
    "style-src-attr 'unsafe-inline'",
    "script-src-attr 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' https://api.stripe.com https://*.stripe.com",
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com",
    "form-action 'self' https://checkout.stripe.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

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
  const nonce = createNonce();
  const csp = contentSecurityPolicy(nonce);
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
