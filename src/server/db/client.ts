import "server-only";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { parseDatabaseUrl } from "../config/env-schema";
import { productionDatabaseUrl } from "../config/deployment";
import { X509Certificate } from "node:crypto";

export function createDatabaseClient(test = false): PrismaClient {
  const production = process.env.APP_ENV === "production";
  if (process.env.APP_ENV !== "local" && !production) {
    throw new Error(
      "This development app is not approved for other environments.",
    );
  }
  if (
    test &&
    (production ||
      process.env.TEST_STORAGE_MODE !== "fake" ||
      !(
        process.env.NODE_ENV === "test" ||
        (process.env.NODE_ENV === "development" &&
          process.env.APP_BUILD_TARGET === "components" &&
          process.env.NEXT_PUBLIC_BASE_URL === "http://127.0.0.1:3200") ||
        (["check", "catalog-check"].includes(
          process.env.APP_BUILD_TARGET ?? "",
        ) &&
          process.env.BETTER_AUTH_URL === "https://127.0.0.1:3100" &&
          process.env.NEXT_PUBLIC_BASE_URL === "https://127.0.0.1:3100")
      ))
  ) {
    throw new Error("Explicit isolated test configuration is required.");
  }
  const url = production
    ? productionDatabaseUrl(process.env.DATABASE_URL)
    : parseDatabaseUrl(
        test ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL,
        test,
      );
  if (
    test &&
    (url.port !== "55433" || url.pathname !== "/goody_verse_catalog_test")
  )
    throw new Error(
      "Refusing a database outside the isolated catalog test cluster.",
    );
  let ca: string | undefined;
  if (!test) {
    ca = production
      ? Buffer.from(
          process.env.DATABASE_CA_CERT_BASE64 ?? "",
          "base64",
        ).toString("utf8")
      : readFileSync(
          resolve(process.cwd(), ".local/tls/supabase-ca.crt"),
          "utf8",
        );
    try {
      new X509Certificate(ca);
    } catch {
      throw new Error("Invalid database TLS certificate.");
    }
  }
  const adapter = new PrismaPg(
    {
      connectionString: url.toString(),
      max: production ? 2 : 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000,
      query_timeout: 10000,
      ...(test
        ? {}
        : {
            ssl: {
              ca,
              rejectUnauthorized: true,
            },
          }),
    },
    {
      schema: "goody_verse",
      onPoolError: () => {},
      onConnectionError: () => {},
    },
  );
  return new PrismaClient({ adapter, log: [] });
}

const state = globalThis as typeof globalThis & {
  goodyVerseDatabase?: PrismaClient;
};

export function getDatabase(): PrismaClient {
  state.goodyVerseDatabase ??= createDatabaseClient(
    process.env.TEST_STORAGE_MODE === "fake",
  );
  return state.goodyVerseDatabase;
}

export type DatabaseClient = PrismaClient;
export type { Prisma } from "../../generated/prisma/client";
