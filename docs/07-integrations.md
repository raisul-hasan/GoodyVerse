# 07. Integrations

**CMS link validation (working-app batch, 2026-12-02):** Editorial, hero/button, banner and menu links are internal shop paths/anchors. Optional public social settings accept only explicitly entered HTTPS links on facebook.com/www.facebook.com and instagram.com/www.instagram.com, with the shared safe-link validator. These are plain visitor-activated links, with no embeds, tracking scripts, server fetch, social login or messages. No merchant account/handle is prefilled. Other external destinations require a reviewed allowlist change; this does not authorize new provider/API network calls.

General rules for every integration:

- Wrap each provider behind an **adapter interface** in `src/server/<area>/providers/` (`PaymentProvider`, `SmsProvider`, `CourierProvider`, `EmailProvider`, `StorageProvider`). Business code never calls a provider directly.
- Every adapter has a **sandbox/fake** implementation used in tests and local development.
- Mode switches (`PAYMENT_MODE`, `SMS_MODE`, `COURIER_MODE`) default to `sandbox`. **Switching to `live` needs the owner's explicit approval** and a production environment.
- **Do not guess provider endpoints, field names or rates.** Read the provider's official documentation, summarize what you found in the plan, and note anything unclear for the owner to confirm with the provider.
- Log every outbound request result (without secrets) and every inbound webhook in `webhook_log` / `notification_queue`.
- All inbound webhooks and callbacks are verified and idempotent.

## 1. Payments: SSLCommerz (online) and Cash on Delivery

Owner actions: registers for sandbox, applies for live (business documents required), confirms fees and settlement in writing.
Flow to implement:

1. Checkout creates the order (stock reserved, `payment_status = unpaid`, `reservation_expires_at` set), then creates a `payments` row (`initiated`) with a unique `tran_id`.
2. Server creates a gateway session using the **server-calculated** amount, currency BDT, customer details, and success/fail/cancel/IPN URLs; the customer is redirected to the gateway's hosted page.
3. On return **and** on IPN, the server **validates the transaction with the gateway's validation API** and checks: transaction ID is ours, status is valid, amount equals the order total, currency is BDT. Only then: payment `paid`, order `payment_status = paid`, notifications queued.
4. Callbacks are idempotent (same callback twice = no second effect). Every callback is logged.
5. Fail or cancel: order stays unpaid; "Try again" creates a new session for the same order. Past the reservation time, the job cancels the order and returns stock.
6. Customer closed the tab after paying: the IPN still completes the order.
7. Refunds are performed in the gateway's merchant panel and recorded in the system (status `refunded`, amount, method).
8. Admin reconciliation page: gateway transactions vs orders; COD collected vs courier settlements; mismatches listed.
   Cash on Delivery: order starts `pending`, requires confirmation (OTP or staff call), courier collects cash, staff mark `cash_collected` when settled.
   Test cases required: paid, failed, cancelled, paid-but-never-returned, double callback, wrong amount, wrong currency, unknown tran_id, expired reservation, refund record.
   Env: `PAYMENT_MODE`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`.
   Never handle card data. Never mark paid from a browser redirect alone.

## 2. SMS

Owner actions: pick a BTRC-approved gateway, apply for a masking sender ID (approval can take 7-15 working days), recharge balance, give API access.
Implement: `SmsProvider.send({to, text, type})` with retries via `notification_queue`. Types: OTP, order_confirmed, shipped, delivered. Service messages only (no promotions). Bangladesh numbers validated as `01XXXXXXXXX` and converted to the provider's required format (check docs). Use non-masking/test mode until the sender ID is approved.
OTP rules: 6 digits, hash stored, expires in 5 minutes, max 5 attempts, resend cooldown 60 seconds, rate limits per phone and per IP.
Env: `SMS_PROVIDER`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_MODE`.

## 3. Email

**Implemented local preview, 2026-12-05:** `src/server/email` provides a typed `EmailProvider`, disabled fallback and encrypted preview adapter. `CUSTOMER_AUTH_ENABLED=false` and `AUTH_EMAIL_MODE=disabled` are safe defaults. Approved local setup generates independent `CUSTOMER_AUTH_SECRET` and `AUTH_EMAIL_PREVIEW_KEY` privately. Preview accepts only the owned HTTPS 127.0.0.1/localhost runtime on 3000 (development) or 3100 (isolated tests), with separate run directories/keys. Only current-2FA admins with `auth.preview-mail.read` can view `/admin/dev/auth-mail`; reads are audited without message contents. Verification links expire after one hour, reset links after 15 minutes; requests have a 60-second cooldown and three-request-per-15-minute per-email/purpose limit. No SMTP, queue/provider SDK, real message, account/DNS change or Supabase Auth is included. The external delivery requirements below remain M13 prerequisites.
Owner actions: create the sending account, add the domain and the DNS records the provider gives (SPF, DKIM, DMARC), choose from and reply-to addresses.
Implement: `EmailProvider.send()` through the queue, React Email templates (see `06-pages-spec.md` section E), plain-text versions, unsubscribe link on marketing mail, bounce/complaint handling if the provider supports it.
Acceptance: test email lands in the inbox (not spam) in Gmail and Outlook.
Env: `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM_ORDERS`, `EMAIL_REPLY_TO`, `ADMIN_ALERT_EMAILS`.

