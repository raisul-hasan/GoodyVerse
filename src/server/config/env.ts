import "server-only";
import { parseEnvironment } from "./env-schema";

export function getEnvironment() {
  return parseEnvironment({
    APP_ENV: process.env.APP_ENV,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
    PAYMENT_MODE: process.env.PAYMENT_MODE,
    SMS_MODE: process.env.SMS_MODE,
    COURIER_MODE: process.env.COURIER_MODE,
  });
}
