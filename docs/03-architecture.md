# 03. Architecture and conventions

**Catalog release, 2026-12-08:** The approved isolated release adds an explicit production catalog profile for one Next.js frontend/backend on Netlify with separate private Supabase PostgreSQL/Storage. A reviewed manifest pins site/origin/project/pooler and seven canonical SQL identities. Production uses verified CA environment input and a restricted transaction-pool identity; privileged setup remains operator-only. Middleware imports only portable configuration/protocol code; its existing authoritative DB/session/publication decisions run behind a body-bound HMAC Node bridge. The provider boundary signs Context.ip, never browser forwarding claims. Customer/shopping/checkout remain closed in catalog mode. See [manual setup](CATALOG_DEPLOYMENT.md); no hosted operation has been performed.

**Commerce-core implementation, 2026-12-06:** Published policy/delivery services feed the single pricing entry's catalog/cart/checkout cases. Checkout signs a five-minute review over current owner/cart/input/publication/policy/zone facts, then recalculates inside a serializable placement transaction. Phone COD-cap serialization precedes cart/version and sorted variant writes. All stock writers share `inventory/transactions.ts`; order creation, immutable items, receipt, unpaid COD payment, event and unsent outbox commit atomically. Only purchased rows in the acting cart are removed. Independent digest-only guest order cookies and current verified customer sessions authorize private reads; explicit verified-email-plus-capability claims replace guest access. Addresses remain owner-bound and archive without changing order facts. Admin fulfilment/cash settlement requires current exact permission and 2FA, with event/audit history. The local-only checkout switch stops new placement while existing authorized reads/cancellations/fulfilment remain available. No sender, gateway, courier worker or production runtime is enabled.

**Customer development core, 2026-12-05:** `src/server/customer-auth` owns a separate Better Auth 1.7.28 provider, independent signing key, customer cookie and strict seven-action `/api/customer-auth/[action]` gateway. The original administrator provider, cookie and 2FA remain separate. Authoritative database reads guard `/account`; fixed sessions last at most 12 hours by default or seven days with Remember me, with no refresh/cache. App-owned hashed, purpose/email/security-version-bound proofs are consumed transactionally; recovery revokes only the target customer sessions. The typed `EmailProvider` currently has disabled/encrypted local preview implementations only. Supabase Auth, external email delivery, guest-order claiming and M15 account features are not enabled.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

**Current working-app state, 2026-12-04 (supersedes dated status notes below):** Scoped admin catalog/media/inventory/CMS and core public Home/Shop/Search/Category/Collection/Product/editorial routes are implemented. Public reads use immutable selected revisions plus live stock/publication projections; no cross-request public cache or search provider is enabled. Publishing revalidates relevant layouts/routes; direct reads expose the current pointer without a deployment. Root/header/mobile/footer read published menu/contact content. The one-time development owner bootstrap is complete; the owner must enroll their authenticator privately. Full original milestones, commerce, fuzzy search, scheduled publication, production hosting and live services remain deferred. See the current batch report and PROGRESS for actual verification/acceptance state.

**CMS routing in progress, 2026-12-02:** The protected forms/actions and published editorial slug route now exist. Unknown/unpublished single-segment slugs are checked before streaming to preserve actual HTTP 404 rather than a streamed 200. The local HTTPS wrapper terminates TLS; an internal not-found rewrite uses only the verified loopback HTTP backend (localhost/127.0.0.1, ports 3001/3101). This does not disable browser/provider TLS or change admin authorization/CSP. Keep actual application entrypoints exempt from editorial lookup when their public routes are implemented. CMS Home/navigation/store-setting public integration remains unfinished.

**Working-app checkpoint 3 verified, 2026-12-02:** Admin product/taxonomy/collection/media/inventory forms, private saved previews, structured images, gallery/variant controls and published product detail are connected to guarded services. Versioned collection membership and frozen image details preserve draft/live separation. Actual checks: 156 units, 46 DB tests and 96 browser tests pass with strict production build/types/lint/format; mobile/desktop, tablet and normal/reduced motion are covered. Real development Storage upload/download/hash and anonymous/overwrite denials pass, with a 70-byte private technical object retained and no merchant data. CMS and remaining public listing/search/category/collection pages are still pending. Owner bootstrap inputs are blank; no deployment or full milestone acceptance is implied. Older status notes below are historical.

## Stack (approved baseline; anything else needs a plan and approval)

**Checkpoint 3 backend update, 2026-12-01:** Catalog/taxonomy drafts and deliberate publication, stock movements, sole catalog pricing and guarded private media services/HTTP pass 156 units, 42 DB tests, 72 browser tests and strict checks/build. Saved-draft revisions and published pointers select their own membership; historical links never define public selection. Local test media is append-only and isolated. Admin forms, collections/CMS/public browsing, real owner bootstrap and cloud object smoke remain unfinished. The previous dated paragraph below describes checkpoint 2.

