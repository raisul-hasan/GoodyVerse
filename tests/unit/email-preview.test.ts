import { randomBytes, randomUUID } from "node:crypto";
import { resolve, join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseCustomerConfiguration } from "../../src/server/config/env-schema";
import {
  PreviewEmailProvider,
  readPreviewMessages,
} from "../../src/server/email/preview-provider";
import type { AuthMail } from "../../src/server/email/types";

const memory = vi.hoisted(() => ({
  files: new Map<string, string>(),
  symlink: false,
}));
vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn(async () => undefined),
  lstat: vi.fn(async (path: string) => ({
    isSymbolicLink: () => memory.symlink,
    isFile: () => true,
    isDirectory: () => true,
    size: Buffer.byteLength(memory.files.get(path) ?? ""),
    mtimeMs: 1,
  })),
  readFile: vi.fn(async (path: string) => {
    const value = memory.files.get(path);
    if (value === undefined)
      throw Object.assign(new Error("Missing test file"), { code: "ENOENT" });
    return value;
  }),
  readdir: vi.fn(async (path: string) =>
    [...memory.files.keys()]
      .filter(
        (name) => name.startsWith(path + "/") || name.startsWith(path + "\\"),
      )
      .map((name) => name.slice(path.length + 1)),
  ),
  writeFile: vi.fn(
    async (path: string, value: string, options: { flag: string }) => {
      if (options.flag === "wx" && memory.files.has(path))
        throw new Error("Already exists");
      memory.files.set(path, value);
    },
  ),
}));
describe("private local mail envelopes", () => {
  beforeEach(() => {
    memory.files.clear();
    memory.symlink = false;
  });
  function setup() {
    const configuration = parseCustomerConfiguration({
      APP_ENV: "local",
      CUSTOMER_AUTH_ENABLED: "true",
      AUTH_EMAIL_MODE: "preview",
      BETTER_AUTH_URL: "https://127.0.0.1:3000",
      CUSTOMER_AUTH_SECRET: randomBytes(32).toString("base64"),
      AUTH_EMAIL_PREVIEW_KEY: randomBytes(32).toString("base64"),
      RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
    });
    const runId = randomUUID();
    memory.files.set(
      resolve(".local/auth-mail/development/owner.json"),
      JSON.stringify({
        workspace: resolve("."),
        project: "nsbxedrbzdqikjowbusp",
        runId,
        origin: configuration.BETTER_AUTH_URL,
      }),
    );
    const message: AuthMail = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      to: "preview@test.invalid",
      purpose: "verify",
      link:
        configuration.BETTER_AUTH_URL +
        "/sign-in/verify-email#" +
        randomBytes(32).toString("base64url"),
    };
    return {
      configuration,
      message,
      path: join(
        resolve(".local/auth-mail/development", runId),
        message.id + ".json",
      ),
      provider: new PreviewEmailProvider(configuration),
    };
  }
  it("encrypts recipient and proof, reads authenticated content and refuses overwrite", async () => {
    const f = setup();
    await f.provider.send(f.message);
    const stored = memory.files.get(f.path)!;
    expect(
      stored.includes(f.message.to) ||
        stored.includes(new URL(f.message.link).hash.slice(1)),
    ).toBe(false);
    const read = await readPreviewMessages(f.configuration);
    expect(read.length === 1 && read[0].link === f.message.link).toBe(true);
    await expect(f.provider.send(f.message)).rejects.toThrow();
    expect(memory.files.get(f.path) === stored).toBe(true);
  });
  it("refuses tampering, a wrong encryption key and symlink ownership", async () => {
    const f = setup();
    await f.provider.send(f.message);
    await expect(
      readPreviewMessages({
        ...f.configuration,
        AUTH_EMAIL_PREVIEW_KEY: randomBytes(32).toString("base64"),
      }),
    ).rejects.toThrow();
    const envelope = JSON.parse(memory.files.get(f.path)!) as {
      encrypted: string;
    };
    envelope.encrypted = envelope.encrypted.slice(0, -3) + "bad";
    memory.files.set(
      f.path,
      JSON.stringify({ version: 1, encrypted: envelope.encrypted }),
    );
    await expect(readPreviewMessages(f.configuration)).rejects.toThrow();
    memory.symlink = true;
    await expect(
      f.provider.send({ ...f.message, id: randomUUID() }),
    ).rejects.toThrow("unverified");
  });
  it("rejects external destinations, wrong routes and unowned workspaces", async () => {
    const f = setup();
    await expect(
      f.provider.send({
        ...f.message,
        link: f.message.link.replace("127.0.0.1:3000", "untrusted.invalid"),
      }),
    ).rejects.toThrow();
    await expect(
      f.provider.send({
        ...f.message,
        link: f.message.link.replace("verify-email", "admin"),
      }),
    ).rejects.toThrow();
    memory.files.set(
      resolve(".local/auth-mail/development/owner.json"),
      JSON.stringify({
        workspace: "unrelated",
        project: "nsbxedrbzdqikjowbusp",
        origin: f.configuration.BETTER_AUTH_URL,
        runId: randomUUID(),
      }),
    );
    await expect(f.provider.send(f.message)).rejects.toThrow("unverified");
  });
});
