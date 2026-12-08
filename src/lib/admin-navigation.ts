export type AdminNavItem = Readonly<{
  label: string;
  href: string;
  description: string;
}>;
export type AdminNavGroup = Readonly<{
  label: string;
  items: readonly AdminNavItem[];
}>;

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
export function adminNavigation(
  emailPreview = false,
  catalogOnly = false,
): readonly AdminNavGroup[] {
  return [
    {
      label: "Workspace",
      items: [
        {
          label: "Overview",
          href: "/admin",
          description: "Your shop at a glance",
        },
      ],
    },
    {
      label: "Catalog",
      items: [
        {
          label: "Products",
          href: "/admin/products",
          description: "Books and stationery",
        },
        {
          label: "Authors & categories",
          href: "/admin/catalog",
          description: "Authors, categories and tags",
        },
        {
          label: "Collections",
          href: "/admin/collections",
          description: "Curated groups of products",
        },
        {
          label: "Images",
          href: "/admin/media",
          description: "Product and website images",
        },
        {
          label: "Inventory",
          href: "/admin/inventory",
          description: "Stock and adjustments",
        },
      ],
    },
    {
      label: "Website",
      items: [
        {
          label: "Homepage",
          href: "/admin/content/homepage",
          description: "Sections and announcements",
        },
        {
          label: "Pages",
          href: "/admin/content/pages",
          description: "About, FAQ and policies",
        },
        {
          label: "Menus",
          href: "/admin/content/navigation",
          description: "Header and footer links",
        },
      ],
    },
    {
      label: "Operations",
      items: [
        {
          label: "Orders",
          href: "/admin/orders",
          description: "Orders and fulfilment",
        },
        {
          label: "Checkout policy",
          href: "/admin/commerce",
          description: "Checkout and COD rules",
        },
        {
          label: "Delivery zones",
          href: "/admin/delivery",
          description: "Areas, fees and delivery times",
        },
      ],
    },
    {
      label: "Administration",
      items: [
        {
          label: "Store settings",
          href: "/admin/settings",
          description: "Shop and contact information",
        },
        {
          label: "Activity",
          href: "/admin/audit",
          description: "Recorded administrator changes",
        },
        ...(emailPreview
          ? [
              {
                label: "Email preview",
                href: "/admin/dev/auth-mail",
                description: "Private development messages",
              },
            ]
          : []),
      ],
    },
  ]
    .filter((group) => !catalogOnly || group.label !== "Operations")
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !catalogOnly || !item.href.startsWith("/admin/dev/"),
      ),
    }));
}
export function currentAdminPage(
  pathname: string,
  emailPreview = false,
  catalogOnly = false,
) {
  return (
    adminNavigation(emailPreview, catalogOnly)
      .flatMap((group) =>
        group.items.map((item) => ({ ...item, group: group.label })),
      )
      .filter((item) =>
        item.href === "/admin"
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href + "/"),
      )
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
