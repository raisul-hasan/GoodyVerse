import { getCheckoutServices } from "@/server/checkout/service";
import { shoppingPrivateHeaders } from "@/server/shopping/service";
async function handle(request: Request) {
  try {
    return await getCheckoutServices().handle(request);
  } catch {
    return Response.json(
      { ok: false, error: "Checkout is temporarily unavailable." },
      { status: 503, headers: shoppingPrivateHeaders },
    );
  }
}
export const GET = handle;
export const POST = handle;
