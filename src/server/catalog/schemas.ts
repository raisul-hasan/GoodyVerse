import { z } from "zod";
import { contentBlocksSchema } from "../../lib/content-blocks";
import { MAX_POISHA, parseTakaToPoisha } from "../../lib/money";

export const entityIdSchema = z.uuid();
export const versionSchema = z
  .number()
  .int()
  .min(0)
  .max(MAX_POISHA - 1);
export const productTypeSchema = z.enum(["book", "stationery"]);
export const slugSchema = z
  .string()
  .trim()
  .max(150)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens.",
  );
const optionalText = (maximum: number) =>
  z.string().trim().max(maximum).nullable().default(null);
const nullableSlug = z.union([
  slugSchema,
  z.literal("").transform(() => null),
  z.null(),
]);
export const amountSchema = z
  .string()
  .trim()
  .max(32)
  .transform((value, context) => {
    try {
      return parseTakaToPoisha(value);
    } catch {
      context.addIssue({
        code: "custom",
        message: "Enter a valid Tk amount with up to two decimal places.",
      });
      return z.NEVER;
    }
  });
const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9][A-Z0-9._-]{0,99}$/,
    "Use a unique SKU with letters, numbers, dots, hyphens or underscores.",
  );
const variantFields = {
  edition: optionalText(100),
  format: optionalText(100),
  color: optionalText(100),
  size: optionalText(100),
  availability: z.enum(["in_stock", "out_of_stock", "pre_order"]),
  weightGrams: z.number().int().positive().max(MAX_POISHA).nullable(),
  lowStockThreshold: z.number().int().nonnegative().max(MAX_POISHA).nullable(),
  isActive: z.boolean(),
};
export const variantInputSchema = z
  .strictObject({
    id: entityIdSchema.optional(),
    sku: skuSchema,
    ...variantFields,
    price: amountSchema,
    compareAtPrice: z
      .union([z.literal(""), z.null()])
      .transform(() => null)
      .or(amountSchema),
  })
  .superRefine((value, context) => {
    if (value.compareAtPrice !== null && value.compareAtPrice <= value.price)
      context.addIssue({
        code: "custom",
        path: ["compareAtPrice"],
        message: "Compare-at price must exceed the selling price.",
      });
  });
export const savedVariantSchema = z.strictObject({
  id: entityIdSchema,
  sku: skuSchema,
  ...variantFields,
  pricePoisha: z.number().int().nonnegative().max(MAX_POISHA),
  compareAtPricePoisha: z
    .number()
    .int()
    .nonnegative()
    .max(MAX_POISHA)
    .nullable(),
});
export const imageSelectionSchema = z.strictObject({
  mediaAssetId: entityIdSchema,
  variantId: entityIdSchema.nullable(),
  isPrimary: z.boolean(),
});
export const savedImageSchema = imageSelectionSchema.extend({
  alt: z.string().trim().min(1).max(250),
  caption: z.string().max(1000).nullable(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
});
export const contentMediaSchema = savedImageSchema.omit({
  variantId: true,
  isPrimary: true,
});
const productFields = {
  type: productTypeSchema,
  title: z.string().trim().max(250),
  slug: nullableSlug,
  summary: z.string().trim().max(1000),
  description: contentBlocksSchema,
  language: optionalText(100),
  isbn: optionalText(30),
  pages: z.number().int().positive().max(MAX_POISHA).nullable(),
  dimensions: optionalText(100),
  binding: optionalText(100),
  paper: optionalText(100),
  coverFinish: optionalText(100),
  genreNote: optionalText(250),
  publisherBrand: optionalText(200),
  seoTitle: optionalText(150),
  seoDescription: optionalText(300),
  isFeatured: z.boolean(),
  authorId: entityIdSchema.nullable(),
  categoryIds: z.array(entityIdSchema).max(30),
  tagIds: z.array(entityIdSchema).max(50),
};
export const productSaveSchema = z
  .strictObject({
    id: entityIdSchema,
    version: versionSchema,
    ...productFields,
    variants: z.array(variantInputSchema).max(100),
    images: z.array(imageSelectionSchema).max(30),
  })
  .superRefine((value, context) => {
    for (const field of ["categoryIds", "tagIds"] as const) {
      if (new Set(value[field]).size !== value[field].length)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Choose each item once.",
        });
    }
    if (
      new Set(value.variants.map((item) => item.sku)).size !==
      value.variants.length
    )
      context.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Each SKU must be unique.",
      });
    const imageKeys = value.images.map(
      (item) => item.mediaAssetId + ":" + (item.variantId ?? "product"),
    );
    if (new Set(imageKeys).size !== imageKeys.length)
      context.addIssue({
        code: "custom",
        path: ["images"],
        message: "Choose each image once per gallery.",
      });
    const primaryGroups = value.images
      .filter((item) => item.isPrimary)
      .map((item) => item.variantId ?? "product");
    if (new Set(primaryGroups).size !== primaryGroups.length)
      context.addIssue({
        code: "custom",
        path: ["images"],
        message: "Choose only one primary image per gallery.",
      });
  });
