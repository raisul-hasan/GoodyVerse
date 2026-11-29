import "server-only";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { parseDatabaseUrl } from "../config/env-schema";

export function createDatabaseClient(test = false): PrismaClient {
  if (process.env.APP_ENV !== "local") {
    throw new Error(
      "This development app is not approved for other environments.",
    );
  }
  if (
    test &&
    (process.env.TEST_STORAGE_MODE !== "fake" ||
      !(
        process.env.NODE_ENV === "test" ||
        (process.env.APP_BUILD_TARGET === "check" &&
          process.env.BETTER_AUTH_URL === "https://127.0.0.1:3100" &&
          process.env.NEXT_PUBLIC_BASE_URL === "https://127.0.0.1:3100")
      ))
  ) {
    throw new Error("Explicit isolated test configuration is required.");
  }
  const url = parseDatabaseUrl(
    test ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL,
    test,
  );
  const adapter = new PrismaPg(
    {
      connectionString: url.toString(),
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000,
      query_timeout: 10000,
      ...(test
        ? {}
        : {
            ssl: {
              ca: readFileSync(
                resolve(process.cwd(), ".local/tls/supabase-ca.crt"),
                "utf8",
              ),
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
