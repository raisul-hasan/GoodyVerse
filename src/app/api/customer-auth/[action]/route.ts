import { customerAccountsEnabled } from "@/server/config/env";
import {
  customerPrivateHeaders,
  getCustomerServices,
} from "@/server/customer-auth/service";
export function GET() {
  return Response.json(
    { ok: false, error: "Not found." },
    { status: 404, headers: customerPrivateHeaders },
  );
}
export async function POST(request: Request) {
  if (!customerAccountsEnabled())
    return Response.json(
      { ok: false, error: "Customer accounts are temporarily unavailable." },
      { status: 503, headers: customerPrivateHeaders },
    );
  try {
    return await (await getCustomerServices()).handle(request);
  } catch {
    return Response.json(
      { ok: false, error: "Customer accounts are temporarily unavailable." },
      { status: 503, headers: customerPrivateHeaders },
    );
  }
}
