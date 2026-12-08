import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { validateQuarantineKey, type StagingStorage } from "./staging-storage";
import { maxImageInputBytes } from "../schemas";
import { signGuardBody, verifyGuardBody } from "../../http/guard-protocol";

export function requireLocalStaging() {
  if (
    process.env.APP_ENV !== "local" ||
    process.env.TEST_STORAGE_MODE !== "fake" ||
    !(
      process.env.NODE_ENV === "test" ||
      (process.env.APP_BUILD_TARGET === "catalog-check" &&
        process.env.BETTER_AUTH_URL === "https://127.0.0.1:3100")
    )
  )
    throw new Error("Isolated staging configuration is required.");
}
function objectPath(key: string) {
  requireLocalStaging();
  validateQuarantineKey(key);
  const base = resolve(".local/catalog-quarantine"),
    path = resolve(base, key);
  if (!path.startsWith(base + sep)) throw new Error("Invalid quarantine path.");
  return path;
}
export class LocalStagingStorage implements StagingStorage {
  constructor(private readonly clock: () => number = Date.now) {
    requireLocalStaging();
  }
  async prepare(key: string) {
    objectPath(key);
    const proof = await signGuardBody(
      "staging:" + key,
      process.env.HOST_REQUEST_GUARD_KEY ?? "",
      this.clock(),
    );
    const url = new URL(
      "/api/admin/media/staging/" + key.split("/")[1],
      process.env.BETTER_AUTH_URL ?? "https://127.0.0.1:3100",
    );
    url.searchParams.set("key", key);
    for (const [name, value] of Object.entries(proof))
      url.searchParams.set(name, value);
    return { url: url.toString() };
  }
  async put(key: string, bytes: Uint8Array, headers: Headers) {
    const path = objectPath(key);
    const time = Number(headers.get("x-goody-guard-time"));
    if (
      !Number.isSafeInteger(time) ||
      this.clock() - time > 2 * 60 * 60_000 ||
      time - this.clock() > 30_000 ||
      !bytes.byteLength ||
      bytes.byteLength > maxImageInputBytes ||
      !(await verifyGuardBody(
        "staging:" + key,
        headers,
        process.env.HOST_REQUEST_GUARD_KEY ?? "",
        time,
      ))
    )
      throw new Error("Private test upload denied.");
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes, { flag: "wx", mode: 0o600 });
  }
  async download(key: string) {
    return new Uint8Array(await readFile(objectPath(key)));
  }
  async removeExpired(key: string) {
    try {
      await unlink(objectPath(key));
    } catch (e) {
      if (!(e instanceof Error && "code" in e && e.code === "ENOENT")) throw e;
    }
  }
}
