import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import {
  cmsSnapshotSchema,
  isEditorialSlug,
  type CmsKind,
  type CmsSnapshot,
} from "./schemas";
export async function getPublishedContent(
  kind: CmsKind,
  database: DatabaseClient = getDatabase(),
): Promise<CmsSnapshot[]> {
  const query = {
    where: { status: "published" as const, publishedAt: { lte: new Date() } },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
  };
  const rows =
    kind === "homepage"
      ? await database.homepageSection.findMany(query)
      : kind === "page"
        ? await database.page.findMany(query)
        : kind === "navigation"
          ? await database.navigationMenu.findMany(query)
          : kind === "settings"
            ? await database.setting.findMany(query)
            : await database.banner.findMany(query);
  return rows.flatMap((row) => {
    const result = cmsSnapshotSchema.safeParse(row.publishedSnapshot?.data);
    return result.success &&
      result.data.id === row.id &&
      result.data.kind === kind
      ? [result.data]
      : [];
  });
}
export async function getPublishedPage(
  slug: string,
  database: DatabaseClient = getDatabase(),
) {
  if (!isEditorialSlug(slug)) return null;
  const row = await database.page.findFirst({
    where: {
      publishedSlug: slug,
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
  });
  const result = cmsSnapshotSchema.safeParse(row?.publishedSnapshot?.data);
  return row &&
    result.success &&
    result.data.kind === "page" &&
    result.data.id === row.id &&
    result.data.slug === slug
    ? result.data
    : null;
}
export async function getPublishedHomepage(
  database: DatabaseClient = getDatabase(),
) {
  const sections = await getPublishedContent("homepage", database);
  return sections
    .filter((section) => section.kind === "homepage")
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
}
export async function getPublishedNavigation(
  key: "header" | "mobile" | "footer",
  database: DatabaseClient = getDatabase(),
) {
  const menus = await getPublishedContent("navigation", database);
  const menu = menus.find(
    (item) => item.kind === "navigation" && item.key === key,
  );
  return menu?.kind === "navigation"
    ? {
        ...menu,
        items: menu.items.filter((item) => {
          const seen = new Set<string>();
          let current: typeof item | undefined = item;
          while (current) {
            if (!current.isActive || seen.has(current.id)) return false;
            seen.add(current.id);
            if (!current.parentId) return true;
            current = menu.items.find(
              (parent) => parent.id === current?.parentId,
            );
          }
          return false;
        }),
      }
    : null;
}
export async function getPublishedStoreSettings(
  database: DatabaseClient = getDatabase(),
) {
  const settings = await getPublishedContent("settings", database);
  const store = settings.find(
    (item) => item.kind === "settings" && item.key === "store",
  );
  return store?.kind === "settings" ? store : null;
}
