import sharp from "sharp";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function fixtureImage() {
  return sharp({
    create: {
      width: 60,
      height: 90,
      channels: 3,
      background: { r: 85, g: 110, b: 95 },
    },
  })
    .png()
    .toBuffer();
}

/** Archive only unusable published test fixtures through the real audited lifecycle.
 * Ready bytes/revisions remain immutable; no record, image or history is deleted.
 */
async function prepareRetainedFixtureMedia() {
  const { browserTestDatabase, createBrowserAdministrator } =
    await import("./accounts");
  const { encryptSecret } = await import("../../src/server/security/crypto");
  const { randomBytes } = await import("node:crypto");
  const { setCmsPublication } =
    await import("../../src/server/cms/publication");
  const { archiveProduct } =
    await import("../../src/server/catalog/publication");
  const { setTaxonomyPublication } =
    await import("../../src/server/catalog/taxonomy");
  const { setCollectionPublication } =
    await import("../../src/server/catalog/collections");
  const { cmsSnapshotSchema } = await import("../../src/server/cms/schemas");
  const {
    productSnapshotSchema,
    taxonomySnapshotSchema,
    collectionSnapshotSchema,
  } = await import("../../src/server/catalog/schemas");
  const database = browserTestDatabase();
  try {
    const assets = await database.mediaAsset.findMany({
      where: {
        status: "ready",
        uploadedBy: { email: { endsWith: "@test.invalid" } },
        renditions: { equals: [] },
      },
      select: { id: true },
    });
    const unusable = new Set(assets.map((asset) => asset.id));
    if (!unusable.size) return;
    const actor = await createBrowserAdministrator();
    const expiresAt = new Date(Date.now() + 3_600_000);
    await database.user.update({
      where: { id: actor.id },
      data: { twoFactorEnabled: true },
    });
    await database.adminTwoFactor.create({
      data: {
        userId: actor.id,
        verifiedAt: new Date(),
        enrollmentExpiresAt: expiresAt,
        encryptedSecret: encryptSecret(
          randomBytes(20).toString("hex"),
          randomBytes(32),
          "admin-totp:" + actor.id,
        ),
      },
    });
    const session = await database.session.create({
      data: {
        userId: actor.id,
        token: randomBytes(32).toString("base64url"),
        expiresAt,
      },
    });
    await database.adminSessionAssurance.create({
      data: {
        userId: actor.id,
        sessionId: session.id,
        securityVersion: 0,
        verifiedAt: new Date(),
        expiresAt,
      },
    });
    const query = {
      where: {
        status: "published" as const,
        createdBy: { email: { endsWith: "@test.invalid" } },
      },
      select: {
        id: true,
        version: true,
        publishedSnapshot: { select: { data: true } },
      },
    };
    let archived = 0;
    for (const kind of ["homepage", "page", "banner"] as const) {
      const rows =
        kind === "homepage"
          ? await database.homepageSection.findMany(query)
          : kind === "page"
            ? await database.page.findMany(query)
            : await database.banner.findMany(query);
      for (const row of rows) {
        const snapshot = cmsSnapshotSchema.safeParse(
          row.publishedSnapshot?.data,
        );
        if (
          snapshot.success &&
          snapshot.data.media.some((image) => unusable.has(image.mediaAssetId))
        ) {
          await setCmsPublication(
            session.id,
            { kind, id: row.id, version: row.version, operation: "archive" },
            database,
          );
          archived++;
        }
      }
    }
    for (const row of await database.product.findMany(query)) {
      const snapshot = productSnapshotSchema.safeParse(
        row.publishedSnapshot?.data,
      );
      if (
        snapshot.success &&
        snapshot.data.media.some((image) => unusable.has(image.mediaAssetId))
      ) {
        await archiveProduct(
          session.id,
          { id: row.id, version: row.version },
          database,
        );
        archived++;
      }
    }
    for (const kind of ["author", "category", "tag"] as const) {
      const rows =
        kind === "author"
          ? await database.author.findMany(query)
          : kind === "category"
            ? await database.category.findMany(query)
            : await database.tag.findMany(query);
      for (const row of rows) {
        const snapshot = taxonomySnapshotSchema.safeParse(
          row.publishedSnapshot?.data,
        );
        if (
          snapshot.success &&
          snapshot.data.media.some((image) => unusable.has(image.mediaAssetId))
        ) {
          await setTaxonomyPublication(
            session.id,
            { kind, id: row.id, version: row.version, operation: "archive" },
            database,
          );
          archived++;
        }
      }
    }
    for (const row of await database.collection.findMany(query)) {
      const snapshot = collectionSnapshotSchema.safeParse(
        row.publishedSnapshot?.data,
      );
      if (
        snapshot.success &&
        snapshot.data.media.some((image) => unusable.has(image.mediaAssetId))
      ) {
        await setCollectionPublication(
          session.id,
          { id: row.id, version: row.version, operation: "archive" },
          database,
        );
        archived++;
      }
    }
    console.log(
      "Unusable published DB-only fixtures archived with audit/history retained: " +
        archived +
        ".",
    );
  } finally {
    await database.$disconnect();
  }
}

if (
  process.argv[2] === "--prepare-retained-fixtures" &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  await prepareRetainedFixtureMedia();
