import "server-only";
import {
  parseAuthConfiguration,
  parseCustomerConfiguration,
  parseEnvironment,
  parseShoppingConfiguration,
} from "./env-schema";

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
    CUSTOMER_AUTH_ENABLED: process.env.CUSTOMER_AUTH_ENABLED,
    AUTH_EMAIL_MODE: process.env.AUTH_EMAIL_MODE,
    SHOPPING_ENABLED: process.env.SHOPPING_ENABLED,
    CHECKOUT_ENABLED: process.env.CHECKOUT_ENABLED,
  });
}

export function customerAccountsEnabled() {
  return (
    process.env.APP_ENV === "local" &&
    process.env.CUSTOMER_AUTH_ENABLED === "true" &&
    process.env.AUTH_EMAIL_MODE === "preview"
  );
}
export function getCustomerConfiguration() {
  return parseCustomerConfiguration(process.env);
}
export function shoppingEnabled() {
  return (
    process.env.APP_ENV === "local" &&
    process.env.SHOPPING_ENABLED === "true" &&
    process.env.APP_BUILD_TARGET !== "components"
  );
}
export function getShoppingConfiguration() {
  return parseShoppingConfiguration(process.env);
}
export function checkoutEnabled() {
  return shoppingEnabled() && process.env.CHECKOUT_ENABLED === "true";
}
