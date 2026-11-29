import "server-only";
import { z } from "zod";
import type { DatabaseClient } from "../db/client";
import { keyedDigest } from "./crypto";

export class RateLimitError extends Error {
  constructor(public readonly retryAfter: number) {
    super("Too many attempts. Please try again later.");
  }
}
export type RateBucket = Readonly<{
  scope: string;
  identifier: string;
  limit: number;
  windowMs: number;
}>;
const bucketSchema = z.object({
  scope: z.string().regex(/^[a-z-]{1,40}$/),
  identifier: z.string().min(1).max(1000),
  limit: z.number().int().min(1).max(1000),
  windowMs: z.number().int().min(1000).max(86400000),
});

export async function reserveRateLimit(
  database: DatabaseClient,
  bucketInput: RateBucket,
  pepper: Uint8Array,
  now = Date.now(),
) {
  const bucket = bucketSchema.parse(bucketInput);
  const key = `${bucket.scope}:${keyedDigest(`rate:v1:${bucket.scope}:${bucket.identifier}`, pepper)}`;
  const row = await database.$transaction(async (transaction) => {
    await transaction.rateLimit.updateMany({
      where: { key, expiresAt: { lte: new Date(now) } },
      data: {
        count: 0,
        windowStart: new Date(now),
        expiresAt: new Date(now + bucket.windowMs),
      },
    });
    return transaction.rateLimit.upsert({
      where: { key },
      create: {
        key,
        count: 1,
        windowStart: new Date(now),
        expiresAt: new Date(now + bucket.windowMs),
      },
      update: { count: { increment: 1 } },
    });
  });
  if (row.count > bucket.limit)
    throw new RateLimitError(
      Math.max(1, Math.ceil((row.expiresAt.getTime() - now) / 1000)),
    );
  return key;
}

/** Successful authentication does not count as a failed attempt. */
export async function creditSuccessfulAttempt(
  database: DatabaseClient,
  keys: readonly string[],
) {
  for (const key of keys)
    await database.rateLimit.updateMany({
      where: { key, count: { gte: 1 } },
      data: { count: { decrement: 1 } },
    });
}