## 4. Courier (Steadfast, Pathao, RedX, Paperfly or similar; owner chooses one or two)

Owner actions: open merchant account, request API access and sandbox, collect rate card, COD fee, return fee and settlement schedule, arrange pickup from Banglabazar.
Implement `CourierProvider`: `createShipment(order)` (recipient, phone, address, COD amount [zero if already paid], weight, note) returning consignment ID and tracking code; `getStatus(consignmentId)`; webhook handler or polling job to update shipment and order status (picked up, in transit, delivered, returned); label or packing slip print. Manual fallback: staff can enter a consignment ID by hand.
Env: `COURIER_PROVIDER`, `COURIER_MODE`, `COURIER_API_KEY`, `COURIER_API_SECRET`.

## 5. Google and Facebook sign-in

Owner actions: create the Google Cloud OAuth client and the Meta app; add redirect URLs for local, staging and production; add privacy policy and terms URLs; put the Meta app in live mode only after the policy page exists.
Rule: link a social login to an existing account **only** when the provider confirms the same verified email; otherwise create a new account.
Env: `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_CLIENT_ID/SECRET`.

## 6. Analytics and advertising

- **GA4** e-commerce events: `view_item`, `add_to_cart`, `begin_checkout`, `add_payment_info`, `purchase` (only after a confirmed order).
- **Meta Pixel and Conversions API** (server-side) with a shared event ID for deduplication.
- UTM parameters captured on first visit and stored on the order.
- A short cookie/tracking notice matching the privacy policy. Scripts load only as listed here.
  Env: `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `META_CONVERSIONS_API_TOKEN`.

## 7. Storage, admin uploads and images

- **Proposed first provider:** Supabase Storage (same project/region as Postgres), kept behind `StorageProvider`; optional Cloudflare R2 switch requires an approved plan. Images/media binaries are never put in DB fields; PostgreSQL stores `media_assets` metadata, object key, references, dimensions, alt text, ownership and status.
- Admin upload path: authenticated role **admin**, recent/completed admin 2FA, scoped upload token or server-mediated upload; type/size/MIME and decoded-image checks; strip metadata, re-encode as needed; random object key; finalize DB record after storage success. No public write access. Do not expose provider service-role credentials in frontend.
- Draft media and content must not be publicly listed. Public, ready images may use approved CDN delivery; never return unsigned private object paths. Define bucket access/RLS and test unauthorized uploads/reads. Only delete orphan media with an explicitly approved safe job that checks references.
- Admin media library supports uploading, cropping/positioning, alt text, primary image, variant galleries, category/collection/banner/hero media. Publishing updates relevant public pages without redeployment.
- Read official provider docs during implementation: https://supabase.com/docs/guides/storage/security/access-control and https://supabase.com/docs/guides/storage/uploads/standard-uploads ; API details/limits may change. Full checklist: `docs/11-admin-cms-and-media.md`.

## 8. Bot protection

Cloudflare Turnstile (or similar) on contact, question, review and registration forms, plus honeypot fields and rate limits.

## 9. Monitoring

Sentry for errors (scrub personal data), an uptime monitor with alerts to the owner's phone, and platform logs.

## 10. M1 development tool downloads (owner approved)

On 2026-11-27 the owner separately approved npm package metadata/package downloads and official Playwright browser downloads for the M1 local scaffold. Sources are `registry.npmjs.org`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com` and their official documented download redirects. npm dependency audit may send the dependency inventory to its registry audit endpoint. Packages remain exact-version/lockfile pinned under the M1 plan; unexpected additional downloader services require review before use.

This permission does not authorize paid resources, deployments, live integrations, real messages or Git pushes. The GitHub Actions workflow is prepared locally; its remote execution and official action/Node tool downloads require the separate reviewed feature-push/CI permission described in the M1 plan.

On 2026-11-28 the owner additionally approved pushing the reviewed `ac746d6` commit on `feat/m1-local-scaffold` to `raisul-hasan/GoodyVerse` and running its configured GitHub checks. This scoped action includes GitHub repository/Actions access (`github.com`, `api.github.com`), the pinned official action sources and the workflow's official Node/npm/browser setup sources on the disposable runner. The run completed successfully; it does not authorize main pushes, merges, releases, deployments, other repositories or unrelated services.

## 11. Working-app development setup (owner separately approved 2026-11-28)

The owner approved the [working-app plan](plans/2026-11-28-working-app.md) and separately replied `APPROVED for all four scoped actions` to its section 14 setup prompt. For that batch only, npm registry/audit downloads include the exact listed packages and their lockfile/platform dependencies; Prisma engine downloads may use `binaries.prisma.sh`; Fraunces/DM Sans build-time font requests may use `fonts.googleapis.com` and `fonts.gstatic.com`, with notices from official Google Fonts sources. Fonts are self-hosted after build; no runtime browser Google requests. Disable optional tool/library telemetry. Unexpected additional downloader destinations require review.

