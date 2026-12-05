import "server-only";
import { getCustomerConfiguration } from "../config/env";
import { PreviewEmailProvider } from "./preview-provider";
import type { EmailProvider } from "./types";
export const disabledEmailProvider: EmailProvider = {
  async send() {
    throw new Error("Email delivery is disabled.");
  },
};
export function getEmailProvider(): EmailProvider {
  return new PreviewEmailProvider(getCustomerConfiguration());
}