export const productSnapshotSchema = z.strictObject({
  schema: z.literal(1),
  id: entityIdSchema,
  ...productFields,
  variants: z.array(savedVariantSchema).max(100),
  images: z.array(savedImageSchema).max(30),
  media: z.array(contentMediaSchema).max(130).default([]),
});
export type ProductSnapshot = z.infer<typeof productSnapshotSchema>;
export type ProductSaveInput = z.input<typeof productSaveSchema>;
export const publicationInputSchema = z.strictObject({
  id: entityIdSchema,
  version: versionSchema,
});

const taxonomyFields = {
  kind: z.enum(["author", "category", "tag"]),
  name: z.string().trim().min(1).max(250),
  slug: nullableSlug,
  description: contentBlocksSchema,
  type: productTypeSchema.nullable(),
  parentId: entityIdSchema.nullable(),
  imageMediaId: entityIdSchema.nullable(),
  sortOrder: z.number().int().min(0).max(MAX_POISHA),
};
export const taxonomySaveSchema = z
  .strictObject({
    id: entityIdSchema.optional(),
    version: versionSchema,
    ...taxonomyFields,
  })
  .superRefine((value, context) => {
    if (
      (value.kind === "category" && value.type === null) ||
      (value.kind !== "category" &&
        (value.type !== null || value.parentId !== null)) ||
      (value.kind === "tag" &&
        (value.imageMediaId !== null || value.description.length > 0))
    )
      context.addIssue({
        code: "custom",
        message: "Check the fields for this catalog item type.",
      });
  });
export const taxonomySnapshotSchema = z.strictObject({
  schema: z.literal(1),
  id: entityIdSchema,
  ...taxonomyFields,
  media: z.array(contentMediaSchema).max(101).default([]),
});
export type TaxonomySnapshot = z.infer<typeof taxonomySnapshotSchema>;
export const taxonomyPublicationSchema = publicationInputSchema.extend({
  kind: taxonomyFields.kind,
  operation: z.enum(["publish", "archive"]),
});

const collectionFields = {
  name: z.string().trim().min(1).max(250),
  slug: nullableSlug,
  description: contentBlocksSchema,
  imageMediaId: entityIdSchema.nullable(),
  productIds: z
    .array(entityIdSchema)
    .max(200)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Choose each product only once.",
    ),
  isFeatured: z.boolean(),
  sortOrder: z.number().int().min(0).max(MAX_POISHA),
};
export const collectionSaveSchema = z.strictObject({
  id: entityIdSchema.optional(),
  version: versionSchema,
  ...collectionFields,
});
export const collectionSnapshotSchema = z.strictObject({
  schema: z.literal(1),
  id: entityIdSchema,
  ...collectionFields,
  media: z.array(contentMediaSchema).max(101),
});
export type CollectionSnapshot = z.infer<typeof collectionSnapshotSchema>;
export type CollectionSaveInput = z.input<typeof collectionSaveSchema>;
export const collectionPublicationSchema = publicationInputSchema.extend({
  operation: z.enum(["publish", "archive"]),
});

export const publicCatalogSchema = z
  .strictObject({
    q: z.string().trim().max(200).default(""),
    type: productTypeSchema.optional(),
    categoryId: entityIdSchema.optional(),
    authorId: entityIdSchema.optional(),
    tagId: entityIdSchema.optional(),
    ids: z.array(entityIdSchema).max(200).optional(),
    format: z.string().trim().max(100).optional(),
    color: z.string().trim().max(100).optional(),
    size: z.string().trim().max(100).optional(),
    minPrice: amountSchema.optional(),
    maxPrice: amountSchema.optional(),
    inStock: z.boolean().default(false),
    onSale: z.boolean().default(false),
    featured: z.boolean().default(false),
    sort: z
      .enum(["newest", "price-asc", "price-desc", "curated"])
      .default("newest"),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z
      .union([z.literal(9), z.literal(12), z.literal(24), z.literal(48)])
      .default(24),
  })
  .superRefine((value, context) => {
    if (value.sort === "curated" && !value.ids)
      context.addIssue({
        code: "custom",
        path: ["sort"],
        message: "Collection order requires a selected collection.",
      });
    if (
      value.minPrice !== undefined &&
      value.maxPrice !== undefined &&
      value.minPrice > value.maxPrice
    )
      context.addIssue({
        code: "custom",
        path: ["minPrice"],
        message: "The minimum price must not exceed the maximum price.",
      });
  });

export const publicCatalogCountSchema = z.strictObject({
  categoryId: entityIdSchema.optional(),
  ids: z.array(entityIdSchema).max(200).optional(),
  type: productTypeSchema.optional(),
});

export class CatalogError extends Error {}
export class EditConflictError extends CatalogError {
  constructor() {
    super(
      "This draft changed in another window. Reload it before saving again.",
    );
  }
}
export function parseCatalogInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new CatalogError(
      result.error.issues[0]?.message ?? "Check this form and try again.",
    );
  return result.data;
}
