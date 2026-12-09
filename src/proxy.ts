import { NextRequest, NextResponse } from "next/server";
import { parseEnvironment } from "./server/config/env-schema";
import { readProxyEnvironment } from "./config/proxy-environment";
import {
  catalogFeatureDisabled,
  validateHostedEnvironment,
  HostedCatalogConfigurationError,
} from "./config/catalog-release";
import {
  guardDecisionSchema,
  guardRequestSchema,
  signGuardBody,
} from "./server/http/guard-protocol";

/** Reject before streaming starts: a rendered notFound() can otherwise send HTTP 200. */
export async function proxy(request: NextRequest) {
  let configurationFailure: HostedCatalogConfigurationError | undefined;
  let input: Readonly<Record<string, string | undefined>>;
  let hostedRuntime = false;
  try {
    const snapshot = readProxyEnvironment();
    input = snapshot.values;
    hostedRuntime = snapshot.hosted;
  } catch (error) {
    if (!(error instanceof HostedCatalogConfigurationError)) throw error;
    configurationFailure = error;
    input = { NODE_ENV: process.env.NODE_ENV };
  }
  const environment = parseEnvironment(input);
  if (
    request.nextUrl.pathname.startsWith("/dev/components") &&
    (input.NODE_ENV !== "development" || environment.APP_ENV !== "local")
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
  if (
    !configurationFailure &&
    (hostedRuntime || input.APP_ENV === "production")
  ) {
    try {
      validateHostedEnvironment(input);
    } catch (error) {
      if (!(error instanceof HostedCatalogConfigurationError)) throw error;
      configurationFailure = error;
    }
  }
  const nonce = btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
  );
  const development = input.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    development
      ? "style-src 'self' 'unsafe-inline'"
      : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${development ? " ws: wss:" : ""}${!configurationFailure && environment.APP_ENV === "production" && request.nextUrl.pathname.startsWith("/admin") ? " " + input.SUPABASE_URL + "/storage/v1/object/upload/sign/goody-verse-quarantine/" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  let response = NextResponse.next({ request: { headers } });
  const path = request.nextUrl.pathname;
  if (configurationFailure) {
    const reference = configurationFailure.reference;
    console.error(`[catalog-configuration] ${reference}`);
    response = new NextResponse(
      `The shop is temporarily unavailable. Reference: ${reference}.${configurationFailure.detail ? ` Diagnostic: ${configurationFailure.detail}.` : ""}`,
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Goody-Verse-Config-Error": reference,
          ...(configurationFailure.detail
            ? { "X-Goody-Verse-Config-Detail": configurationFailure.detail }
            : {}),
        },
      },
    );
  } else if (
    environment.LAUNCH_MODE === "catalog" &&
    catalogFeatureDisabled(path)
  ) {
    response = new NextResponse("Not found.", { status: 404 });
  } else if (
    path !== "/api/internal/request-guard" &&
    (/^\/(?:admin|account|checkout|order-confirmation)(?:\/|$)/.test(path) ||
      /^\/(?:product|category|collections)\/[^/]+\/?$/.test(path) ||
      /^\/[^/]+\/?$/.test(path))
  ) {
    try {
      const selected: Record<string, string> = {};
      for (const name of [
        "cookie",
        "origin",
        "sec-fetch-site",
        "x-goody-verse-client-ip",
        "x-goody-verse-client-time",
        "x-goody-verse-client-nonce",
        "x-goody-verse-client-proof",
      ]) {
        const value = request.headers.get(name);
        if (value !== null) selected[name] = value;
      }
      const body = JSON.stringify(
        guardRequestSchema.parse({
          pathname: path,
          method: request.method,
          headers: selected,
        }),
      );
      let base = new URL(input.BETTER_AUTH_URL ?? "");
      if (environment.APP_ENV === "local") {
        base = new URL(request.url);
        if (
          !["127.0.0.1", "localhost"].includes(base.hostname) ||
          !["3001", "3101"].includes(base.port)
        )
          throw new Error();
        base.protocol = "http:";
      }
      const reply = await fetch(new URL("/api/internal/request-guard", base), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(await signGuardBody(body, input.HOST_REQUEST_GUARD_KEY ?? "")),
        },
        body,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (!reply.ok) throw new Error();
      const decision = guardDecisionSchema.parse(await reply.json());
      if (decision.kind === "not-found")
        response = decision.page
          ? NextResponse.rewrite(new URL("/_not-found", base), {
              status: 404,
              request: { headers },
            })
          : new NextResponse("Not found.", {
              status: 404,
              headers: { "Cache-Control": "no-store" },
            });
      else if (decision.kind === "unavailable") throw new Error();
      else if (decision.kind === "redirect")
        response = NextResponse.redirect(
          new URL(decision.location, input.BETTER_AUTH_URL),
        );
    } catch {
      response = new NextResponse(
        "The shop is temporarily unavailable. Please try again.",
        { status: 503, headers: { "Cache-Control": "no-store" } },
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
    configurationFailure ||
    /^\/(?:admin|sign-in|account|cart|favorites|checkout|track-order|order-confirmation|api\/internal|api\/checkout|api\/orders|api\/addresses|api\/shopping|api\/auth|api\/admin|api\/customer-auth)/.test(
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
