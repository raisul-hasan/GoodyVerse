import "server-only";
import { maxImageObjectBytes, validateObjectKey } from "../schemas";
import type { StorageProvider } from "./storage-provider";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export class LocalTestStorage implements StorageProvider {
  private readonly objects = new Map<string, Uint8Array>();
  private builtBrowserTest() {
    return (
      process.env.APP_BUILD_TARGET === "check" &&
      process.env.BETTER_AUTH_URL === "https://127.0.0.1:3100" &&
      process.env.NEXT_PUBLIC_BASE_URL === "https://127.0.0.1:3100"
    );
  }
  private requireTest() {
    if (
      !(process.env.NODE_ENV === "test" || this.builtBrowserTest()) ||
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
    if (this.builtBrowserTest()) {
      const path = resolve(".local/test-media", key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
    } else this.objects.set(key, Uint8Array.from(bytes));
  }
  async download(key: string) {
    this.requireTest();
    validateObjectKey(key);
    const bytes = this.builtBrowserTest()
      ? await readFile(resolve(".local/test-media", key))
      : this.objects.get(key);
    if (!bytes) throw new Error("The image is unavailable.");
    return Uint8Array.from(bytes);
  }
}
