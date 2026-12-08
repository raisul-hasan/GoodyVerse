import "server-only";
import { maxImageObjectBytes, validateObjectKey } from "../schemas";
import type { StorageProvider } from "./storage-provider";
import { hostedDeployment } from "../../config/deployment";

export class SupabaseStorage implements StorageProvider {
  private readonly baseUrl: string;
  private readonly key: string;
  private readonly bucket = "goody-verse-media";
  constructor() {
    if (process.env.APP_ENV === "production") hostedDeployment();
    if (
      !["local", "production"].includes(process.env.APP_ENV ?? "") ||
      !process.env.SUPABASE_URL ||
      (process.env.APP_ENV === "local" &&
        process.env.SUPABASE_URL !==
          "https://nsbxedrbzdqikjowbusp.supabase.co") ||
      process.env.SUPABASE_STORAGE_BUCKET !== this.bucket ||
      !process.env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_")
    ) {
      throw new Error("Invalid development storage configuration.");
    }
    this.baseUrl = process.env.SUPABASE_URL;
    this.key = process.env.SUPABASE_SECRET_KEY;
  }
  async upload(key: string, bytes: Uint8Array, contentType: "image/webp") {
    validateObjectKey(key);
    if (
      contentType !== "image/webp" ||
      !bytes.byteLength ||
      bytes.byteLength > maxImageObjectBytes
    )
      throw new Error("The processed image exceeds the private storage limit.");
    try {
      const result = await fetch(
        `${this.baseUrl}/storage/v1/object/${this.bucket}/${key}`,
        {
          method: "POST",
          headers: {
            apikey: this.key,
            "content-type": contentType,
            "cache-control": "max-age=0",
            "x-upsert": "false",
          },
          body: Uint8Array.from(bytes),
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(30000),
        },
      );
      await result.body?.cancel();
      if (result.ok) return;
    } catch {
      /* Provider/transport errors must not expose private request headers or paths. */
    }
    throw new Error(
      "The image could not be stored. Its draft remains private.",
    );
  }
  async download(key: string) {
    validateObjectKey(key);
    try {
      // The SDK uses this object endpoint too. Opaque sb_secret keys belong only in apikey.
      const result = await fetch(
        `${this.baseUrl}/storage/v1/object/${this.bucket}/${key}`,
        {
          headers: { apikey: this.key },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(30000),
        },
      );
      if (!result.ok || !result.body) {
        await result.body?.cancel();
        throw new Error("Unavailable");
      }
      const reader = result.body.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        length += chunk.value.byteLength;
        if (length > maxImageObjectBytes) {
          await reader.cancel();
          throw new Error("Oversized");
        }
        chunks.push(chunk.value);
      }
      if (!length) throw new Error("Empty");
      return Buffer.concat(chunks);
    } catch {
      throw new Error("The image is unavailable.");
    }
  }
}
