import { getOrderServices } from "@/server/orders/read";
import { shoppingPrivateHeaders } from "@/server/shopping/service";
async function handle(request: Request) {
  try {
    return await getOrderServices().handle(request);
  } catch {
    return Response.json(
      { ok: false, error: "Order details are temporarily unavailable." },
      { status: 503, headers: shoppingPrivateHeaders },
    );
  }
}
export const POST = handle;
