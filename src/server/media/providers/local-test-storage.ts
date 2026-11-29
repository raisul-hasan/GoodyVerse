import "server-only";
import { maxImageObjectBytes, validateObjectKey } from "../schemas";
import type { StorageProvider } from "./storage-provider";

export class LocalTestStorage implements StorageProvider {
  private readonly objects = new Map<string, Uint8Array>();
  private requireTest() {
    if (
      process.env.NODE_ENV !== "test" ||
      process.env.APP_ENV !== "local" ||
      process.env.TEST_STORAGE_MODE !== "fake"
    ) {
      throw new Error(
        "The isolated storage adapter requires explicit test configuration.",
      );
    }
  }
  constructor() {
    this.requireTest();
  }
  async upload(key: string, bytes: Uint8Array, contentType: "image/webp") {
    this.requireTest();
    validateObjectKey(key);
    if (
      contentType !== "image/webp" ||
      !bytes.byteLength ||
      bytes.byteLength > maxImageObjectBytes ||
      this.objects.has(key)
    )
      throw new Error("Private test upload rejected.");
    this.objects.set(key, Uint8Array.from(bytes));
  }
  async download(key: string) {
    this.requireTest();
    validateObjectKey(key);
    const bytes = this.objects.get(key);
    if (!bytes) throw new Error("The image is unavailable.");
    return Uint8Array.from(bytes);
  }
}
