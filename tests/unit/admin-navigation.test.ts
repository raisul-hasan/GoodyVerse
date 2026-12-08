import { describe, expect, it } from "vitest";
import {
  adminNavigation,
  currentAdminPage,
  isAdminPath,
} from "../../src/lib/admin-navigation";
describe("admin navigation boundaries", () => {
  it("hides unavailable catalog launch operations without changing legacy destinations", () => {
    const links = adminNavigation(true, true).flatMap((group) =>
      group.items.map((item) => item.href),
    );
    for (const href of [
      "/admin/orders",
      "/admin/commerce",
      "/admin/delivery",
      "/admin/dev/auth-mail",
    ])
      expect(links).not.toContain(href);
    expect(links).toContain("/admin/products");
    expect(links).toContain("/admin/inventory");
    expect(links).toContain("/admin/content/homepage");
    expect(currentAdminPage("/admin/orders", false, true)).toBeNull();
  });
  it("identifies only the administration route boundary", () => {
    for (const route of [
      "/admin",
      "/admin/products/new",
      "/admin/content/pages/123",
    ])
      expect(isAdminPath(route)).toBe(true);
    for (const route of [
      "/",
      "/shop",
      "/administration",
      "/administer",
      "/sign-in/admin",
      "/product/admin-notes",
    ])
      expect(isAdminPath(route)).toBe(false);
  });
  it("keeps overview exact and selects the existing parent for nested editors", () => {
    expect(currentAdminPage("/admin")?.label).toBe("Overview");
    expect(currentAdminPage("/admin/products/new")?.href).toBe(
      "/admin/products",
    );
    expect(currentAdminPage("/admin/content/pages/123")?.label).toBe("Pages");
    expect(currentAdminPage("/admin/orders/123")?.group).toBe("Operations");
    expect(currentAdminPage("/admin/products-extra")).toBeNull();
    expect(currentAdminPage("/shop")).toBeNull();
  });
  it("exposes email preview only under its existing feature condition", () => {
    const links = (enabled: boolean) =>
      adminNavigation(enabled).flatMap((group) =>
        group.items.map((item) => item.href),
      );
    expect(links(false)).not.toContain("/admin/dev/auth-mail");
    expect(links(true)).toContain("/admin/dev/auth-mail");
    expect(currentAdminPage("/admin/dev/auth-mail", true)?.label).toBe(
      "Email preview",
    );
    expect(currentAdminPage("/admin/dev/auth-mail", false)).toBeNull();
  });
  it("retains all existing destinations exactly once without unfinished features", () => {
    const links = adminNavigation().flatMap((group) =>
      group.items.map((item) => item.href),
    );
    expect(new Set(links).size).toBe(links.length);
    expect(links).toEqual(
      expect.arrayContaining([
        "/admin/products",
        "/admin/catalog",
        "/admin/collections",
        "/admin/media",
        "/admin/inventory",
        "/admin/content/homepage",
        "/admin/content/pages",
        "/admin/content/navigation",
        "/admin/settings",
        "/admin/audit",
        "/admin/orders",
        "/admin/commerce",
        "/admin/delivery",
      ]),
    );
    expect(links).not.toContain("/admin/marketing");
  });
});
