import { getAddressServices } from "@/server/addresses/service";
import { shoppingPrivateHeaders } from "@/server/shopping/service";
export async function POST(request: Request) {
  try {
    return await getAddressServices().handle(request);
  } catch {
    return Response.json(
      { ok: false, error: "Saved addresses are temporarily unavailable." },
      { status: 503, headers: shoppingPrivateHeaders },
    );
  }
}
