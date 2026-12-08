import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { resolve, delimiter } from "node:path";
import { checkCatalogRelease } from "./check-catalog-release";
if (process.argv.slice(2).join(" ") === "--offline-check") {
  try {
    if (process.env.APP_ENV !== "local")
      throw new Error("Offline packaging uses only the local test profile.");
    const directory = resolve(".local/netlify-offline"),
      engine = resolve(directory, "engine-2.9.8");
    if (
      !existsSync(
        resolve(engine, process.platform === "win32" ? "deno.exe" : "deno"),
      )
    )
      throw new Error("Provide the reviewed local Deno 2.9.8 engine first.");
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const configPath = resolve(directory, "netlify.toml"),
      preload = resolve(directory, "no-network.cjs");
    writeFileSync(
      configPath,
      '[build]\ncommand = "node node_modules/next/dist/bin/next build"\npublish = ".next/catalog-check"\n[[plugins]]\npackage = "@netlify/plugin-nextjs"\n[functions]\ndirectory = "netlify/functions"\nnode_bundler = "esbuild"\n[functions.media-quarantine-cleanup]\nschedule = "@hourly"\n',
      { mode: 0o600 },
    );
    writeFileSync(
      preload,
      'const deny=()=>{throw new Error("Offline packaging forbids network access.")};for(const name of ["node:http","node:https"]){const module=require(name);module.request=deny;module.get=deny;}globalThis.fetch=deny;require("node:module").syncBuiltinESMExports();\n',
      { mode: 0o600 },
    );
    const pathName =
      Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ??
      "PATH";
    const env = {
      ...process.env,
      [pathName]: engine + delimiter + (process.env[pathName] ?? ""),
      USERPROFILE: directory,
      APPDATA: directory,
      LOCALAPPDATA: directory,
      XDG_CONFIG_HOME: directory,
      DENO_DIR: resolve(directory, "deno-cache"),
      NETLIFY_TELEMETRY_DISABLED: "1",
      DO_NOT_TRACK: "1",
      NETLIFY_AUTH_TOKEN: "",
      NETLIFY_SITE_ID: "",
      APP_BUILD_TARGET: "catalog-check",
      LAUNCH_MODE: "catalog",
      NEXT_PUBLIC_UPLOAD_TRANSPORT: "signed",
      NEXT_PUBLIC_BASE_URL: "https://127.0.0.1:3100",
      BETTER_AUTH_URL: "https://127.0.0.1:3100",
      CUSTOMER_AUTH_ENABLED: "false",
      SHOPPING_ENABLED: "false",
      CHECKOUT_ENABLED: "false",
      AUTH_EMAIL_MODE: "disabled",
      NEXT_TELEMETRY_DISABLED: "1",
      CHECKPOINT_DISABLE: "1",
      PRISMA_HIDE_UPDATE_MESSAGE: "1",
      NODE_OPTIONS: `--require="${preload.replaceAll("\\", "/")}"`,
    };
    const program = `const {default:build}=await import("@netlify/build");const result=await build({cwd:${JSON.stringify(resolve("."))},config:${JSON.stringify(configPath)},offline:true,telemetry:false,context:"production",mode:"cli",buffer:false});process.exitCode=result.exitCode;`;
    const child = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", program],
      { env, stdio: "inherit", windowsHide: true },
    );
    if (child.status !== 0)
      throw new Error("Offline provider packaging failed.");
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Offline packaging failed.",
    );
    process.exitCode = 1;
  }
} else {
  try {
    checkCatalogRelease();
    if (
      (process.env.CONTEXT && process.env.CONTEXT !== "production") ||
      process.env.DIRECT_URL ||
      Object.keys(process.env).some(
        (k) => k.startsWith("BOOTSTRAP_ADMIN_") && process.env[k],
      )
    )
      throw new Error();
    const env = {
      ...process.env,
      APP_BUILD_TARGET: "catalog",
      NEXT_TELEMETRY_DISABLED: "1",
      CHECKPOINT_DISABLE: "1",
      PRISMA_HIDE_UPDATE_MESSAGE: "1",
    };
    // Generate without privileged connection inputs. A build never creates/migrates/bootstrap data.
    for (const args of [
      [
        "node_modules/prisma/build/index.js",
        "generate",
        "--config",
        "prisma.catalog.config.ts",
      ],
      ["node_modules/next/dist/bin/next", "build"],
    ]) {
      const child = spawnSync(process.execPath, args, {
        env,
        stdio: "inherit",
        windowsHide: true,
      });
      if (child.status !== 0) throw new Error();
    }
  } catch {
    console.error(
      "Catalog build stopped. Verify production target/configuration and required checks; no deployment was performed.",
    );
    process.exitCode = 1;
  }
}
