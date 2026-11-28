import { z } from "zod";
import { isSafeLink } from "./links";

const shortText = z.string().trim().min(1).max(500);

/** Only these structured blocks can be rendered; arbitrary HTML is unsupported. */
export function createContentBlocksSchema(
  allowedExternalHosts: readonly string[] = [],
) {
  const safeHref = z
    .string()
    .refine(
      (value) => isSafeLink(value, allowedExternalHosts),
      "Use an internal link or an approved HTTPS destination.",
    );
  return z
    .array(
      z.discriminatedUnion("type", [
        z.strictObject({
          type: z.literal("paragraph"),
          text: z.string().trim().min(1).max(4_000),
        }),
        z.strictObject({
          type: z.literal("heading"),
          level: z.union([z.literal(2), z.literal(3)]),
          text: shortText,
        }),
        z.strictObject({
          type: z.literal("list"),
          ordered: z.boolean().default(false),
          items: z.array(shortText).min(1).max(50),
        }),
        z.strictObject({
          type: z.literal("link"),
          label: shortText,
          href: safeHref,
        }),
        z.strictObject({
          type: z.literal("image"),
          mediaAssetId: z.uuid(),
          caption: z.string().trim().max(500).optional(),
        }),
      ]),
    )
    .max(100);
}

export const contentBlocksSchema = createContentBlocksSchema();
export type ContentBlock = z.infer<typeof contentBlocksSchema>[number];