Approved read-only planning/research destinations are nextjs.org, prisma.io, better-auth.com, supabase.com, github.com, raw.githubusercontent.com and registry.npmjs.org. Supabase access is limited to a newly selected, verified zero-cost development project in Singapore and private Storage, with the owner selecting the organization before creation. Do not change the unrelated existing project. Dedicated local/CI test databases are allowed under the same plan. Record actual project/cost/health checks after they occur; no resource has been created merely by this permission entry.

The scoped setup approval includes private handling of only `.env.example`/`.env.local` and ignored TLS/test/bootstrap secrets without printing values. It authorizes the exact theme/auth/2FA/permissions/bootstrap implementation in the plan, not a general permission to alter security or business rules. Paid resources, real messages, deployment, staging/production migrations and further Git pushes remain outside this approval.

On 2026-11-29 the owner separately approved the official public Supabase CA download from `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`. The exact URL template was verified in Supabase's official Studio source (`apps/studio/hooks/custom-content/custom-content.json`). Save the certificate only in ignored local TLS artifacts; validate its CA identity/validity and retain certificate/hostname verification. This permission does not authorize other AWS services or disabling TLS checks.

**Prepared, not executed:** the working-app CI workflow starts a disposable `postgres:17.12-bookworm` container, using generated masked test-only passwords and loopback binding, then runs Prisma migrations and real integration tests. The patch tag was verified in the official `docker-library/official-images` PostgreSQL manifest on GitHub. No local Docker installation/download was performed. A future concrete feature-push/CI approval must cover the official Docker Hub image download destinations before remote execution; the earlier M1-only push approval does not authorize this batch's push or this download.

## 12. M10 scoped development access (approved 2026-12-05)

The cart/favorites plan and all four scoped actions permit the exact additive migrations/RLS/runtime grants on the existing owned local test database and development project `nsbxedrbzdqikjowbusp`, private `.env.example`/`.env.local` and ignored TLS/shopping/test artifacts, limited customer login/logout hooks, and acting-owner list-item/capability operations. No new destination, package, SDK, service, project, paid resource, live message, deployment or Git push is added. Existing provider TLS remains verified. Sharing returns a copyable internal URL and does not contact a messaging service. New shopping browser specs disable traces to avoid capability/password capture; existing security tests and assertions remain intact.

## 13. Commerce-core scoped development access (approved 2026-12-06)

The commerce-core plan, four separate scoped actions and its two bounded amendments are approved. The reviewed six-migration history now includes thirteen new private tables, verified first on the owned test instance and then on the exact existing Singapore development project over verified TLS. All 49 tables have RLS; old row counts and ledger/stock fingerprints were preserved. No new host, account, bucket, paid resource or browser Data API/Auth access is introduced. No staging/production change, live payment/message/courier call, push or deployment is authorized. New commerce browser specs use a separate sequential suite with sensitive tracing disabled; all original baseline/security cases remain.

## 14. Catalog manual-deployment preparation, 2026-12-08

The owner approved the catalog-launch plan, all four local setup scopes, dependency Amendment 1 and exact test-target Amendment 2. Local source/runtime/guard/upload/bootstrap/backup code and owned fixture verification are authorized. The three pinned Netlify dev packages and exact scoped transitive fixes are documented in the plan/lockfile. Read-only official Netlify hosting research is approved at netlify.com/docs.netlify.com (and the earlier vercel.com research). No Netlify account/API/site operation, cloud resource, production input/migration/bootstrap, Git push or deployment is authorized to the agent. The owner creates and verifies separate Free production targets manually; historical Free quotes do not authorize a resource.

The owner separately APPROVED the local Deno 2.9.8 engine download from dl.deno.land and official GitHub release assets for provider packaging. This MIT tool runtime is kept only in ignored `.local/netlify-offline/engine-2.9.8`, never globally installed. The mirror ZIP did not match the immutable official release checksum and was not extracted/executed. The official GitHub Windows ZIP matched SHA-256 `cba84b26e0df5ae7f74fc66b86a95b866872a86292ebd84fa1e959927edd93bf`; only that verified engine was extracted and executed. The prepared Linux CI uses the same official version with its own published platform checksum. Sources: https://github.com/denoland/deno/releases/tag/v2.9.8 and https://raw.githubusercontent.com/denoland/deno/v2.9.8/LICENSE . The owner has not authorized an agent push/run of remote CI.

Offline packaging disables telemetry, isolates CLI/provider state from global credential profiles and blocks outbound Node HTTP/fetch. No account token or production data is supplied. Windows hit EPERM on a provider symbolic-link copy; no global Windows setting, package check or security rule was changed to force it through. Linux packaging and real-host request-boundary/streaming checks remain explicit owner steps.

Production storage, once the owner configures it, uses only the manifest's project origin and exact private buckets. Browser access is limited to an immutable signed quarantine write key; processed reads remain authorized through the app. Cleanup defaults off, uses a provider-only scheduled relay plus an independent body-bound secret, and cannot delete processed objects or history. No live payment, email, SMS, courier or tracking service is activated.
