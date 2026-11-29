import "server-only";
import sharp from "sharp";
import {
  imageContentType,
  maxImageInputBytes,
  maxImageObjectBytes,
  maxImagePixels,
} from "./schemas";

export type ProcessedImage = Readonly<{
  name: "source" | "360" | "720" | "1200";
  bytes: Buffer;
  width: number;
  height: number;
  contentType: "image/webp";
}>;

/** Decode and re-encode every image; unmodified input bytes are never retained. */
export async function processImage(
  input: Uint8Array,
  declaredType: string,
): Promise<ProcessedImage[]> {
  const type = imageContentType.safeParse(declaredType);
  if (!type.success) throw new Error("Choose a JPEG, PNG or WebP image.");
  if (!input.byteLength || input.byteLength > maxImageInputBytes)
    throw new Error("Each image must be no larger than 10 MB.");
  const bytes = Buffer.from(input);
  const signature =
    type.data === "image/jpeg"
      ? bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
      : type.data === "image/png"
        ? bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : bytes.subarray(0, 4).toString() === "RIFF" &&
          bytes.subarray(8, 12).toString() === "WEBP";
  if (!signature)
    throw new Error("The image contents do not match its file type.");
  try {
    const metadata = await sharp(bytes, {
      limitInputPixels: maxImagePixels,
      failOn: "warning",
    }).metadata();
    const format = {
      "image/jpeg": "jpeg",
      "image/png": "png",
      "image/webp": "webp",
    }[type.data];
    if (
      metadata.format !== format ||
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > maxImagePixels ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new Error("Invalid image geometry or animation.");
    }
    const outputs: ProcessedImage[] = [];
    for (const [name, edge] of [
      ["source", 2400],
      ["360", 360],
      ["720", 720],
      ["1200", 1200],
    ] as const) {
      const output = await sharp(bytes, {
        limitInputPixels: maxImagePixels,
        failOn: "warning",
      })
        .rotate()
        .resize({
          width: edge,
          height: edge,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: name === "source" ? 85 : 80 })
        .toBuffer({ resolveWithObject: true });
      if (output.data.byteLength > maxImageObjectBytes)
        throw new Error("Normalized image exceeds the private storage limit.");
      outputs.push({
        name,
        bytes: output.data,
        width: output.info.width,
        height: output.info.height,
        contentType: "image/webp",
      });
    }
    return outputs;
  } catch {
    throw new Error(
      "This image could not be processed. Use a non-animated JPEG, PNG or WebP within 40 million pixels.",
    );
  }
}
