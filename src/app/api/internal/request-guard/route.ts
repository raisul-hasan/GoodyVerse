import { evaluateRequestGuards } from "../../../../server/http/request-guards";
import {
  guardRequestSchema,
  maximumGuardBytes,
  verifyGuardBody,
} from "../../../../server/http/guard-protocol";
export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export async function POST(request: Request) {
  try {
    if (
      !request.headers.get("content-type")?.startsWith("application/json") ||
      !request.body
    )
      throw new Error();
    const reader = request.body.getReader(),
      chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const value = await reader.read();
      if (value.done) break;
      length += value.value.byteLength;
      if (length > maximumGuardBytes) {
        await reader.cancel();
        throw new Error();
      }
      chunks.push(value.value);
    }
    const body = Buffer.concat(chunks).toString("utf8");
    if (
      !(await verifyGuardBody(
        body,
        request.headers,
        process.env.HOST_REQUEST_GUARD_KEY ?? "",
      ))
    )
      throw new Error();
    const input = guardRequestSchema.parse(JSON.parse(body));
    return Response.json(await evaluateRequestGuards(input), { headers });
  } catch {
    return Response.json(
      { error: "Request unavailable." },
      { status: 403, headers },
    );
  }
}