**Working-app choice, approved 2026-11-28; state updated 2026-11-29:** Prisma 7.10.1 CLI/client/pg adapter, Better Auth 1.7.28 credentials/fixed sessions, and OTPAuth plus encrypted-factor/hashed-recovery/admin-assurance services. Three reviewed migrations are applied to the separate Singapore development project on PostgreSQL 17.12 and isolated PostgreSQL 18 tests. All 31 private app tables have RLS; restricted runtime/public-role checks pass. Secure-admin sign-in, enrollment/recovery/logout, exact-action guards, shared DB rate limits and overview/activity routes pass 34 integration tests, 54 browser tests and a strict production build. The explicitly approved Windows WebKit native SameSite comparison exception retains real cookie-header checks and adds native cross-origin 403/no-mutation verification; it does not establish Safari enforcement or unrun Linux CI. No merchant records or real owner admin exist yet. Storage uses standard server-side fetch to avoid the SDK's auth/DOM declaration conflict without weakening strict checks; actual upload/publication workflows remain pending. These partial results do not complete customer-auth, production or transaction requirements. See the [approved batch/amendments](plans/2026-11-28-working-app.md).

| Layer              | Choice                                                                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework          | Next.js (App Router) with React and **TypeScript strict**                                                                                                                          |
| Styling            | Tailwind CSS driven by design tokens (CSS variables)                                                                                                                               |
| Animation          | Motion (Framer Motion) for component motion; CSS for simple effects                                                                                                                |
| Database           | PostgreSQL (Supabase, **Singapore region**)                                                                                                                                        |
| ORM and migrations | Prisma **or** Drizzle (agent proposes one in M1 plan; owner approves)                                                                                                              |
| Validation         | Zod                                                                                                                                                                                |
| Auth               | Better Auth 1.7.28, approved for the existing administrator realm and separate local M4 customer realm                                                                             |
| Email              | Resend or Postmark; templates with React Email                                                                                                                                     |
| SMS                | Provider adapter (see `docs/07-integrations.md`)                                                                                                                                   |
| Storage            | **Supabase Storage** is the proposed starting provider, integrated with Supabase Postgres; R2 behind an adapter if later approved. Media objects in storage, metadata in Postgres. |
| Hosting            | Vercel (production needs a paid plan once real orders arrive)                                                                                                                      |
| Jobs               | Vercel Cron calling secured route handlers; DB-backed queue for email/SMS                                                                                                          |
| Tests              | Vitest (unit, integration), Playwright (end-to-end)                                                                                                                                |
| Quality            | ESLint, Prettier, TypeScript strict, GitHub Actions CI                                                                                                                             |
| Errors and uptime  | Sentry and an uptime monitor                                                                                                                                                       |

Versions: latest stable at project start, pinned by the lockfile. Do not upgrade major versions without approval.

## Folder structure

```
src/
  app/
    (shop)/              public storefront routes
    (account)/           logged-in customer routes
    admin/               protected admin-only content CMS, media, catalog, publishing and operations
    api/                 webhooks (payments, courier), cron endpoints only
  components/
    ui/                  design-system components (Button, Input, Card...)
    shop/                ProductCard, Price, FilterSidebar, CartDrawer...
    admin/               accessible product editor, image picker, draft/preview/publish, orders and CMS forms
  server/                ALL business logic. Pages call these, never the DB directly.
    auth/  catalog/  pricing/  cart/  wishlist/  checkout/  orders/
    inventory/  payments/  notifications/  reviews/  questions/
    newsletter/  bestsellers/  promotions/  delivery/  shipments/
    fraud/  audit/  settings/  search/  reports/
    media/  cms/  publishing/  navigation/  admin-permissions/
    db/                  database client, schema, migrations, seed
  lib/                   helpers (money, dates, slugs, phone validation, rate limit)
  emails/                email templates
  styles/                tokens.css shared dimensions, themes/ isolated charcoal and paper-pine palettes, globals
  config/                brand.ts, fonts.ts (centralized client-changeable identity)
tests/                   unit/, integration/, e2e/
docs/  prompts/  design/
```

Rules: pages and components import from `src/server` only through typed functions. Server functions validate input with Zod and return typed results. No business logic in components.

## Conventions

