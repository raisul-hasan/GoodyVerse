import { z } from "zod";
import { contentBlocksSchema } from "../../lib/content-blocks";
import { isSafeLink } from "../../lib/links";
import {
  contentMediaSchema,
  entityIdSchema,
  slugSchema,
  versionSchema,
} from "../catalog/schemas";

const text = (maximum: number) => z.string().trim().max(maximum);
const nullableText = (maximum: number) =>
  z.union([text(maximum), z.null()]).transform((value) => value || null);
const internalLink = z
  .string()
  .max(2048)
  .refine((value) => isSafeLink(value), "Choose a safe link inside this shop.");
const optionalLink = z.union([
  internalLink,
  z.literal("").transform(() => null),
  z.null(),
]);
const optionalSlug = z.union([
  slugSchema,
  z.literal("").transform(() => null),
  z.null(),
]);
const uniqueIds = z
  .array(entityIdSchema)
  .max(50)
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Choose each item only once.",
  );
const order = z.number().int().min(0).max(2_147_483_646);
export const cmsKindSchema = z.enum([
  "homepage",
  "page",
  "navigation",
  "settings",
  "banner",
]);
export type CmsKind = z.infer<typeof cmsKindSchema>;
export const socialLinkHosts = [
  "facebook.com",
  "www.facebook.com",
  "instagram.com",
  "www.instagram.com",
] as const;
const socialLinkSchema = z.strictObject({
  label: text(100).min(1),
  href: z
    .string()
    .refine(
      (value) =>
        !value.startsWith("/") &&
        !value.startsWith("#") &&
        isSafeLink(value, socialLinkHosts),
      "Use an approved Facebook or Instagram HTTPS link.",
    ),
});
export const navigationItemSchema = z.strictObject({
  id: entityIdSchema.optional(),
  label: text(100).min(1),
  href: internalLink,
  parentId: entityIdSchema.nullable(),
  isActive: z.boolean(),
});
const homepageFields = {
  kind: z.literal("homepage"),
  key: slugSchema,
  type: z.enum([
    "hero",
    "announcement",
    "products",
    "categories",
    "collections",
    "editorial",
  ]),
  title: text(250),
  text: text(1000),
  eyebrow: text(100).default(""),
  body: contentBlocksSchema,
  imageMediaId: entityIdSchema.nullable(),
  ctaLabel: text(100),
  ctaHref: optionalLink,
  secondaryCtaLabel: text(100).default(""),
  secondaryCtaHref: optionalLink.default(null),
  productIds: uniqueIds,
  categoryIds: uniqueIds,
  collectionIds: uniqueIds,
  sortOrder: order,
};
const pageFields = {
  kind: z.literal("page"),
  title: text(250),
  slug: optionalSlug,
  body: contentBlocksSchema,
  seoTitle: nullableText(150),
  seoDescription: nullableText(300),
};
const navigationFields = {
  kind: z.literal("navigation"),
  key: z.enum(["header", "mobile", "footer"]),
  name: text(250),
  items: z.array(navigationItemSchema).max(100),
};
const settingsFields = {
  kind: z.literal("settings"),
  key: z.literal("store"),
  businessName: text(250),
  tagline: text(500),
  address: text(1000),
  phone: text(50).refine(
    (value) => value === "" || /^[+\d][\d ()-]{2,49}$/.test(value),
    "Enter a valid public phone number.",
  ),
  email: z.union([z.email(), z.literal("")]),
  hours: text(1000),
  socialLinks: z.array(socialLinkSchema).max(10),
};
const bannerFields = {
  kind: z.literal("banner"),
  placement: z.enum(["announcement", "homepage"]),
  title: text(250),
  text: text(1000),
  imageMediaId: entityIdSchema.nullable(),
  linkUrl: optionalLink,
};
const inputIdentity = { id: entityIdSchema.optional(), version: versionSchema };
export const cmsSaveSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...inputIdentity, ...homepageFields }),
  z.strictObject({ ...inputIdentity, ...pageFields }),
  z.strictObject({ ...inputIdentity, ...navigationFields }),
  z.strictObject({ ...inputIdentity, ...settingsFields }),
  z.strictObject({ ...inputIdentity, ...bannerFields }),
]);
const identity = {
  schema: z.literal(1),
  id: entityIdSchema,
  media: z.array(contentMediaSchema).max(101),
};
export const cmsSnapshotSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...identity, ...homepageFields }),
  z.strictObject({ ...identity, ...pageFields }),
  z.strictObject({
    ...identity,
    ...navigationFields,
    items: z
      .array(navigationItemSchema.extend({ id: entityIdSchema }))
      .max(100),
  }),
  z.strictObject({ ...identity, ...settingsFields }),
  z.strictObject({ ...identity, ...bannerFields }),
]);
export type CmsSnapshot = z.infer<typeof cmsSnapshotSchema>;
export type CmsSaveInput = z.infer<typeof cmsSaveSchema>;
export const cmsIdentitySchema = z.strictObject({
  kind: cmsKindSchema,
  id: entityIdSchema,
});
export const cmsPublicationSchema = cmsIdentitySchema.extend({
  version: versionSchema,
  operation: z.enum(["publish", "archive"]),
});
const reservedSlugs = new Set([
  "admin",
  "api",
  "shop",
  "search",
  "product",
  "category",
  "collections",
  "cart",
  "favorites",
  "checkout",
  "track-order",
  "order-confirmation",
  "account",
  "sign-in",
  "dev",
  "robots",
  "sitemap",
]);
export function isEditorialSlug(slug: string): boolean {
  return slugSchema.safeParse(slug).success && !reservedSlugs.has(slug);
}
export function cmsMediaIds(draft: CmsSnapshot | CmsSaveInput): string[] {
  return [
    ...new Set([
      ...("imageMediaId" in draft && draft.imageMediaId
        ? [draft.imageMediaId]
        : []),
      ...("body" in draft
        ? draft.body.flatMap((block) =>
            block.type === "image" ? [block.mediaAssetId] : [],
          )
        : []),
    ]),
  ];
}
