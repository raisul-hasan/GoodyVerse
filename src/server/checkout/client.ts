import { z } from "zod";
import { poishaSchema } from "../commerce/schemas";
z.config({ jitless: true });
export class CommerceClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}
export async function commerceRequest<T>(
  path: string,
  data: unknown | undefined,
  schema: z.ZodType<T>,
): Promise<T> {
  if (!/^\/api\/(checkout|orders|addresses)\/[a-z-]+$/.test(path))
    throw new Error("Invalid commerce request.");
  let response: Response;
  try {
    response = await fetch(path, {
      method: data === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: data === undefined ? {} : { "content-type": "application/json" },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
  } catch {
    throw new CommerceClientError(
      "The connection was interrupted. Keep this page open and retry the same request.",
      0,
    );
  }
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new CommerceClientError(
      "The server response could not be read. Retry this request.",
      503,
    );
  }
  const envelope = z
    .object({ ok: z.boolean(), error: z.string().max(500).optional() })
    .safeParse(value);
  if (!response.ok || !envelope.success || !envelope.data.ok)
    throw new CommerceClientError(
      envelope.success
        ? (envelope.data.error ?? "Please try again.")
        : "Please try again.",
      response.status,
    );
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new CommerceClientError(
      "The server response could not be read. Retry this request.",
      503,
    );
  return parsed.data;
}
export const deliveryChoicesReplySchema = z.object({
  ok: z.literal(true),
  choices: z.strictObject({
    divisions: z.array(z.string()),
    districts: z.array(z.string()),
    areas: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  }),
});
export const checkoutStateReplySchema = deliveryChoicesReplySchema.extend({
  ready: z.boolean(),
  customer: z.boolean(),
  email: z.email().nullable(),
});
const lineSchema = z.strictObject({
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(10),
  unitPricePoisha: poishaSchema,
  subtotalPoisha: poishaSchema,
  vatPoisha: poishaSchema,
  addedVatPoisha: poishaSchema,
  totalPoisha: poishaSchema,
});
export const checkoutQuoteReplySchema = z.object({
  ok: z.literal(true),
  quote: z.strictObject({
    quoteDigest: z.string().regex(/^[a-f0-9]{64}$/),
    quoteIssuedAt: z.number().int().nonnegative(),
    totals: z.strictObject({
      subtotalPoisha: poishaSchema,
      deliveryPoisha: poishaSchema,
      vatPoisha: poishaSchema,
      addedVatPoisha: poishaSchema,
      totalPoisha: poishaSchema,
      units: z.number().int().nonnegative(),
      lines: z.array(lineSchema),
    }),
    lines: z.array(
      z.strictObject({
        variantId: z.uuid(),
        title: z.string(),
        label: z.string(),
        quantity: z.number().int(),
      }),
    ),
    delivery: z.strictObject({
      name: z.string(),
      minDays: z.number().int(),
      maxDays: z.number().int(),
    }),
    vatMode: z.enum(["none", "inclusive", "exclusive"]),
    deliveryVatMode: z.enum(["none", "inclusive", "exclusive"]),
    vatRateBps: z.number().int(),
    terms: z.strictObject({ title: z.string(), slug: z.string().nullable() }),
    returns: z.strictObject({ title: z.string(), slug: z.string().nullable() }),
  }),
});
export type CheckoutQuote = z.infer<typeof checkoutQuoteReplySchema>["quote"];
export const checkoutPlacedReplySchema = z.object({
  ok: z.literal(true),
  orderId: z.uuid(),
  duplicate: z.boolean(),
});
