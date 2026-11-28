import { NextResponse } from "next/server";
import { parseEnvironment } from "./server/config/env-schema";

/** Reject before streaming starts: a rendered notFound() can otherwise send HTTP 200. */
export function proxy() {
  const environment = parseEnvironment(process.env);
  if (
    process.env.NODE_ENV !== "development" ||
    environment.APP_ENV !== "local"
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
  return NextResponse.next();
}

export const config = { matcher: ["/dev/components/:path*"] };
