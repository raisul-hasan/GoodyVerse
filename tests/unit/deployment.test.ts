import { describe, it, expect, vi, afterEach } from "vitest";
import { createDatabaseClient } from "../../src/server/db/client";
import { randomBytes, X509Certificate } from "node:crypto";
import { rootCertificates } from "node:tls";
import { checkCatalogRelease } from "../../scripts/check-catalog-release";
import {
  parseHostedDatabaseUrl,
  catalogFeatureDisabled,
  checkedCatalogTarget,
  validateHostedEnvironment,
} from "../../src/config/catalog-release";
import {
  catalogFixtureTarget,
  catalogFixtureEnvironment,
} from "../helpers/catalog-deployment";
describe("strict hosted catalog boundaries", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("keeps the component development server on its exact loopback test profile and rejects production, remote and wrong database targets", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("APP_BUILD_TARGET", "components");
    vi.stubEnv("TEST_STORAGE_MODE", "fake");
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "http://127.0.0.1:3200");
    const url =
      "postgresql://goody_verse_runtime:unit-fixture-only@127.0.0.1:55433/goody_verse_catalog_test";
    vi.stubEnv("TEST_DATABASE_URL", url);
    const client = createDatabaseClient(true);
    await client.$disconnect();
    for (const [name, value] of [
      ["APP_ENV", "production"],
      ["NODE_ENV", "production"],
      ["TEST_STORAGE_MODE", "disabled"],
      ["NEXT_PUBLIC_BASE_URL", "https://merchant.example"],
      ["NEXT_PUBLIC_BASE_URL", "http://127.0.0.1:3201"],
      ["TEST_DATABASE_URL", url.replace("127.0.0.1", "database.example")],
      ["TEST_DATABASE_URL", url.replace("55433", "55432")],
      [
        "TEST_DATABASE_URL",
        url.replace("goody_verse_catalog_test", "postgres"),
      ],
    ]) {
      const before = process.env[name];
      vi.stubEnv(name, value);
      expect(() => createDatabaseClient(true)).toThrow();
      vi.stubEnv(name, before);
    }
  });
  it("also closes encoded feature paths and rejects malformed encodings", () => {
    for (const path of [
      "/c%61rt",
      "/admin/%6frders",
      "/api/%63ustomer-auth/sign-in",
      "/%ZZ",
    ])
      expect(catalogFeatureDisabled(path)).toBe(true);
  });
  it("preflights actual TLS certificates, independent keys and the restricted runtime identity without connecting", () => {
    const ca = rootCertificates.find((value) => {
      const cert = new X509Certificate(value);
      return (
        cert.ca &&
        Date.parse(cert.validFrom) < Date.now() &&
        Date.parse(cert.validTo) > Date.now()
      );
    })!;
    const keys = Object.fromEntries(
      [
        "BETTER_AUTH_SECRET",
        "ADMIN_2FA_ENCRYPTION_KEY",
        "RECOVERY_CODE_PEPPER",
        "RATE_LIMIT_PEPPER",
        "HOST_REQUEST_GUARD_KEY",
        "CRON_SECRET",
      ].map((name) => [name, randomBytes(32).toString("base64")]),
    );
    const environment = {
      ...catalogFixtureEnvironment(),
      ...keys,
      DATABASE_URL: `postgresql://goody_verse_runtime.${catalogFixtureTarget.supabaseProjectId}:fixture-password@${catalogFixtureTarget.poolerHost}:6543/postgres`,
      DATABASE_CA_CERT_BASE64: Buffer.from(ca).toString("base64"),
      SUPABASE_SECRET_KEY: "sb_secret_fixture_only",
      MEDIA_QUARANTINE_CLEANUP_ENABLED: "false",
    };
    expect(checkCatalogRelease(environment, catalogFixtureTarget)).toEqual(
      catalogFixtureTarget,
    );
    expect(() =>
      checkCatalogRelease(
        {
          ...environment,
          DATABASE_URL: environment.DATABASE_URL.replace(
            "goody_verse_runtime.",
            "postgres.",
          ),
        },
        catalogFixtureTarget,
      ),
    ).toThrow();
    expect(() =>
      checkCatalogRelease(
        { ...environment, HOST_REQUEST_GUARD_KEY: keys.CRON_SECRET },
        catalogFixtureTarget,
      ),
    ).toThrow("independent");
    expect(() =>
      checkCatalogRelease(
        {
          ...environment,
          DATABASE_CA_CERT_BASE64:
            Buffer.from("not a certificate").toString("base64"),
        },
        catalogFixtureTarget,
      ),
    ).toThrow();
  });
  it("separates restricted transaction-pool runtime from privileged session-pool migration identities", () => {
    const runtime = `postgresql://goody_verse_runtime.${catalogFixtureTarget.supabaseProjectId}:fixture-password@${catalogFixtureTarget.poolerHost}:6543/postgres`;
    expect(
      parseHostedDatabaseUrl(runtime + "?pgbouncer=true", catalogFixtureTarget)
        .search,
    ).toBe("");
    const migration = runtime
      .replace("goody_verse_runtime.", "postgres.")
      .replace(":6543/", ":5432/");
    expect(
      parseHostedDatabaseUrl(migration, catalogFixtureTarget, true).port,
    ).toBe("5432");
    for (const candidate of [
      migration,
      runtime + "?sslmode=no-verify",
      runtime + "?pgbouncer=false",
      runtime + "?pgbouncer=true&pgbouncer=true",
      runtime.replace(
        catalogFixtureTarget.supabaseProjectId,
        "differentproject",
      ),
      runtime.replace(catalogFixtureTarget.poolerHost, "untrusted.example"),
      runtime.replace("/postgres", "/other"),
      runtime + "#private",
    ])
      expect(() =>
        parseHostedDatabaseUrl(candidate, catalogFixtureTarget),
      ).toThrow();
    expect(() =>
      parseHostedDatabaseUrl(runtime, catalogFixtureTarget, true),
    ).toThrow();
  });
  it("rejects provider site/origin mismatch even if configured IDs agree", () => {
    expect(() =>
      validateHostedEnvironment(
        { ...catalogFixtureEnvironment(), SITE_ID: "other-site" },
        catalogFixtureTarget,
      ),
    ).toThrow();
    expect(() =>
      validateHostedEnvironment(
        { ...catalogFixtureEnvironment(), URL: "https://other.netlify.app" },
        catalogFixtureTarget,
      ),
    ).toThrow();
  });
  it("rejects the delivered blank owner template", () =>
    expect(() => checkedCatalogTarget()).toThrow("Complete and verify"));
  it("accepts a consistent explicitly reviewed target", () =>
    expect(
      validateHostedEnvironment(
        catalogFixtureEnvironment(),
        catalogFixtureTarget,
      ),
    ).toEqual(catalogFixtureTarget));
  it.each(["CUSTOMER_AUTH_ENABLED", "SHOPPING_ENABLED", "CHECKOUT_ENABLED"])(
    "rejects enabled %s",
    (name) =>
      expect(() =>
        validateHostedEnvironment(
          { ...catalogFixtureEnvironment(), [name]: "true" },
          catalogFixtureTarget,
        ),
      ).toThrow(),
  );
  it.each([
    "BETTER_AUTH_URL",
    "NEXT_PUBLIC_BASE_URL",
    "SUPABASE_URL",
    "NETLIFY_SITE_ID",
    "SUPABASE_PROJECT_ID",
    "DATABASE_CA_CERT_BASE64",
    "SUPABASE_STORAGE_BUCKET",
    "SUPABASE_QUARANTINE_BUCKET",
    "AUTH_EMAIL_MODE",
    "PAYMENT_MODE",
    "NEXT_PUBLIC_UPLOAD_TRANSPORT",
  ])("rejects mismatched %s without echoing values", (name) => {
    expect(() =>
      validateHostedEnvironment(
        { ...catalogFixtureEnvironment(), [name]: "private-value" },
        catalogFixtureTarget,
      ),
    ).toThrow("Invalid hosted");
  });
  it("never permits fake production storage", () =>
    expect(() =>
      validateHostedEnvironment(
        { ...catalogFixtureEnvironment(), TEST_STORAGE_MODE: "fake" },
        catalogFixtureTarget,
      ),
    ).toThrow());
  it.each([
    "http://catalog-fixture.netlify.app",
    "https://evil.example",
    "https://user@catalog-fixture.netlify.app",
    "https://catalog-fixture.netlify.app/path",
    "https://catalog-fixture.netlify.app/",
    "https://catalog-fixture.netlify.app?secret=value",
  ])("rejects unsafe origin %s", (appOrigin) =>
    expect(() =>
      checkedCatalogTarget({ ...catalogFixtureTarget, appOrigin }),
    ).toThrow(),
  );
  it("closes catalog-only features while retaining admin sign-in and publishing", () => {
    for (const path of [
      "/sign-in",
      "/account/orders/1",
      "/cart",
      "/favorites",
      "/checkout",
      "/api/customer-auth/sign-in",
      "/api/shopping/cart",
      "/api/orders/1",
      "/admin/orders",
      "/admin/commerce",
      "/admin/dev/auth-mail",
    ])
      expect(catalogFeatureDisabled(path)).toBe(true);
    for (const path of [
      "/shop",
      "/category",
      "/product/book",
      "/sign-in/admin",
      "/sign-in/admin/enroll",
      "/admin/media",
      "/api/admin/media/prepare",
    ])
      expect(catalogFeatureDisabled(path)).toBe(false);
  });
});
