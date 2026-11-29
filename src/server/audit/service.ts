import "server-only";
import { z } from "zod";
import type { Prisma } from "../db/client";
import { adminActions } from "../auth/permissions";
import { getDatabase } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";

const detailSchema = z
  .object({
    version: z.number().int().nonnegative().optional(),
    securityVersion: z.number().int().nonnegative().optional(),
    status: z
      .enum([
        "draft",
        "scheduled",
        "published",
        "archived",
        "pending",
        "ready",
        "failed",
      ])
      .optional(),
    role: z.literal("admin").optional(),
    twoFactorEnabled: z.boolean().optional(),
    changedFields: z
      .array(
        z.enum([
          "title",
          "slug",
          "summary",
          "description",
          "language",
          "isbn",
          "pages",
          "dimensions",
          "binding",
          "paper",
          "coverFinish",
          "genreNote",
          "publisherBrand",
          "seoTitle",
          "seoDescription",
          "isFeatured",
          "authorId",
          "categories",
          "tags",
          "variants",
          "images",
          "name",
          "bio",
          "portraitMediaId",
          "type",
          "parentId",
          "imageMediaId",
          "sortOrder",
          "isActive",
          "sku",
          "edition",
          "format",
          "color",
          "size",
          "pricePoisha",
          "compareAtPricePoisha",
          "weightGrams",
          "stock",
          "availability",
          "lowStockThreshold",
          "alt",
          "caption",
          "focalX",
          "focalY",
          "status",
          "body",
          "key",
          "content",
          "text",
          "linkUrl",
          "startsAt",
          "endsAt",
          "items",
          "value",
          "publishedSnapshotId",
          "publishedSlug",
          "twoFactorEnabled",
          "securityVersion",
        ]),
      )
      .max(50)
      .optional(),
    relatedId: z.uuid().optional(),
    movementId: z.uuid().optional(),
    publicationId: z.uuid().optional(),
    mediaAssetId: z.uuid().optional(),
    delta: z.number().int().optional(),
    stock: z.number().int().nonnegative().optional(),
  })
  .strict();
const eventSchema = z.enum([
  ...adminActions,
  "auth.bootstrap",
  "auth.password.accepted",
  "auth.enrollment.started",
  "auth.factor.verified",
  "auth.recovery.used",
  "auth.logout",
]);
const inputSchema = z
  .object({
    actorId: z.uuid(),
    action: eventSchema,
    entity: z.enum([
      "user",
      "session",
      "admin_two_factor",
      "product",
      "variant",
      "author",
      "category",
      "tag",
      "collection",
      "media_asset",
      "homepage_section",
      "banner",
      "page",
      "navigation_menu",
      "setting",
    ]),
    entityId: z.uuid().optional(),
    before: detailSchema.optional(),
    after: detailSchema.optional(),
  })
  .strict();

/** Only structural allowlisted metadata enters audit JSON, never credentials or personal data. */
export async function appendAudit(
  transaction: Prisma.TransactionClient,
  input: z.input<typeof inputSchema>,
) {
  const parsed = inputSchema.parse(input);
  const actor = await transaction.user.findUnique({
    where: { id: parsed.actorId },
    select: { role: true, status: true },
  });
  if (!actor || actor.role !== "admin" || actor.status !== "active")
    throw new Error("The audit actor is not authorized.");
  return transaction.auditLog.create({ data: parsed });
}

export async function readRecentActivity(sessionId: string) {
  return getDatabase().$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "audit.read");
    return transaction.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, action: true, entity: true, createdAt: true },
    });
  });
}
