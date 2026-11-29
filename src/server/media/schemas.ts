import { z } from "zod";

export const maxImageInputBytes = 10_000_000;
export const maxImageObjectBytes = 6_000_000;
export const maxImagePixels = 40_000_000;
export const imageContentType = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
export type ImageContentType = z.infer<typeof imageContentType>;
export const mediaMetadataSchema = z
  .object({
    alt: z.string().trim().min(1, "Add a description of the image.").max(250),
    caption: z.string().trim().max(1000).default(""),
    focalX: z.number().int().min(0).max(100).default(50),
    focalY: z.number().int().min(0).max(100).default(50),
  })
  .strict();

export function validateObjectKey(key: string): void {
  if (!/^assets\/[0-9a-f-]{36}\/(source|360|720|1200)\.webp$/.test(key)) {
    throw new Error("Invalid private image identifier.");
  }
}
