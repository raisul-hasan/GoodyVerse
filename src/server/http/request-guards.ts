import "server-only";
import type { z } from "zod";
import { guardRequestSchema, type GuardDecision } from "./guard-protocol";
import { customerAccountsEnabled, checkoutEnabled } from "../config/env";
import { getCustomerServices } from "../customer-auth/service";
import { readCustomerSession } from "../customer-auth/session";
import { readPasswordSession } from "../auth/admin-session";
import { canPerformAdminAction } from "../auth/permissions";
import { getPublishedPage } from "../cms/public";
import { resolveOrderAuthority } from "../orders/access";
import { readOrder } from "../orders/read";
import { getDatabase } from "../db/client";
import { CommerceError } from "../commerce/policy";
import {
  getPublishedProductBySlug,
  getPublishedCategoryBySlug,
  getPublishedCollectionSnapshot,
} from "../catalog/public";

const entrypoints = new Set([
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
/** Same authoritative decisions as the original proxy; native/DB dependencies stay in Node. */
export async function evaluateRequestGuards(
  input: z.infer<typeof guardRequestSchema>,
): Promise<GuardDecision> {
  const { pathname: path, method } = input;
  const headers = new Headers(input.headers);
  const single = /^\/([^/]+)\/?$/.exec(path)?.[1];
  const catalog = /^\/(product|category|collections)\/([^/]+)\/?$/.exec(path);
  try {
    if (
      (method === "GET" || method === "HEAD") &&
      ((single && !entrypoints.has(single)) || catalog)
    ) {
      const exists = catalog
        ? await (catalog[1] === "product"
            ? getPublishedProductBySlug(catalog[2])
            : catalog[1] === "category"
              ? getPublishedCategoryBySlug(catalog[2])
              : getPublishedCollectionSnapshot(catalog[2]))
        : await getPublishedPage(single!);
      if (!exists) return { kind: "not-found", page: true };
    }
    if (path.startsWith("/admin/dev/auth-mail") && !customerAccountsEnabled())
      return { kind: "not-found" };
    if (path.replace(/\/$/, "") === "/checkout" && !checkoutEnabled())
      return { kind: "not-found" };
    const confirmation =
      /^\/(?:order-confirmation|account\/orders)\/([^/]+)\/?$/.exec(path);
    if (confirmation && (method === "GET" || method === "HEAD")) {
      try {
        const authority = await resolveOrderAuthority(headers, getDatabase());
        await readOrder(authority, { id: confirmation[1] });
      } catch (error) {
        return {
          kind:
            error instanceof CommerceError && error.status < 500
              ? "not-found"
              : "unavailable",
        };
      }
    }
    if (path === "/account" || path.startsWith("/account/")) {
      const session = customerAccountsEnabled()
        ? await readCustomerSession(headers, await getCustomerServices())
        : null;
      if (!session) return { kind: "redirect", location: "/sign-in" };
    }
    if (path === "/admin" || path.startsWith("/admin/")) {
      const session = await readPasswordSession(headers);
      if (!session) return { kind: "redirect", location: "/sign-in/admin" };
      if (!session.user.twoFactorEnabled || !session.user.twoFactor?.verifiedAt)
        return { kind: "redirect", location: "/sign-in/admin/enroll" };
      if (
        !canPerformAdminAction(
          { user: session.user, session, assurance: session.assurance },
          "catalog.read",
        )
      )
        return { kind: "redirect", location: "/sign-in/admin/two-factor" };
    }
    return { kind: "allow" };
  } catch {
    return { kind: "unavailable" };
  }
}
