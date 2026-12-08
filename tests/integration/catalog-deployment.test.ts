import { randomBytes, randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { spawnSync } from "node:child_process";
import {
  createMigrationBundle,
  verifyCatalogDatabase,
} from "../../scripts/migrate-catalog-production";
import { catalogTarget } from "../../src/config/catalog-release";
import sharp from "sharp";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { describe, it, expect, vi } from "vitest";
import { migrationConnection } from "./setup";
import {
  collectBackup,
  encryptBackup,
  decryptBackup,
  postgresTool,
} from "../../scripts/backup-catalog";
import {
  ownedRestoreConnection,
  restoreIntoNewOwnedDatabase,
} from "../../scripts/restore-catalog-backup";
import { createFirstProductionAdministrator } from "../../src/server/auth/auth";
import { verifyPassword } from "../../src/server/auth/password";
vi.mock("../../src/server/config/deployment", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/server/config/deployment")>();
  return {
    ...original,
    hostedDeployment: () => ({ supabaseProjectId: "abcdefghijklmnopqrst" }),
  };
});
describe("owned local production-bootstrap/recovery simulation", () => {
  it("bootstraps only once without bypassing 2FA, encrypts a real dump and restores all 50 secured tables and exact image bytes into a new DB", async () => {
    const source = ownedRestoreConnection(process.env.TEST_DIRECT_URL);
    const name =
      "goody_verse_catalog_backup_" + randomUUID().replaceAll("-", "");
    const sql = await migrationConnection.query(
      "SELECT format('CREATE DATABASE %I',$1::text) AS sql",
      [name],
    );
    await migrationConnection.query(sql.rows[0].sql);
    const comment = await migrationConnection.query(
      "SELECT format('COMMENT ON DATABASE %I IS %L',$1::text,$2::text) AS sql",
      [name, `Goody Verse owned catalog backup fixture ${resolve(".")}`],
    );
    await migrationConnection.query(comment.rows[0].sql);
    const fixtureUrl = new URL(source);
    fixtureUrl.pathname = "/" + name;
    const owner = new pg.Client({ connectionString: fixtureUrl.toString() });
    await owner.connect();
    const runtimeUrl = new URL(process.env.TEST_DATABASE_URL!);
    runtimeUrl.pathname = "/" + name;
    const runtime = new PrismaClient({
      adapter: new PrismaPg(
        { connectionString: runtimeUrl.toString(), max: 2 },
        {
          schema: "goody_verse",
          onPoolError: () => {},
          onConnectionError: () => {},
        },
      ),
      log: [],
    });
    try {
      const bundle = createMigrationBundle(),
        migrationUrl = new URL(fixtureUrl);
      migrationUrl.searchParams.set("schema", "goody_verse");
      const applied = spawnSync(
        process.execPath,
        [
          "node_modules/prisma/build/index.js",
          "migrate",
          "deploy",
          "--config",
          bundle.configPath,
        ],
        {
          env: {
            ...process.env,
            CATALOG_MIGRATION_URL: migrationUrl.toString(),
            CHECKPOINT_DISABLE: "1",
            PRISMA_HIDE_UPDATE_MESSAGE: "1",
          },
          stdio: "pipe",
          windowsHide: true,
        },
      );
      if (applied.status !== 0)
        throw new Error("Owned canonical migration bundle did not apply.");
      const history = await owner.query(
        "SELECT migration_name,checksum FROM goody_verse._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name",
      );
      expect(
        Object.fromEntries(
          history.rows.map((row) => [row.migration_name, row.checksum]),
        ),
      ).toEqual(catalogTarget.migrationHashes);
      await verifyCatalogDatabase(owner);
      const password = randomBytes(24).toString("base64url"),
        input = {
          name: "Owned bootstrap fixture",
          email: `${randomUUID()}@test.invalid`,
          password,
        };
      const id = await runtime.$transaction((t) =>
        createFirstProductionAdministrator(t, input),
      );
      await expect(
        runtime.$transaction((t) =>
          createFirstProductionAdministrator(t, input),
        ),
      ).rejects.toThrow("Bootstrap already completed");
      const account = await runtime.account.findFirstOrThrow({
        where: { userId: id },
      });
      expect(await verifyPassword({ password, hash: account.password! })).toBe(
        true,
      );
      expect(
        (await runtime.user.findUniqueOrThrow({ where: { id } }))
          .twoFactorEnabled,
      ).toBe(false);
      expect(await runtime.adminSessionAssurance.count()).toBe(0);
      expect(
        await runtime.bootstrapEvent.count({
          where: { key: "first-production-admin" },
        }),
      ).toBe(1);
      const image = await sharp({
          create: { width: 20, height: 30, channels: 3, background: "white" },
        })
          .webp()
          .toBuffer(),
        assetId = randomUUID(),
        key = `assets/${assetId}/source.webp`;
      await runtime.mediaAsset.create({
        data: {
          id: assetId,
          bucket: "goody-verse-media",
          objectKey: key,
          contentType: "image/webp",
          bytes: image.length,
          width: 20,
          height: 30,
          alt: "Recovery technical fixture",
          status: "ready",
          uploadedById: id,
          renditions: [
            { name: "source", key, width: 20, height: 30, bytes: image.length },
          ],
        },
      });
      const payload = await collectBackup(
        owner,
        postgresTool("pg_dump", fixtureUrl),
        {
          upload: async () => {
            throw new Error("Read-only backup");
          },
          download: async (objectKey) => {
            expect(objectKey).toBe(key);
            return image;
          },
        },
      );
      const secret = randomBytes(32).toString("base64"),
        encrypted = encryptBackup(payload, secret);
      expect(encrypted.includes(Buffer.from(input.email))).toBe(false);
      const restored = await restoreIntoNewOwnedDatabase(
        decryptBackup(encrypted, secret),
        source,
      );
      expect(restored.name).not.toBe(name);
      const recovered = new pg.Client({
        connectionString: restored.url.toString(),
      });
      await recovered.connect();
      try {
        const rows = await recovered.query(
          "SELECT id,role,two_factor_enabled FROM goody_verse.users WHERE id=$1",
          [id],
        );
        expect(rows.rows[0]).toEqual({
          id,
          role: "admin",
          two_factor_enabled: false,
        });
        const recoveredPassword = await recovered.query(
          "SELECT password_hash FROM goody_verse.auth_accounts WHERE user_id=$1",
          [id],
        );
        expect(recoveredPassword.rows[0].password_hash).toBe(account.password);
        expect(
          await verifyPassword({
            password,
            hash: recoveredPassword.rows[0].password_hash,
          }),
        ).toBe(true);
        const rights = await recovered.query(
          "SELECT has_table_privilege('goody_verse_runtime','goody_verse.audit_logs','UPDATE') AS rewrite,has_table_privilege('goody_verse_runtime','goody_verse.media_upload_intents','DELETE') AS remove",
        );
        expect(rights.rows[0]).toEqual({ rewrite: false, remove: false });
        expect(
          createHash("sha256")
            .update(readFileSync(resolve(restored.mediaDirectory, key)))
            .digest("hex"),
        ).toBe(createHash("sha256").update(image).digest("hex"));
        expect(
          (
            await owner.query(
              "SELECT count(*)::integer AS n FROM goody_verse.users",
            )
          ).rows[0].n,
        ).toBe(1);
      } finally {
        await recovered.end();
      }
    } finally {
      await runtime.$disconnect();
      await owner.end();
    }
  });
});
