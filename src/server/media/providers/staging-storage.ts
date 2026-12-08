import "server-only";
import { z } from "zod";
import { hostedDeployment } from "../../config/deployment";
import { maxImageInputBytes } from "../schemas";

export function validateQuarantineKey(key: string) {
  if (!/^quarantine\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/.test(key))
    throw new Error("Invalid quarantine identifier.");
}
export interface StagingStorage {
  prepare(key: string): Promise<{ url: string }>;
  download(key: string): Promise<Uint8Array>;
  removeExpired(key: string): Promise<void>;
}
export class SupabaseStagingStorage implements StagingStorage {
  private readonly origin: string;
  private readonly secret: string;
  private readonly bucket = "goody-verse-quarantine";
  constructor() {
    const target = hostedDeployment();
    this.origin = `https://${target.supabaseProjectId}.supabase.co`;
    if (!process.env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_"))
      throw new Error("Invalid private storage configuration.");
    this.secret = process.env.SUPABASE_SECRET_KEY;
  }
  async prepare(key: string) {
    validateQuarantineKey(key);
    try {
      const prefix = `/storage/v1/object/upload/sign/${this.bucket}/${key}`;
      const r = await fetch(this.origin + prefix, {
        method: "POST",
        headers: { apikey: this.secret, "content-type": "application/json" },
        body: JSON.stringify({}),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) {
        await r.body?.cancel();
        throw new Error();
      }
      const data = z
        .object({ url: z.string().max(8192) })
        .parse(await r.json());
      // Storage's API returns a path relative to /storage/v1 (the pinned SDK appends it to that base).
      if (!data.url.startsWith("/object/upload/sign/")) throw new Error();
      const url = new URL(this.origin + "/storage/v1" + data.url);
      if (
        url.origin !== this.origin ||
        url.pathname !== prefix ||
        !url.searchParams.get("token") ||
        url.searchParams.getAll("token").length !== 1 ||
        [...url.searchParams.keys()].some((k) => k !== "token") ||
        url.username ||
        url.password ||
        url.hash
      )
        throw new Error();
      return { url: url.toString() };
    } catch {
      throw new Error("The private image upload could not be prepared.");
    }
  }
  async download(key: string) {
    validateQuarantineKey(key);
    try {
      const r = await fetch(
        `${this.origin}/storage/v1/object/${this.bucket}/${key}`,
        {
          headers: { apikey: this.secret },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!r.ok || !r.body) {
        await r.body?.cancel();
        throw new Error();
      }
      const reader = r.body.getReader(),
        chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const c = await reader.read();
        if (c.done) break;
        size += c.value.byteLength;
        if (size > maxImageInputBytes) {
          await reader.cancel();
          throw new Error();
        }
        chunks.push(c.value);
      }
      if (!size) throw new Error();
      return new Uint8Array(Buffer.concat(chunks));
    } catch {
      throw new Error("The private image could not be read.");
    }
  }
  async removeExpired(key: string) {
    validateQuarantineKey(key);
    try {
      const r = await fetch(`${this.origin}/storage/v1/object/${this.bucket}`, {
        method: "DELETE",
        headers: { apikey: this.secret, "content-type": "application/json" },
        body: JSON.stringify({ prefixes: [key] }),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      await r.body?.cancel();
      if (!r.ok) throw new Error();
    } catch {
      throw new Error("Expired quarantine cleanup did not complete.");
    }
  }
}
