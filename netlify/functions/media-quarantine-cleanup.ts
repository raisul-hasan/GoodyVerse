import { validateHostedEnvironment } from "../../src/config/catalog-release";
import { signGuardBody } from "../../src/server/http/guard-protocol";
/** Provider-only scheduled function: netlify.toml schedule prevents public URL invocation. */
export default async function scheduledCleanup(
  request: Request,
  context: {
    site: { id: string };
    deploy: { context: string; published: boolean };
  },
) {
  void request;
  if (process.env.MEDIA_QUARANTINE_CLEANUP_ENABLED !== "true") return;
  if (context.deploy.context !== "production" || !context.deploy.published)
    throw new Error("Scheduled cleanup is unavailable.");
  const target = validateHostedEnvironment(process.env),
    body = JSON.stringify({ purpose: "expired-quarantine-cleanup" });
  if (context.site.id !== target.siteId)
    throw new Error("Scheduled cleanup target mismatch.");
  const response = await fetch(
    new URL("/api/internal/media-cleanup", target.appOrigin),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(await signGuardBody(body, process.env.CRON_SECRET ?? "")),
      },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    },
  );
  await response.body?.cancel();
  if (!response.ok) throw new Error("Scheduled cleanup did not complete.");
}
