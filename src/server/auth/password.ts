import "server-only";
import { hash, verify, type Options } from "@node-rs/argon2";
import { z } from "zod";

export const passwordSchema = z.string().min(12).max(128);
const options: Options = {
  // Argon2id is value 2; the binding's ambient const enum cannot be read in isolated modules.
  algorithm: 2,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
  outputLen: 32,
};

export async function hashPassword(password: string): Promise<string> {
  const result = passwordSchema.safeParse(password);
  if (!result.success)
    throw new Error("Use a password between 12 and 128 characters.");
  return hash(result.data, options);
}

export async function verifyPassword(input: {
  hash: string;
  password: string;
}): Promise<boolean> {
  if (
    !passwordSchema.safeParse(input.password).success ||
    !input.hash.startsWith("$argon2id$")
  )
    return false;
  try {
    return await verify(input.hash, input.password, options);
  } catch {
    return false;
  }
}
