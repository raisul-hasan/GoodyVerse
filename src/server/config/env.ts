import "server-only";
import { parseAuthConfiguration, parseEnvironment } from "./env-schema";

export function getAuthConfiguration() {
  return parseAuthConfiguration(process.env);
}

export function getEnvironment() {
  return parseEnvironment({
    APP_ENV: process.env.APP_ENV,
    NODE_ENV: process.env.NODE_ENV,
    APP_BUILD_TARGET: process.env.APP_BUILD_TARGET,
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
    PAYMENT_MODE: process.env.PAYMENT_MODE,
    SMS_MODE: process.env.SMS_MODE,
    COURIER_MODE: process.env.COURIER_MODE,
  });
}
