import { shoppingEnabled } from "@/server/config/env";
import {
  getShoppingServices,
  shoppingPrivateHeaders,
} from "@/server/shopping/service";
async function handle(request: Request) {
  if (!shoppingEnabled())
    return Response.json(
      { ok: false, error: "Shopping is temporarily unavailable." },
      { status: 503, headers: shoppingPrivateHeaders },
    );
  try {
    return await getShoppingServices().handle(request);
  } catch {
    return Response.json(
      { ok: false, error: "Shopping is temporarily unavailable." },
      { status: 503, headers: shoppingPrivateHeaders },
    );
  }
}
export const GET = handle;
export const POST = handle;