- IDs: UUID. Timestamps: UTC `timestamptz`. Money: integer `_poisha`.
- Server mutations use Server Actions or route handlers, each with: auth check, permission check, Zod validation, rate limit (where public), audit log (admin), typed result `{ ok: true, data } | { ok: false, error }`.
- Public routes query **only published** DB records via server services. On admin publish/price/stock/image/banner/category/page changes invalidate relevant caches using the version-correct Next.js API (see official docs; do not assume older `revalidateTag` signatures). Preview, cart, checkout, account and admin data must be fresh and not publicly cached.
- Admin input workflow: admin creates draft → uploads approved media to storage → DB stores relationships → preview → publish → invalidate caches → storefront/search read current published record. No live content in hard-coded arrays, SQL scripts or mandatory CSV.
- Only admins may mutate catalog/CMS/media. Authorized staff can perform specific fulfillment actions; all admin/server actions need server-side permission+2FA and audit records.
- Phone numbers are normalized to `01XXXXXXXXX` (11 digits, Bangladesh mobile) and stored with a normalized form for matching.
- Slugs: lowercase, hyphenated, unique; redirect when changed.
- Logging: structured logs; never log passwords, OTPs, tokens, full payment payloads (store gateway payload in `payments`/`webhook_log`, not console).
- Feature flags and modes: `PAYMENT_MODE`, `SMS_MODE`, `COURIER_MODE` = `sandbox` or `live`. Live mode requires explicit owner approval and a production environment.

## Environments

| Env                                                                                                                                                                                 | Purpose                                       | Data                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| local                                                                                                                                                                               | development                                   | dev-only clearly labeled demo fixtures or an empty DB; admin creates data through UI                                              |
| staging                                                                                                                                                                             | previews, owner testing, sandbox integrations | fake test data and/or owner-entered admin data; never production personal data                                                    |
| production                                                                                                                                                                          | real customers                                | **only genuine admin-entered and published content**; bootstrap settings/admin by approved secure procedure, never sample catalog |
| Each environment has its **own database** and its own secrets. Migrations run automatically in CI/deploy for staging and production **only after owner approval** for each release. |

## Background jobs

| Job                                      | Schedule          | Purpose                                                           |
| ---------------------------------------- | ----------------- | ----------------------------------------------------------------- |
| `notifications.process`                  | every minute      | send queued email/SMS with retries                                |
| `orders.release-unpaid`                  | every 5 minutes   | cancel unpaid online orders past reservation expiry; return stock |
| `bestsellers.compute`                    | daily (or weekly) | write `bestseller_snapshots`                                      |
| `sales.activate-expire`                  | every minute      | (optional) cache invalidation at campaign start/end               |
| `carts.cleanup`                          | daily             | remove old guest carts                                            |
| `otp.cleanup`                            | daily             | remove expired OTPs and tokens                                    |
| All job endpoints require `CRON_SECRET`. |

## Caching and images

- Images: files go to guarded object storage through admin upload flow, while `media_assets` in PostgreSQL stores metadata/path/alt/usage. Serve optimized WebP/AVIF when supported; covers suggested 2:3. Do not store binary images in DB; reject unauthorized upload attempts.
- Implement owner-controlled media library, draft-vs-public asset rules, integrity checks, orphan cleanup and revalidation as specified in `docs/11-admin-cms-and-media.md`.
- Revalidate by tag when products, prices, stock, banners or collections change.

## Environment variables

See `.env.example` (names only). The app validates variables required **for the enabled feature/provider/environment** at startup with Zod and refuses to boot in staging/production when required ones are missing. Do not demand live-payment credentials while only sandbox COD is enabled. Storage service credentials are server-only.

## Dependency policy

Prefer few, well-maintained packages. Every new dependency needs: name, reason, license, size, and owner approval in a plan. Run the package audit in CI.

## Implemented M10 shopping boundary

`src/server/shopping` owns validated private list services, capability hashing, current customer checks, transactions, idempotent cart receipts, merge and sharing. `/api/shopping/[action]` accepts strict bounded requests behind signed client-address/origin checks and DB rate limits. Client modules only display validated public DTOs and submit intent; browsers never access DB/storage credentials or calculate totals.

The root provider serializes writes, rejects stale responses across viewer changes, refreshes on navigation/focus/pageshow and broadcasts token-free invalidation. Lists and routes are private/no-store/no-referrer. `/favorites/shared#<capability>` clears its fragment before a bounded POST read; capability remains volatile only. Invalid account authority cannot fall back to a guest. Local `SHOPPING_ENABLED` defaults false; component workshop disables it. Existing test adapter and TLS runtime are reused without new dependencies. Cart/favorites use SERIALIZABLE transactions with ordered version claims; only rolled-back Prisma P2034/P2002 failures retry (three attempts maximum). Business/auth/stale-version failures remain visible.

The single exported pricing function now has catalog/cart/checkout cases, bounded integer/BigInt math and unchanged catalog badge results. The approved commerce batch adds configured delivery/VAT, atomic COD placement and protected orders as described in the current commerce note above; full M9 promotions remain absent. The future cleanup jobs above remain unimplemented and require a separately approved retention/deletion plan.

## Grouped published category counts

The category directory uses one static tagged Prisma read grouped by category membership and product type from each current published snapshot. Published status/time/schema and an active variant are required; DISTINCT product IDs prevent duplicate memberships/variants from inflating counts. A single lookup supplies book/stationery/untyped counts, with missing entries displayed as zero. This replaces one concurrent database query per category, preserving pool capacity for shopping and other requests. No draft/historical membership or browser database access is used.
