import "server-only";

export interface StorageProvider {
  /** Private, append-only objects. No overwrite, delete or public URL operation. */
  upload(
    key: string,
    bytes: Uint8Array,
    contentType: "image/webp",
  ): Promise<void>;
  download(key: string): Promise<Uint8Array>;
}
