import { randomBytes, createHash, randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import {
  encryptBackup,
  decryptBackup,
  type BackupPayload,
} from "../../scripts/backup-catalog";
describe("authenticated encrypted catalog recovery", () => {
  const key = randomBytes(32).toString("base64"),
    dump = Buffer.from("private technical database fixture"),
    image = Buffer.from("private image fixture");
  const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
  const payload: BackupPayload = {
    version: 1,
    createdAt: new Date().toISOString(),
    database: dump.toString("base64"),
    databaseSha256: sha(dump),
    files: [
      {
        key: `assets/${randomUUID()}/source.webp`,
        bytes: image.toString("base64"),
        sha256: sha(image),
      },
    ],
  };
  it("round trips DB/image bytes without exposing plaintext or using deterministic ciphertext", () => {
    const a = encryptBackup(payload, key),
      b = encryptBackup(payload, key);
    expect(a.equals(b)).toBe(false);
    expect(a.includes(dump)).toBe(false);
    expect(a.includes(image)).toBe(false);
    expect(decryptBackup(a, key)).toEqual(payload);
  });
  it("rejects wrong keys, truncation and ciphertext/header tampering", () => {
    const bytes = encryptBackup(payload, key);
    expect(() =>
      decryptBackup(bytes, randomBytes(32).toString("base64")),
    ).toThrow();
    for (const index of [0, 10, 25, 40]) {
      const changed = Buffer.from(bytes);
      changed[index] ^= 1;
      expect(() => decryptBackup(changed, key)).toThrow();
    }
    expect(() => decryptBackup(bytes.subarray(0, 40), key)).toThrow();
  });
  it("rejects path traversal and forged byte fingerprints before restoring", () => {
    for (const file of [
      { ...payload.files[0], key: "assets/../../secret" },
      { ...payload.files[0], sha256: "0".repeat(64) },
    ])
      expect(() =>
        decryptBackup(encryptBackup({ ...payload, files: [file] }, key), key),
      ).toThrow();
  });
});
