import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
import { parseCustomerConfiguration } from "../../src/server/config/env-schema";
import { readPreviewMessages } from "../../src/server/email/preview-provider";

export function customerBrowserConfiguration() {
  const artifact = JSON.parse(
    readFileSync(".local/test-auth.json", "utf8"),
  ) as { workspace: string; project: string; keys: Record<string, string> };
  if (
    artifact.workspace !== resolve(".") ||
    artifact.project !== "nsbxedrbzdqikjowbusp"
  )
    throw new Error("Unverified customer test configuration.");
  return parseCustomerConfiguration({
    ...artifact.keys,
    APP_ENV: "local",
    CUSTOMER_AUTH_ENABLED: "true",
    AUTH_EMAIL_MODE: "preview",
    BETTER_AUTH_URL: "https://127.0.0.1:3100",
  });
}
export async function customerMailLink(
  email: string,
  purpose: "verify" | "reset",
) {
  let link = "";
  await expect
    .poll(
      async () => {
        const messages = await readPreviewMessages(
          customerBrowserConfiguration(),
        );
        link =
          messages.find(
            (message) => message.to === email && message.purpose === purpose,
          )?.link ?? "";
        return Boolean(link);
      },
      { message: "Expected private local email was captured." },
    )
    .toBe(true);
  return link;
}
