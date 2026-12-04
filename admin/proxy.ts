import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CONSOLE_ROLES = new Set([
  "super_admin",
  "tenant_admin",
  "admin",
  "instructor",
]);

function sanitizeCorrelationId(v: string | null): string {
  return v && v.length <= 64 && UUID_RE.test(v) ? v : crypto.randomUUID();
}

function buildCsp(): string {
  const dev = process.env.NODE_ENV !== "production";
  const apiOrigin = (() => {
    try {
      return process.env.NEXT_PUBLIC_SERVER_URI
        ? new URL(process.env.NEXT_PUBLIC_SERVER_URI).origin
        : "http://localhost:8000";
    } catch {
      return "http://localhost:8000";
    }
  })();
  const wsOrigin = apiOrigin.replace(/^http/, "ws");

  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://accounts.google.com https://js.stripe.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `connect-src 'self' ${apiOrigin} ${wsOrigin} https://accounts.google.com https://api.github.com https://api.stripe.com`,
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.googleusercontent.com https://avatars.githubusercontent.com https://randomuser.me",
    "font-src 'self' data: https://fonts.gstatic.com",
    "frame-src https://accounts.google.com https://js.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("Content-Security-Policy", buildCsp());
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  return res;
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

async function verifyEdgeJwt(
  token: string,
  secret: string
): Promise<{ valid: boolean; expired: boolean; payload: Record<string, any> | null }> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { valid: false, expired: false, payload: null };

    const [headerB64, payloadB64, sigB64] = parts;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const sigBytes = Uint8Array.from(decodeBase64Url(sigB64), (c) =>
      c.charCodeAt(0)
    );
    const dataBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const isValidSig = await crypto.subtle.verify("HMAC", key, sigBytes, dataBytes);
    if (!isValidSig) return { valid: false, expired: false, payload: null };

    const payload = JSON.parse(decodeBase64Url(payloadB64));
    const expired =
      typeof payload.exp === "number" && payload.exp <= Date.now() / 1000;

    return { valid: !expired, expired, payload };
  } catch {
    return { valid: false, expired: false, payload: null };
  }
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);

  // 1. Correlation ID propagation
  const correlationId = sanitizeCorrelationId(request.headers.get("x-request-id"));
  requestHeaders.set("x-request-id", correlationId);

  // 2. Anti-spoof: strip client-supplied tenant override unless verified super_admin
  const rawTenantHeader = requestHeaders.get("x-tenant-id");
  requestHeaders.delete("x-tenant-id");

  const nextWithHeaders = () => {
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set("x-request-id", correlationId);
    return applySecurityHeaders(res);
  };

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/api/auth")
  ) {
    return nextWithHeaders();
  }

  const accessToken =
    request.cookies.get("accessToken")?.value ||
    request.cookies.get("access_token")?.value;
  const refreshToken =
    request.cookies.get("refreshToken")?.value ||
    request.cookies.get("refresh_token")?.value;

  const secret = process.env.ACCESS_TOKEN;

  // Verify token if present & secret configured
  let tokenRole: string | null = null;
  let tokenValid = false;
  let tokenExpired = false;

  if (accessToken && secret) {
    const res = await verifyEdgeJwt(accessToken, secret);
    tokenValid = res.valid;
    tokenExpired = res.expired;
    tokenRole = res.payload?.role || null;
  } else if (accessToken && !secret) {
    // Fallback when ACCESS_TOKEN is not mirrored in Next.js env:
    // rely on backend jwt.verify while still requiring a session cookie at the edge.
    tokenValid = true;
  }

  if (tokenRole === "super_admin" && rawTenantHeader) {
    requestHeaders.set("x-tenant-id", rawTenantHeader);
  }

  // 3. Protect /admin/* routes server-side
  if (pathname.startsWith("/admin")) {
    const hasRefreshFallback = Boolean(refreshToken) && (tokenExpired || !accessToken);

    if (!tokenValid && !hasRefreshFallback) {
      const loginUrl = new URL("/", request.url);
      loginUrl.searchParams.set("auth", "login");
      loginUrl.searchParams.set("callbackUrl", pathname);
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }

    if (tokenValid && tokenRole && !CONSOLE_ROLES.has(tokenRole)) {
      return applySecurityHeaders(NextResponse.redirect(new URL("/", request.url)));
    }
  }

  return nextWithHeaders();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
