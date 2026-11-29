import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { parseEnvironment } from "./server/config/env-schema";
import { readPasswordSession } from "./server/auth/admin-session";
import { canPerformAdminAction } from "./server/auth/permissions";

/** Reject before streaming starts: a rendered notFound() can otherwise send HTTP 200. */
export async function proxy(request: NextRequest) {
  const environment = parseEnvironment(process.env);
  if (
    request.nextUrl.pathname.startsWith("/dev/components") &&
    (process.env.NODE_ENV !== "development" || environment.APP_ENV !== "local")
  ) {
    return new NextResponse("Not found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const nonce = randomBytes(16).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    development
      ? "style-src 'self' 'unsafe-inline'"
      : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${development ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  let response = NextResponse.next({ request: { headers } });
  if (
    request.nextUrl.pathname === "/admin" ||
    request.nextUrl.pathname.startsWith("/admin/")
  ) {
    try {
      const session = await readPasswordSession(request.headers);
      const destination: string | null = !session
        ? "/sign-in/admin"
        : !session.user.twoFactorEnabled || !session.user.twoFactor?.verifiedAt
          ? "/sign-in/admin/enroll"
          : !canPerformAdminAction(
                { user: session.user, session, assurance: session.assurance },
                "catalog.read",
              )
            ? "/sign-in/admin/two-factor"
            : null;
      if (destination)
        response = NextResponse.redirect(new URL(destination, request.url));
    } catch {
      response = new NextResponse(
        "Admin is temporarily unavailable. Please try again.",
        { status: 503 },
      );
    }
  }
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (
    /^\/(?:admin|sign-in|api\/auth|api\/admin)/.test(request.nextUrl.pathname)
  ) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
