import { NextRequest, NextResponse } from "next/server";
import { customerAccountsEnabled, checkoutEnabled } from "./server/config/env";
import { getCustomerServices } from "./server/customer-auth/service";
import { readCustomerSession } from "./server/customer-auth/session";
import { randomBytes } from "node:crypto";
import { parseEnvironment } from "./server/config/env-schema";
import { readPasswordSession } from "./server/auth/admin-session";
import { canPerformAdminAction } from "./server/auth/permissions";
import { getPublishedPage } from "./server/cms/public";
import { resolveOrderAuthority } from "./server/orders/access";
import { readOrder } from "./server/orders/read";
import { getDatabase } from "./server/db/client";
import { CommerceError } from "./server/commerce/policy";
import {
  getPublishedProductBySlug,
  getPublishedCategoryBySlug,
  getPublishedCollectionSnapshot,
} from "./server/catalog/public";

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
  const singleSegment = /^\/([^/]+)\/?$/.exec(request.nextUrl.pathname)?.[1];
  const catalogPath = /^\/(product|category|collections)\/([^/]+)\/?$/.exec(
    request.nextUrl.pathname,
  );
  const applicationEntrypoints = new Set([
    "admin",
    "sign-in",
    "account",
    "cart",
    "favorites",
    "checkout",
    "track-order",
    "order-confirmation",
    "shop",
    "sale",
    "search",
    "category",
    "collections",
    "robots.txt",
    "favicon.ico",
    "_not-found",
  ]);
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    ((singleSegment && !applicationEntrypoints.has(singleSegment)) ||
      catalogPath)
  ) {
    try {
      const exists = catalogPath
        ? await (catalogPath[1] === "product"
            ? getPublishedProductBySlug(catalogPath[2])
            : catalogPath[1] === "category"
              ? getPublishedCategoryBySlug(catalogPath[2])
              : getPublishedCollectionSnapshot(catalogPath[2]))
        : await getPublishedPage(singleSegment!);
      if (!exists) {
        const destination = new URL("/_not-found", request.url);
        if (
          !["localhost", "127.0.0.1"].includes(destination.hostname) ||
          !["3001", "3101"].includes(destination.port)
        )
          throw new Error("Unexpected local app origin.");
        // TLS terminates at the approved loopback wrapper; Next's own backend is HTTP.
        // Keep this an internal rewrite rather than proxying HTTPS to its HTTP port.
        destination.protocol = "http:";
        response = NextResponse.rewrite(destination, {
          status: 404,
          request: { headers },
        });
        response.headers.set("Cache-Control", "no-store");
      }
    } catch {
      response = new NextResponse(
        "The shop is temporarily unavailable. Please try again.",
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
  }
  const unavailableInbox =
    request.nextUrl.pathname.startsWith("/admin/dev/auth-mail") &&
    !customerAccountsEnabled();
  if (
    request.nextUrl.pathname.replace(/\/$/, "") === "/checkout" &&
    !checkoutEnabled()
  )
    response = new NextResponse("Not found.", { status: 404 });
  const confirmation =
    /^\/(?:order-confirmation|account\/orders)\/([^/]+)\/?$/.exec(
      request.nextUrl.pathname,
    );
  if (confirmation && (request.method === "GET" || request.method === "HEAD")) {
    try {
      const authority = await resolveOrderAuthority(
        request.headers,
        getDatabase(),
      );
      await readOrder(authority, { id: confirmation[1] });
    } catch (error) {
      response = new NextResponse("Order unavailable.", {
        status:
          error instanceof CommerceError && error.status < 500 ? 404 : 503,
      });
    }
  }
  if (unavailableInbox)
    response = new NextResponse("Not found.", { status: 404 });
  if (
    request.nextUrl.pathname === "/account" ||
    request.nextUrl.pathname.startsWith("/account/")
  ) {
    try {
      const session = customerAccountsEnabled()
        ? await readCustomerSession(
            request.headers,
            await getCustomerServices(),
          )
        : null;
      if (!session)
        response = NextResponse.redirect(new URL("/sign-in", request.url));
    } catch {
      response = new NextResponse(
        "Customer accounts are temporarily unavailable.",
        { status: 503 },
      );
    }
  }
  if (
    !unavailableInbox &&
    (request.nextUrl.pathname === "/admin" ||
      request.nextUrl.pathname.startsWith("/admin/"))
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
    /^\/(?:admin|sign-in|account|cart|favorites|checkout|track-order|order-confirmation|api\/checkout|api\/orders|api\/addresses|api\/shopping|api\/auth|api\/admin|api\/customer-auth)/.test(
      request.nextUrl.pathname,
    )
  ) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Referrer-Policy", "no-referrer");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
