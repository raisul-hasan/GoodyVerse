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
  HostedCatalogConfigurationError,
} from "../../src/config/catalog-release";
import {
  catalogFixtureTarget,
  catalogFixtureEnvironment,
} from "../helpers/catalog-deployment";
describe("strict hosted catalog boundaries", () => {
  afterEach(() => vi.unstubAllEnvs());
  it.each([
    [42, "GV-URL-TYPE"],
    ["not-a-url-private-unit-marker", "GV-URL-MALFORMED"],
    [catalogFixtureTarget.appOrigin + "\n", "GV-URL-WHITESPACE"],
    [
      catalogFixtureTarget.appOrigin.replace(
        "https://",
        "https://private-unit-marker:synthetic@",
      ),
      "GV-URL-CREDENTIALS",
    ],
    ["https://private-unit-marker.netlify.app", "GV-URL-HOST"],
    [
      catalogFixtureTarget.appOrigin.replace("https:", "http:") +
        "/private-unit-marker",
      "GV-URL-HTTP",
    ],
    [catalogFixtureTarget.appOrigin.replace("https:", "ftp:"), "GV-URL-SCHEME"],
    [catalogFixtureTarget.appOrigin + ":443/", "GV-URL-PORT"],
    [catalogFixtureTarget.appOrigin + ":8443/", "GV-URL-PORT"],
    [catalogFixtureTarget.appOrigin + "/private-unit-marker", "GV-URL-PATH"],
    [
      catalogFixtureTarget.appOrigin + "/?private-unit-marker=synthetic",
      "GV-URL-QUERY",
    ],
    [catalogFixtureTarget.appOrigin + "/?", "GV-URL-QUERY"],
    [
      catalogFixtureTarget.appOrigin + "/#private-unit-marker",
      "GV-URL-FRAGMENT",
    ],
    [catalogFixtureTarget.appOrigin + "/#", "GV-URL-FRAGMENT"],
    [catalogFixtureTarget.appOrigin + "/%2e", "GV-URL-SERIALIZATION"],
  ])(
    "classifies rejected provider URL metadata without returning its value (%s)",
    (value, detail) => {
      const input = { ...catalogFixtureEnvironment() };
      // Simulate malformed provider runtime data without weakening the typed application contract.
      Reflect.set(input, "URL", value);
      let caught: unknown;
      try {
        validateHostedEnvironment(input, catalogFixtureTarget);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(HostedCatalogConfigurationError);
      if (!(caught instanceof HostedCatalogConfigurationError))
        throw Error("Expected fixed rejection.");
      expect(caught.reference).toBe("GV-CFG-07-MISMATCH");
      expect(caught.detail).toBe(detail);
      expect(
        caught.message + caught.stack + JSON.stringify(caught),
      ).not.toContain("private-unit-marker");
      expect(JSON.stringify(caught)).not.toContain(
        catalogFixtureTarget.appOrigin,
      );
    },
  );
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
    for (const suffix of ["", "/"])
      expect(
        checkCatalogRelease(
          {
            ...environment,
            SITE_ID: catalogFixtureTarget.siteId,
            URL:
              catalogFixtureTarget.appOrigin.replace("https:", "http:") +
              suffix,
          },
          catalogFixtureTarget,
        ),
      ).toEqual(catalogFixtureTarget);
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
    expect(() =>
      checkedCatalogTarget({
        ...catalogFixtureTarget,
        siteId: "",
        appOrigin: "",
        supabaseProjectId: "",
        poolerHost: "",
      }),
    ).toThrow("Complete and verify"));
  it("accepts only exact HTTP/HTTPS provider root metadata and keeps application URLs HTTPS", () => {
    expect(
      validateHostedEnvironment(
        {
          ...catalogFixtureEnvironment(),
          URL: catalogFixtureTarget.appOrigin + "/",
        },
        catalogFixtureTarget,
      ),
    ).toEqual(catalogFixtureTarget);
    for (const suffix of ["", "/"])
      expect(
        validateHostedEnvironment(
          {
            ...catalogFixtureEnvironment(),
            URL:
              catalogFixtureTarget.appOrigin.replace("https:", "http:") +
              suffix,
          },
          catalogFixtureTarget,
        ),
      ).toEqual(catalogFixtureTarget);
    for (const URL of [
      catalogFixtureTarget.appOrigin + "/path",
      catalogFixtureTarget.appOrigin + "?query=value",
      catalogFixtureTarget.appOrigin + "/?query=value",
      catalogFixtureTarget.appOrigin + "/#fragment",
      catalogFixtureTarget.appOrigin + "/%2e",
      catalogFixtureTarget.appOrigin + ".evil.invalid/",
      catalogFixtureTarget.appOrigin + ":443/",
      catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/private",
      catalogFixtureTarget.appOrigin.replace("https:", "http:") + ":80/",
      catalogFixtureTarget.appOrigin.replace("https:", "http:") +
        "/?private=synthetic",
      "http://wrong-site.netlify.app/",
      catalogFixtureTarget.appOrigin.replace(
        "https://",
        "https://user:synthetic@",
      ),
    ])
      expect(() =>
        validateHostedEnvironment(
          { ...catalogFixtureEnvironment(), URL },
          catalogFixtureTarget,
        ),
      ).toThrow(expect.objectContaining({ reference: "GV-CFG-07-MISMATCH" }));
    for (const [name, reference] of [
      ["NEXT_PUBLIC_BASE_URL", "GV-CFG-03-MISMATCH"],
      ["BETTER_AUTH_URL", "GV-CFG-04-MISMATCH"],
    ])
      expect(() =>
        validateHostedEnvironment(
          {
            ...catalogFixtureEnvironment(),
            [name]: catalogFixtureTarget.appOrigin + "/",
          },
          catalogFixtureTarget,
        ),
      ).toThrow(expect.objectContaining({ reference }));
    for (const name of ["NEXT_PUBLIC_BASE_URL", "BETTER_AUTH_URL"])
      expect(() =>
        validateHostedEnvironment(
          {
            ...catalogFixtureEnvironment(),
            [name]: catalogFixtureTarget.appOrigin.replace("https:", "http:"),
          },
          catalogFixtureTarget,
        ),
      ).toThrow();
  });
  it("accepts a consistent explicitly reviewed target", () =>
    expect(
      validateHostedEnvironment(
        catalogFixtureEnvironment(),
        catalogFixtureTarget,
      ),
    ).toEqual(catalogFixtureTarget));
  const configurationCases = [
    ["APP_ENV", "GV-CFG-01"],
    ["LAUNCH_MODE", "GV-CFG-02"],
    ["NEXT_PUBLIC_BASE_URL", "GV-CFG-03"],
    ["BETTER_AUTH_URL", "GV-CFG-04"],
    ["NETLIFY_SITE_ID", "GV-CFG-05"],
    ["SUPABASE_PROJECT_ID", "GV-CFG-08"],
    ["SUPABASE_URL", "GV-CFG-09"],
    ["SUPABASE_STORAGE_BUCKET", "GV-CFG-10"],
    ["SUPABASE_QUARANTINE_BUCKET", "GV-CFG-11"],
    ["NEXT_PUBLIC_UPLOAD_TRANSPORT", "GV-CFG-12"],
    ["CUSTOMER_AUTH_ENABLED", "GV-CFG-13"],
    ["SHOPPING_ENABLED", "GV-CFG-14"],
    ["CHECKOUT_ENABLED", "GV-CFG-15"],
    ["AUTH_EMAIL_MODE", "GV-CFG-16"],
    ["PAYMENT_MODE", "GV-CFG-17"],
    ["SMS_MODE", "GV-CFG-18"],
    ["COURIER_MODE", "GV-CFG-19"],
  ] as const;
  it.each(configurationCases)(
    "identifies missing, empty and mismatched %s without disclosing input",
    (name, reference) => {
      for (const value of [
        undefined,
        "",
        "private-unit-marker<script>\nsecret",
      ]) {
        let caught: unknown;
        try {
          validateHostedEnvironment(
            { ...catalogFixtureEnvironment(), [name]: value },
            catalogFixtureTarget,
          );
        } catch (error) {
          caught = error;
        }
        expect(caught).toBeInstanceOf(HostedCatalogConfigurationError);
        if (!(caught instanceof HostedCatalogConfigurationError))
          throw new Error("Expected a classified configuration denial.");
        expect(caught.reference).toBe(
          `${reference}-${value === undefined || value === "" ? "MISSING" : "MISMATCH"}`,
        );
        expect(caught.message).toBe(
          "Invalid hosted catalog configuration; check the documented variable names and target.",
        );
        expect(JSON.stringify(caught) + caught.stack).not.toContain(
          "private-unit-marker",
        );
      }
    },
  );
  it.each([
    ["SITE_ID", "GV-CFG-06", catalogFixtureTarget.siteId],
    ["URL", "GV-CFG-07", catalogFixtureTarget.appOrigin],
  ] as const)(
    "retains optional provider %s checks and identifies present mismatches",
    (name, reference, valid) => {
      for (const value of [undefined, valid])
        expect(
          validateHostedEnvironment(
            { ...catalogFixtureEnvironment(), [name]: value },
            catalogFixtureTarget,
          ),
        ).toEqual(catalogFixtureTarget);
      for (const [value, suffix] of [
        ["", "MISSING"],
        ["untrusted-provider-value", "MISMATCH"],
      ])
        expect(() =>
          validateHostedEnvironment(
            { ...catalogFixtureEnvironment(), [name]: value },
            catalogFixtureTarget,
          ),
        ).toThrow(
          expect.objectContaining({ reference: `${reference}-${suffix}` }),
        );
    },
  );
  it("classifies malformed targets, forbidden fake storage and invalid CA encoding without disclosure", () => {
    expect(() =>
      checkedCatalogTarget({
        ...catalogFixtureTarget,
        appOrigin: "private-value",
      }),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-00-INVALID" }));
    for (const value of ["", "fake", "private-value"])
      expect(() =>
        validateHostedEnvironment(
          { ...catalogFixtureEnvironment(), TEST_STORAGE_MODE: value },
          catalogFixtureTarget,
        ),
      ).toThrow(expect.objectContaining({ reference: "GV-CFG-20-FORBIDDEN" }));
    for (const [value, suffix] of [
      [undefined, "MISSING"],
      ["", "MISSING"],
      ["private certificate\ninvalid", "INVALID"],
    ])
      expect(() =>
        validateHostedEnvironment(
          { ...catalogFixtureEnvironment(), DATABASE_CA_CERT_BASE64: value },
          catalogFixtureTarget,
        ),
      ).toThrow(expect.objectContaining({ reference: `GV-CFG-21-${suffix}` }));
  });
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
