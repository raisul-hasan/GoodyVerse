import { commerceRequest } from "../checkout/client";
import { addressesReplySchema } from "./schemas";
export function requestAddresses(
  action: "list" | "save" | "change",
  data: unknown = {},
) {
  return commerceRequest(
    `/api/addresses/${action}`,
    data,
    addressesReplySchema,
  );
}
