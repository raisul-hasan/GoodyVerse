# Plan: Commerce core — checkout, COD orders and fulfilment

**Date:** 2026-12-06 (Asia/Dhaka)
**Milestone:** M10 completion; scoped M9 delivery/final pricing, M11 orders, M12 COD, M15 account/orders/addresses and M16 administrator fulfilment.
**Branch:** feat/commerce-core, created after approval from reviewed M10 handoff eedcc66.
**Status:** Scoped local COD batch ACCEPTED by the owner on 2026-12-07. Plan and all four separate section 1.7 scopes were APPROVED on 2026-12-06, including the explicit combined-batch exception; Amendments 1-5 were approved before their changes. Await a confirmed next task.

## 1. Goal

Deliver a real local purchase path: an administrator configures delivery and checkout rules, a guest/customer places a COD order, stock is reserved safely, the buyer sees the order, and an administrator confirms, packs, ships and completes it. Extend the existing application.

This begins the broader remaining-feature request. Online payments, real messages, courier integrations and production are subsequent deliveries.

## 2. Scope

### Explicit proposed batch exception

AGENTS section 1.5 normally requires M10 acceptance before another milestone. M10 is not accepted and its local shopping flag is off. **Approval of this plan explicitly authorizes one combined task with five working checkpoints and one final batch report/ACCEPTED gate, replacing intermediate milestone sign-offs only for this scope.** Finish M10 first. Do not mark excluded original milestone requirements Accepted. Section 1.7 remains mandatory; prior task permissions do not authorize these new actions.

### In scope

- Finish cart/favorites, including the pending visual correction: scope the existing product-image collection and hero section to actual main DOM; wait for the visible named hero and poll its computed size while retaining the exact 32–44px bounds. Preserve all existing assertions, timeouts and projects. This explicitly incorporates proposed M10 Amendment 4. Keep the verified read-only keepalive fix. Enable local shopping after its checks pass.
- Admin → Commerce: save/preview/publish mandatory owner-entered checkout policy: first order number, VAT mode/rates/delivery VAT treatment, COD open-order limit/high-value policy, manual confirmation readiness, published terms/returns references. No unconfirmed fee, tax, order number or limit is seeded. The number base becomes immutable once an order exists.
- Admin → Delivery: zone/area management with division, district and area, fee, expected delivery days and COD availability; drafts, deliberate publication, archival, overlap validation and published-only checkout reads. The owner enters real data through forms without SQL/CSV.
- Checkout /checkout: guest/customer contact, optional guest email, validated Bangladesh phone, delivery address/area, optional saved address, available delivery options, COD selection, review and final server total. No pre-order purchase. Recommended order quantity limit matches the approved cart limit: 10 per variant subject to stock.
- Extend the sole price entry with a checkout case for current published item prices, configured delivery and explicitly selected VAT treatment. Integer poisha/BigInt, half-up once per line and bounded totals. M10 cart stays items-only until delivery selection. No nonfunctional coupon/gift/campaign field.
- Place order: current actor/cart version, request UUID, acknowledged fresh quote; re-read published product/policy/zone data and recalculate inside the transaction. Conditional stock reservation, movements, immutable snapshots, idempotency receipt, timeline event and notification-outbox entry commit together. Clear only the purchased owner's cart rows after success; preserve favorites/history.
- Protected /order-confirmation/<id>: actual order reference/items/address/amounts/COD status/delivery estimate. Current customer ownership or a strong guest-order session is required; order number/UUID alone grants no access.
- /track-order: number/phone lookup restricted to the current customer's own orders or strong current guest-order session, with actual timeline/manual tracking reference. Cross-device phone-only lookup needs M13 and is not exposed.
- Customer account: real overview/counts, newest-first order list/details, permitted cancellation, saved address add/edit/archive/default. Changing an address cannot change past orders. Same-browser guest claim requires both the guest capability and a currently verified matching account email; no automatic attachment based on unverified checkout contact.
- Admin → Orders: filtered/paginated list and private detail/timeline; pending → confirmed → packed → shipped → delivered, with cancellation before shipping. First-time COD requires recorded human phone confirmation before confirmation. Manually entered carrier/reference fields do not call a courier API.
- COD accounting: starts unpaid. A current-2FA administrator can record matching settlement after delivery as cash_collected, with idempotency, audit and event history. Never mark an online payment paid or pretend a gateway exists.
- Persist an unsent transactional outbox referring to order/event IDs. No real sender/worker in this batch and no customer-facing claim that a message was sent.
- Mobile/keyboard/loading/empty/error support, retained charcoal and Paper & Pine, current fonts/tokens and reference-10 account composition. Preserve existing catalog/media/CMS publishing.

### Working checkpoints

1. Finish, verify and enable M10; working commit.
2. Add reviewed persistence/permissions and admin policy/delivery forms. Verify isolated DB, then identical migration on the exact development project; working commit.
3. Final quote, checkout, atomic COD placement and protected confirmation; working commit.
4. Account orders/addresses/claims and administrator fulfilment/settlement; working commit.
5. Full baseline plus commerce verification, local readiness/flags, walkthrough, feature map and final batch report. Request ACCEPTED; do not start another batch.

### Out of scope

Online SSLCommerz/cards/mobile-wallet integration, refunds, online unpaid-expiry jobs; campaign/coupon/free-gift administration/calculation; real email/SMS/OTP/social/bot providers; courier APIs; cross-device/phone-only claims; delegated staff provisioning; manual admin order creation; returns/refunds, PDF invoices/packing slips, profile/contact/account-deletion features; reviews/Q&A/newsletter/bestsellers/reporting; production SEO/analytics/performance/deployment.

No staging/production changes, domains/DNS, paid resources, new projects/buckets, package downloads/upgrades, real messages, push/merge/tag/release, merchant seeds, cleanup/reset/deletion or edits to applied migrations. Do not weaken local-only runtime guards or change theme/font/dimension tokens.

### Remaining delivery sequence (not implementation approval)

After this batch is accepted and another task confirmed: (A) offers plus online payments/provider-backed verification/messages; (B) full customer account, returns/refunds, courier and operations; (C) moderation/marketing/bestsellers and remaining storefront content; (D) production environment, real shop data, domain, providers, backups/restore, monitoring and launch. The original full scope is retained.

## 3. Files

During planning change only this plan, PROGRESS and DECISIONS. These are the bounded implementation paths; extra source/schema/dependency requirements need an amendment.

**Amendment 5 approved additions:** src/server/catalog/public.ts (grouped category counts only); src/app/category/page.tsx (grouped count lookup only); tests/integration/catalog-publication.test.ts (added count regressions; all existing checks retained).

**Create:**

- docs/plans/2026-12-06-commerce-core.md
- docs/reports/2026-12-06-commerce-core.md
- prisma/migrations/20261206000000_commerce_core/migration.sql
- src/lib/phone.ts
- src/server/commerce/policy.ts
- src/server/commerce/schemas.ts
- src/server/commerce/settings.ts
- src/server/commerce/readiness.ts
- src/server/commerce/client.ts
- src/server/delivery/schemas.ts
- src/server/delivery/admin.ts
- src/server/delivery/public.ts
- src/server/checkout/schemas.ts
- src/server/checkout/service.ts
- src/server/checkout/client.ts
- src/server/checkout/cookies.ts
- src/server/orders/schemas.ts
- src/server/orders/create.ts
- src/server/orders/access.ts
- src/server/orders/read.ts
- src/server/orders/transition.ts
- src/server/orders/guest.ts
- src/server/orders/claim.ts
- src/server/payments/schemas.ts
- src/server/payments/cod.ts
- src/server/addresses/schemas.ts
- src/server/addresses/service.ts
- src/server/addresses/client.ts
- src/server/notifications/outbox.ts
- src/server/inventory/transactions.ts
- src/app/api/checkout/[action]/route.ts
- src/app/api/orders/[action]/route.ts
- src/app/api/addresses/[action]/route.ts
- src/app/checkout/page.tsx
- src/app/checkout/loading.tsx
- src/app/checkout/error.tsx
- src/app/order-confirmation/[id]/page.tsx
- src/app/track-order/page.tsx
- src/app/track-order/loading.tsx
- src/app/track-order/error.tsx
- src/app/account/orders/page.tsx
- src/app/account/orders/loading.tsx
- src/app/account/orders/error.tsx
- src/app/account/orders/[id]/page.tsx
- src/app/account/addresses/page.tsx
- src/app/account/addresses/loading.tsx
- src/app/account/addresses/error.tsx
- src/app/admin/commerce/page.tsx
- src/app/admin/commerce/actions.ts
- src/app/admin/delivery/page.tsx
- src/app/admin/delivery/actions.ts
- src/app/admin/orders/page.tsx
- src/app/admin/orders/actions.ts
- src/app/admin/orders/loading.tsx
- src/app/admin/orders/error.tsx
- src/app/admin/orders/[id]/page.tsx
- src/components/admin/commerce-settings-editor.tsx
- src/components/admin/delivery-editor.tsx
- src/components/admin/order-list.tsx
- src/components/admin/order-editor.tsx
- src/components/customer/account-navigation.tsx
- src/components/customer/account-overview.tsx
- src/components/customer/orders-list.tsx
- src/components/customer/order-detail.tsx
- src/components/customer/address-editor.tsx
- src/components/customer/address-list.tsx
- src/components/customer/guest-order-claim.tsx
- src/components/shop/checkout-form.tsx
- src/components/shop/checkout-summary.tsx
- src/components/shop/order-confirmation.tsx
- src/components/shop/order-lookup.tsx
- scripts/migrate-commerce.ts
- scripts/setup-commerce.ts
- playwright.commerce.config.ts
- tests/helpers/commerce.ts
- tests/unit/commerce-settings.test.ts
- tests/unit/delivery.test.ts
- tests/unit/checkout-price.test.ts
- tests/unit/order-rules.test.ts
- tests/unit/phone.test.ts
- tests/unit/commerce-validation.test.ts
- tests/integration/commerce-settings.test.ts
- tests/integration/delivery.test.ts
- tests/integration/checkout.test.ts
- tests/integration/orders.test.ts
- tests/integration/order-security.test.ts
- tests/integration/addresses.test.ts
- tests/integration/cod.test.ts
- tests/commerce-e2e/checkout.spec.ts
- tests/commerce-e2e/orders.spec.ts
- tests/commerce-e2e/commerce-admin.spec.ts

**Change:**

- prisma/schema.prisma
- src/server/pricing/index.ts
- src/server/inventory/service.ts
- src/server/inventory/schemas.ts
- src/server/auth/permissions.ts
- src/server/customer-auth/service.ts
- src/server/config/env-schema.ts
- src/server/config/env.ts
- src/server/shopping/cart.ts
- src/server/shopping/schemas.ts
- src/server/shopping/service.ts
- src/server/shopping/cookies.ts
- src/server/shopping/client.ts
- src/server/cms/schemas.ts
- src/server/admin/actions.ts (approved Amendment 4 fixed-code CMS readback diagnostic only)
- src/proxy.ts
- src/components/admin/admin-shell.tsx
- src/components/admin/content-editor.tsx (approved Amendment 2 preview prop only)
- src/components/admin/collection-editor.tsx (approved Amendment 2 preview prop only)
- src/components/admin/product-editor.tsx (approved Amendment 2 live-view prop only)
- src/app/layout.tsx
- src/components/shop/shopping-provider.tsx
- src/components/shop/product-card.tsx
- src/components/shop/footer.tsx (approved Amendment 3 ordering status only)
- src/components/shop/price.tsx
- src/components/shop/cart-view.tsx
- src/components/shop/cart-drawer.tsx
- src/components/shop/variant-selector.tsx
- src/app/account/layout.tsx
- src/app/account/page.tsx
- src/styles/components.css
- scripts/serve-preview.ts
- scripts/setup-shopping.ts
- package.json
- .github/workflows/ci.yml
- playwright.config.ts
- tests/unit/cart-price.test.ts
- tests/unit/catalog-price.test.ts
- tests/unit/permissions.test.ts
- tests/unit/env-schema.test.ts
- tests/unit/content-validation.test.ts
- tests/integration/audit.test.ts
- tests/integration/inventory.test.ts
- tests/integration/permissions.test.ts
- tests/integration/customer-auth.test.ts
- tests/integration/shopping.test.ts
- tests/integration/shopping-security.test.ts
- tests/e2e/storefront-design.spec.ts
- tests/e2e/scaffold.spec.ts (approved Amendment 4 footer copy literal only)
- tests/e2e/admin-cms.spec.ts (approved Amendment 1 fixture preparation only)
- tests/e2e/customer-auth.spec.ts
- tests/e2e/shopping.spec.ts
- tests/e2e/shopping-sharing.spec.ts
- README.md
- START-HERE.md
- docs/02-business-rules.md
- docs/03-architecture.md
- docs/04-data-model.md
- docs/06-pages-spec.md
- docs/07-integrations.md
- docs/08-security-testing-launch.md
- docs/09-roadmap.md
- docs/13-admin-operating-guide.md
- docs/OWNER_INPUTS.md
- docs/PROGRESS.md
- docs/DECISIONS.md
- docs/storefront-feature-map.md
- docs/plans/2026-12-05-cart-favorites.md
- docs/reports/2026-12-05-cart-favorites.md
- .env.example

Ignored .env.local may change only under the new private-handling gate. Retain reviewed pre-change schema/diagnostics and existing owned TLS/test artifacts in ignored .local/. Regenerate ignored Prisma client; do not hand edit/stage it. Package scripts/CI may change, but dependency pins and lockfile must not. Restore the owner's pre-existing next-env.d.ts development imports after framework commands and never stage it.

**Delete:** none. Only successful checkout may remove the acting owner's cart-item rows under the separate scope approval. Addresses and delivery rows archive instead of deleting; no parent/history/file/branch removal.

**Implementation note, checkpoint 1:** The complete baseline exposed a WebKit page error from the installed Next router's speculative RSC prefetch during hard navigation. The already-listed admin-shell.tsx now uses on-demand links (prefetch=false), including its storefront link; navigation, current permission checks and all strict browser assertions remain. This routine navigation fix stays within the listed source inventory. No vendor patch, package upgrade or test exception. Component and baseline suites must run sequentially with separate retained artifact paths after their concurrent output-folder collision.

Further checkpoint diagnostics in listed files: shopping-sharing.spec.ts observes the native menu close event and completed focus restoration before handing keyboard focus to the cart trigger, retaining its existing visibility/Enter/Escape/focus assertions and adding real-condition assertions under the same defaults. A closed-dialog observation uses includeHidden only for reading its event flag; visible dialogs must still pass all original visibility checks. shopping/service.ts emits only fixed setup/request and allowlisted database error categories for unexpected 503s; never messages, causes, inputs, tokens or personal values. Public replies/security behavior stay unchanged.

## 4. Database changes

One reviewed forward migration, 20261206000000_commerce_core, after the existing five. Apply first to owned 127.0.0.1:55432/goody_verse_test, then the exact verified Singapore development project nsbxedrbzdqikjowbusp over current verified TLS. No staging/production or shadow reset; preserve historical SQL/checksums/records. Prisma owns migration history; project rules override the skill's generic direct-DDL/Supabase CLI iteration workflow.

Add **13 private tables**, moving the exact application/RLS inventory from **36 to 49**:

| Model / table | Fields and invariants |
|---|---|
| CommercePolicy / commerce_policies | Singleton, optimistic version, draft/published revision pointers, admin actor/timestamps; only publication drives checkout |
| CommercePolicyRevision / commerce_policy_revisions | Immutable validated JSON, unique policy/version, required owner choices and terms/returns snapshot references |
| DeliveryZone / delivery_zones | Stable ID, versions/revision pointers/lifecycle/admin provenance; archive without rewriting orders |
| DeliveryZoneRevision / delivery_zone_revisions | Immutable fee/days/COD/selected-area snapshot, unique zone/version |
| DeliveryArea / delivery_areas | Stable ID/zone FK, normalized division/district/area, private draft membership and active published projection; indexed, unique active normalized assignment |
| GuestOrderSession / guest_order_sessions | Unique purpose-separated SHA-256 capability digest, expiry/timestamps; proposed 30 days, independent Secure/httpOnly/Lax host-only cookie issued on placement |
| CustomerAddress / customer_addresses | Current owner FK/version/contact/address/area/default/archive; max 20 active per owner and one active default |
| Order / orders | Unique number, customer or guest-session provenance, status/payment/version, immutable contact/address/zone/policy/terms snapshots, integer amounts, phone digest, optional manual carrier/reference, UTC timestamps |
| OrderItem / order_items | Order/variant FKs, immutable title/SKU/options/image-reference/price/tax/quantity/line snapshots, unique order/variant in this no-gift scope |
| OrderEvent / order_events | Append-only state/payment/claim timeline, typed user/guest provenance, unique stable event key, safe notes |
| CheckoutReceipt / checkout_receipts | Globally unique request UUID, server owner binding/input/quote digest, unique order reference/timestamp; immutable replay result |
| Payment / payments | COD method, order FK, amount, unpaid/cash_collected state/version, unique settlement request/reference; no card fields or invented gateway response |
| NotificationQueue / notification_queue | Unique event/template key, order/event references, pending/attempt metadata; no raw capability or duplicated recipient/contact payload |

Create orders_number_seq with runtime USAGE only. Use the owner's configured immutable base to format GV-... from the sequence; no privileged SETVAL/restart or guessed first merchant number. Sequence gaps after failed allocations are normal; never reuse or renumber an order. Add a unique number constraint.

Extend User/Variant relations. Extend inventory_movements with order/guest-session FKs and actor kind. **The existing user_id becomes nullable only for the explicit new guest-order shape**, with strong new provenance CHECKs: ordinary adjustments still require a real administrator; anonymous sale/cancel requires its order and guest session. Never create fake users to satisfy the old FK. Preserve all old values/actors; stop if any existing row is incompatible. Add unique partial order/variant/reason movement key while retaining the existing submission key and append-only history. All writers call the shared transaction-taking movement routine; no parallel ad-hoc stock path.

Index every FK and owner/date, guest/date, number, status/date, phone/status, delivery assignment and outbox path. Bound poisha/quantity and owner/receipt shapes. Revisions/items/events/receipts are immutable; a trigger protects order snapshot columns while permitting only the planned status, settlement, shipping-reference and owner-claim changes. Orders/payments use optimistic version/current authority and audit/event history. No DELETE on new tables, no UPDATE on append-only tables and no wider old-table grants than exactly reviewed inventory needs.

Enable RLS on all 13 using the existing restricted server-runtime model; no PUBLIC/anon/authenticated grants, SECURITY DEFINER or browser Data API. Better Auth server checks provide user ownership; do not substitute Supabase auth.uid(). Update the exact audit inventory to 49 while retaining every assertion. Preflight all six active checksums and distinguish resolved migration attempts. The old shopping-only migration runner remains historical and must not apply this new migration.

## 5. Dependencies

| Package | Why | License | Size |
|---|---|---|---|
| None added/upgraded/removed | Existing Next/React/Prisma 7.10.1/pg/Zod/crypto cover this scope | Existing approved licenses | 0 added package downloads; measure resulting application bundles |

Keep every pin/override/lockfile. Add only a test:commerce command and CI wiring. Missing package/browser/binary or incompatible vendor types require an amendment, not an implicit install or weakened check.

## 6. Commands that will be run

- Planning: read-only source/status/diff/CLI/doc checks. After plan and sensitive approvals, create feat/commerce-core; small explicit-path Conventional Commits per checkpoint. No main/push/merge/tag.
- Retain .local/commerce-schema-before.prisma. Installed Prisma migrate diff from that schema to prisma/schema.prisma outputs the one new migration, reviewed with constraints/RLS/grants before first application. No db push/reset, historical SQL edit or automatic shadow recreation.
- npm run db:validate; npm run db:generate; node --import tsx scripts/migrate-commerce.ts --target test; checks; then --target development --confirm-project nsbxedrbzdqikjowbusp under its separate gate.
- Complete current M10 correction/verification first; preserve every font bound/security assertion and the verified WebKit read-lifetime fix.
- npm run lint; npm run typecheck; npm run format:check; npm run check:contrast; npm run test:unit; npm run test:integration; npm run build; git diff --check; explicit-file Prettier formatting.
- Full existing npm run test:e2e, separate npm run test:commerce, npm run test:components. Baseline explicitly sets CHECKOUT_ENABLED=false; commerce config runs CHECKOUT_ENABLED=true on the same owned isolated app/DB. New specs are outside baseline testDir, so no old case is excluded. All six browser projects remain. Serialize singleton commerce-fixture workflows and explicitly exercise concurrency inside DB/browser cases. No DB-writer/suite overlap, higher timeout or new retry/security exception.
- Prepare CI for both suites without running remote CI, downloading images or pushing.
- After verification: existing setup-shopping and new setup-commerce narrowly enable approved local switches without printing/changing existing values. Start/control only the owned npm run dev:https preview. Agent performs no development merchant/order fixture entry.
- Privacy-safe browser diagnostics, nonsensitive screenshots and configured-secret/public-bundle/server-trace scans. No credentials, capabilities, proofs, inbox or personal address in logs/chat/screenshots.

## 7. Environment variables and secrets needed

Names only; no env file is read during planning.

New CHECKOUT_ENABLED defaults false and is local-only. It controls new order acceptance; disabling it leaves authorized existing-order reads/cancellation/fulfilment available.

Existing APP_ENV, SHOPPING_ENABLED, database/TLS/test ownership inputs, customer/admin configuration and RATE_LIMIT_PEPPER are handled privately only under the new gate. Random independent guest capabilities store hashes; no new provider key is needed.

No payment/SMS/email/courier/production credential or CRON_SECRET is requested for this scope. Preserve keys and owner identity; never re-bootstrap admin. Only add the default-off flag to .env.example and narrowly update ignored .env.local after permission.

## 8. External services touched

Planning: read-only official documentation on documented Supabase/Prisma hosts. Implementation: the existing owned local test PostgreSQL and exact Singapore development PostgreSQL with verified TLS. Reuse existing publications/media without creating a bucket or new storage smoke object.

No Data API/Auth migration, new account/project, paid resource, real payment/message/courier call, staging/production mutation, deployment or push.

Sources reviewed 2026-12-06:
- https://supabase.com/changelog.md — relevant current announcements do not require replacing this pinned server-Postgres path.
- https://supabase.com/docs/guides/database/postgres/row-level-security.md — grants plus RLS and private access model.
- https://www.prisma.io/docs/orm/fundamentals/transactions — all-or-nothing writes. Current docs show a newer client API; use locally verified installed Prisma 7.10.1 generated $transaction signatures, without upgrading or copying incompatible examples.

Project migration rules supersede the skill's generic direct-DDL/CLI workflow.

## 9. Risks and how they are handled

- Unaccepted M10/scope expansion: explicit batch exception needs approval; finish M10 first and retain partial milestone coverage. No inferred production permission.
- Unknown business values: mandatory admin publication; missing fields disable order acceptance. Do not seed Tk 60, VAT, order number, COD limits or delivery promises.
- Price/address/catalog changes: quote fingerprint includes current cart, publication, policy/zone revisions and normalized input. Require acknowledgement of changed totals; recalculate inside placement. Read/validate quote before own stock deduction; never reject the order by repricing against stock it just reserved. Save immutable accepted facts.
- Oversell/replay/cancel: current actor/cart version, consistent phone/variant lock order and atomic conditional subtraction/movement. Order/items/receipt/event/outbox commit together. Last copy gives one success; unique reversal/version checks restore once. Retry only proven rolled-back conflicts.
- COD cap race: normalize/purpose-hash phone; serialize its limit check before counting active COD orders. Enforce published thresholds and human first-time confirmation. Do not auto-cancel unpaid COD using future online-payment expiry rules.
- IDOR/PII/claims: authoritative current customer/session or independent guest digest; exact current admin permission+2FA. No number-only access or email-only bulk claim. Clear guest-order cookie on customer logout; claimed orders reject old guest authority. Owner-bound address/default/archive. Logs and generic errors never expose contacts.
- Policy/sequence: previous revisions and orders unchanged; no base change after orders exist, sequence restart or guessed default. Unique published delivery assignments.
- Operations: cash_collected is a recorded COD settlement, not verified online paid. Unsent outbox never becomes “email sent.” Missing providers/returns remain absent.
- Migration: exact target/checksum/drift/RLS/grants; isolated first then development. Explicit guest movement CHECK replaces only the old blanket non-null rule; no loss of actor provenance or historical data.
- Visual readiness: actual-main lookups and real-condition waits, preserving every range/media/count/console/security expectation. Never hide failures by repeated runs until green.

## 10. Test plan

Unit: integer item/delivery/VAT totals and rounding, all selected VAT modes/overflow, stale quote, policy/delivery/address/phone validation, COD/cancellation/state rules. Preserve catalog pricing/role assertions.

Real DB: draft publication isolation; unique delivery assignments/default address; exact 49-table RLS/grants; immutable snapshots/receipts/events and movement provenance; last-copy/phone-cap/duplicate/cancel/settlement races; full rollback; guest-to-customer repost cannot create another order; only successful cart clear; old order survives later price/address/policy edits.

Security: current role/session revocation, forged totals/owner/stock/payment/zone, same-origin/proxy/body/rate limits, guest/customer/staff/admin matrix, guessed references, expiry/digests/cookie realms. Staff remain denied; no staff provisioning.

Browser: existing full baseline plus separate commerce workflow in all Chromium/Firefox/WebKit desktop/mobile projects. Real guarded admin config → guest/customer COD checkout → protected confirmation/history → admin confirmation/packing/shipping/delivery/settlement → cancellation/address/claim. Both themes and normal/reduced motion at 360/768/1280. Retain original Windows WebKit native SameSite metadata limitation with actual wire/origin checks; no new waiver.

Fixtures: owned isolated fake runtime only, admin form/service entry, retained records/history, no cleanup/reset/development merchant orders. New commerce specs omit sensitive traces and blank/close failure contexts only under the separate gate; assertions remain.

Manual: /admin/commerce and /admin/delivery publish actual settings/legal references; real admin product entry; /shop → /cart → /checkout → protected confirmation; /account/orders, /account/addresses, /track-order; /admin/orders fulfilment and manual COD settlement. All on https://127.0.0.1:3000. Owner performs any actual development business/order entry privately.

## 11. Acceptance criteria

- [x] Plan/batch exception and separate sensitive gates approved; exact inventory/checkpoints.
- [x] M10 finished/activated without weakened assertions or falsely accepted original milestones.
- [x] Admin forms configure/publish required policy/zones; missing data cannot produce an order.
- [x] Guest/customer COD purchase persists correct total/snapshots/protected confirmation/stock without manual SQL/CSV.
- [x] Last-copy, duplicate, phone cap and cancellation invariants hold; history preserved.
- [x] Owner-only account/addresses/claims; admin actions current-2FA guarded/audited.
- [x] Theme, responsive/states/keyboard/motion and existing features retained; no fake provider or production content.
- [x] Reviewed migration/49-table permissions verified only on owned test and exact development; all checks/scans pass with actual output.
- [x] Local walkthrough/report/feature map/memory accurate.
- [x] Owner ACCEPTED covers only this batch.

## 12. Rollback

Turn CHECKOUT_ENABLED=false to stop new orders while retaining authorized existing-order reads/cancellation/fulfilment. Keep shopping independent. Unpublish a problematic policy/zone through audited UI, never rewrite old orders or reset stock/sequence. Use reviewed revert commits, not reset/force-push. Retain additive tables; applied schema repairs require a new forward amendment. Preserve all secrets/history/owner generated file and ignored artifacts. No destructive down migration or production rollback.

## 13. Open questions and assumptions

Recommended first slice is local COD. Gateway/provider credentials are not configured and no real integration is simulated.

Owner enters/publishes actual delivery fees/areas/days, VAT, first number and COD limits/manual-confirmation readiness before selling. No unrelated domain/provider/returns answers are required to build these configurable forms.

Proposals adopted only through plan plus applicable business gate: checkout cap 10 subject to stock, guest-order session 30 days, 20 active addresses/customer, bounded 100-row lists/strict request sizes. No unanswered selection is treated as an owner fact.

No coupons/gifts/campaigns means full M9 remains incomplete. Cross-device/phone-only claims, online expiry, profile/returns and external providers remain original M4/M11/M12/M15/M16 dependencies. Agent never calls a real person; admin records the human COD procedure.

Any different package/host/file/schema/security rule needs a concrete amendment; routine fixes already inside this approved inventory keep progressing without invented permission gates.

## 14. Owner decision

Approval explicitly includes the batch exception/checkpoints/one final acceptance. It does not itself satisfy section 1.7.

- [x] APPROVED ? owner replied approved on 2026-12-06
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

### Separate scoped section 1.7 approval

**Status:** APPROVED on 2026-12-06: owner replied "approved for all four scoped actions". The four scopes below are authorized for this plan; no additional permission is inferred.

Ask once after plan approval, before affected implementation, for explicit APPROVED covering:

1. This plan's configurable business rules, guest provenance/claim/logout and exact new admin actions: commerce read/write/publish, delivery read/write/publish, orders read/confirm/pack/ship/deliver/cancel/collect-COD. All admin-only/current 2FA; customers only own orders/addresses; staff denied. No role provisioning/public admin signup or weakened check.
2. Private handling of only .env.example/.env.local and existing owned ignored TLS/test/commerce artifacts, narrow default-off CHECKOUT_ENABLED setup, preserved existing values, no secret output. New commerce specs alone omit sensitive traces; every assertion stays.
3. Exact reviewed forward migration/sequence/runtime grants and explicit inventory guest-actor shape on owned isolated test and exact development only, with 49-table RLS/old-data verification. No staging/production/reset/public grants/history edits.
4. Acting-owner successful checkout cart-item removal, stock reservation/exact reversal, own address archive/default/claim and guest-cookie revocation, guarded human COD fulfilment/settlement and audited isolated-fixture policy revisions. No parent/history/file/branch deletion, refund, real provider/message, paid resource, deployment or push.

Prior M10/working-app sensitive approvals do not authorize this new scope.

## 15. Admin-first content and visual impact

/admin/commerce and /admin/delivery deliberately draft/preview/publish real settings. Quotes use published revisions; orders preserve snapshots. Existing catalog/media/CMS contract remains.

/admin/orders requires exact current admin permission+2FA and transactional audit/events. Guest/customer/staff denials and expired/changed-actor checks apply. Customer reads never inherit admin authority.

Reuse published media references only; no upload-provider rewrite, bucket, merchant seed or cleanup. Saved order snapshots are private authorized history, not a route to leak draft metadata.

Account follows screenshot 10 with actual rows/counts; checkout uses current cart/forms/panels and specified contact/address/review structure. No token/font/palette change. Existing motion/focus primitives, reduced-motion and mobile checks remain.

Published VAT policy must also provide an accurate price disclosure on product/catalog/cart surfaces, including explicit exclusion wording if the owner selects exclusive VAT. Do not wait until Place order to reveal the treatment or fabricate a rate before configuration. Public layout/card/price integration is listed above; actual amounts remain calculated only in the server pricing entry.

Owner can configure and run the complete scoped COD purchase/fulfilment flow through UI without SQL/CSV/deployment. Full application/production readiness remains later delivery.

## Plan Amendment 1 - bound isolated singleton menu fixtures without deleting history

**Status:** APPROVED by the owner on 2026-12-06. Implement only the bounded isolated fixture preparation below; all original checks remain.

**Evidence:** Checkpoint 1's sequential complete baseline finished 179 passed / 1 failed (11.8m). Firefox desktop's existing singleton menu workflow did not display its "Content archived." message within the existing five-second assertion. Its trace records the final archive action returning HTTP 200, ok=true and archived state in 132.979ms, while the failure snapshot still shows the prior published message and disabled pending controls. The source renders each menu's parent options against every saved link, so retained fixture growth magnifies the client work. A read-only owned-test inspection found 84 saved links and 84 retained item rows in each header/mobile/footer menu, approaching the unchanged 100-link schema limit. Repeating the old append-only fixture setup eventually exhausts that limit even when application behavior is correct.

**Proposed bounded change:** Add only tests/e2e/admin-cms.spec.ts to this plan's change inventory. In its existing advisory-locked singleton workflow, after verifying the owned isolated test database and the existing menu's technical @test.invalid creator, use the current assured fixture administrator and real guarded getCmsDraft/saveCmsDraft services to save an empty replacement draft membership before navigating to that menu's existing form. Existing navigation-item rows are marked inactive through the existing CMS save behavior, never deleted; all revision/publication/audit history remains. Do not change published pointers, archive merchant records, manipulate SQL directly, or run this preparation in development. Then execute the original Add link -> Save -> unpublished check -> Publish -> public check -> Archive workflow through the browser unchanged.

Add assertions that every prior item and revision identity still exists, the new draft revision/audit is appended, and the previously published pointer remains unchanged during preparation. Preserve all original positive/negative publication, image, role, CSP, zero-error, geometry and keyboard assertions, all six projects, current timeouts and zero retries. This does not raise the 100-link limit or remove support for merchant menus.

**Why approval:** This exact existing test file is outside the commerce-core plan's bounded implementation inventory. AGENTS section 1.4 says, "If you must deviate, stop, write a short Plan Amendment in the plan file, summarize it in chat, and wait for APPROVED again." This amendment also explicitly scopes the audited isolated fixture-draft supersession; no old data/history is removed. All original plan and four scoped approvals remain valid for their existing scope.

**Files:** Change this plan, PROGRESS, DECISIONS and the existing draft M10 report for proposal/verification records; after approval, change only the added test file for this correction. No additional application component/service, package, schema, environment value, external destination or deployment change.

**Verification:** Run the affected existing singleton workflow in Firefox desktop/mobile and then a complete baseline across all six projects, sequentially with separate ignored artifact paths. Retain all failed-run evidence. Do not increase timeouts, retries or weaken assertions, run unrelated suites concurrently, or retry unchanged failures until green. Recheck lint/types/format and owner generated imports. Only after successful checkpoint verification enable the already-approved local shopping flag, review the public loopback preview, commit and continue checkpoint 2 under the existing combined-batch approval.

**Local-state correction:** After the 179/180 run Codex mistakenly launched local activation before branching on the exit status. The narrow setup flag was immediately restored to its prior false value, other private values preserved, and the owned development preview stopped. Ports 3000/3001 are no longer listening. No commerce schema, development merchant fixture or order was created.

**Rollback:** Use a reviewed source revert if unsuitable. Preserve all item/revision/audit rows and prior diagnostics. The additive fixture draft revision remains history; never reset/delete/restore SQL or alter published data behind the guarded CMS.

- [x] APPROVED - Amendment 1
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 2 - load admin preview links on demand

**Status:** APPROVED by the owner on 2026-12-06. Apply only the three existing link props below and retain all current checks.

**Evidence:** The fresh close-event baseline completed 179 passed / 1 failed (10.6m). The CMS fixture correction and shopping keyboard hand-off passed across all six projects. WebKit-mobile's existing product/publishing workflow retained its strict zero-page-error assertion and caught the same canceled RSC fetch. Private trace inspection now identifies the exact request as /admin/content/preview/homepage/[id], not the root storefront route. The error occurs 211ms after hard navigation and points into the installed Next prefetch fetch/promise chain. The saved-content preview Link still has default speculative prefetch. Disabling admin-shell navigation prefetch reduced unnecessary reads but did not address this separate link.

**Exact bounded change:** Add only these three files to this plan's change inventory, and add prefetch={false} to their one existing saved-preview/live-view Link each:

- src/components/admin/content-editor.tsx: Preview saved content, currently near line 982.
- src/components/admin/collection-editor.tsx: Preview saved collection, currently near line 430.
- src/components/admin/product-editor.tsx: View live product, currently near line 683.

For each existing link, the complete behavior change is this added prop:

~~~tsx
<Link
  prefetch={false}
  // Preserve every existing href, class, target, rel, child and surrounding guard.
>
~~~

The saved content, collection preview and live product load when deliberately opened. Keep the current href/target/rel, version/publication eligibility, unsaved-change protection, server authorization/2FA, audit, layout and appearance. No new feature, refactor, framework/vendor patch or dependency. No test-file edit for this amendment.

**Why approval:** These exact three existing components are outside the approved bounded source inventory. AGENTS section 1.4 requires a concrete amendment and owner APPROVED before changing extra files. The original plan, all four scoped permissions and Amendment 1 remain approved. No new secrets/business/token/permission rule or separate sensitive-action scope is introduced.

**Verification:** Rebuild with the current pinned packages; run lint/types/format, the existing strict WebKit desktop/mobile publishing workflows, then a fresh full 180-case baseline across all original projects, sequentially with separate retained artifacts and zero retries. Preserve all original page-error/CSP/role/media/geometry assertions and timeouts. Existing 177-unit/82-DB/12-component and contrast evidence remains relevant to unchanged logic; repeat if the change or a new failure warrants it. Inspect fixed-category shopping diagnostics if a 503 recurs; retain the earlier intermediate six-503 run without claiming a cause. Only after an actual successful complete checkpoint exit enable the already-approved local shopping switch and review the public loopback preview; then continue commerce checkpoint 2 without another intermediate acceptance gate.

**State:** Amendment 1 and keyboard/diagnostic fixes are committed (d0d61f8, 4cc9d39). Current unit 177/14 files, DB 82/10 files, build/lint/types/format pass; focused keyboard workflow all six projects passes. Local shopping is false; development preview is stopped; no commerce schema/merchant/order fixture has been created. Owner next-env imports remain preserved and unstaged.

**Rollback:** Review/revert only these added prefetch props if unsuitable. Preserve all existing links, assertions, diagnostics and database/history. No deletion/reset/down migration/push/deployment.

- [x] APPROVED - Amendment 2
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 3 — accurate footer ordering status

**Date/status:** 2026-12-06; APPROVED by the owner. All original scope/four sensitive approvals and Amendments 1/2 remain valid. This does not reopen their gates or accept a milestone.

**Observed problem:** The completed commerce suite passes all 24 cases / six projects (1.7m), and actual visual review shows that `src/components/shop/footer.tsx` still unconditionally renders “Catalog preview. Ordering will open later.” That statement contradicts an enabled, fully configured COD checkout. The existing Footer does not expose a status/copy prop, and this source file was omitted from section 3's bounded inventory. Do not hide the text with CSS or work around that inventory.

**Exact scope:** Add only `src/components/shop/footer.tsx` to the source change inventory. Give Footer one optional typed `orderingOpen` boolean, default false. In the already-listed root layout, derive it on the server from the local checkout switch AND the existing `commerceReadiness().ready` published-prerequisite service. Show “Cash on delivery is available for eligible delivery areas.” when true, and “New orders are currently unavailable.” otherwise. Keep the current business name, published menus/contact/social content, layout, token classes and all navigation. No new configuration, merchant value, schema, dependency, service, role/auth/business-rule/token change or external destination.

**Tests/files:** In already-listed new commerce browser specs, assert the footer's available wording after complete policy/zone publication, and its unavailable wording while the only test COD zone is archived or the policy is deliberately unpublished; use the real guarded publication services and preserve all records/history. If singleton fixtures already contain other active zones, use guarded policy unpublication/republication to exercise unavailable status rather than assuming a database reset. Retain every current assertion, native-close readiness check, browser, default timeout and zero retries. Update only existing plan/progress/decision/report/operating documentation as needed. No extra test/source file beyond the one Footer component.

**Commands/verification:** Explicit-file formatting, strict types/lint/build and the existing complete baseline, separate commerce suite, components/contrast and privacy scans already required by section 10. Inspect actual charcoal and alternate captures. No package installation, push or deployment. Only after successful final-batch exits run the already-approved narrow local checkout activation and public preview checks. No new sensitive-action approval is required for this copy/prop correction.

**Rollback:** Revert the optional footer prop, conditional text and root-layout argument; retain all schema/migrations/history/merchant content, existing tests and original approvals. No deletion/reset/release.

**Why approval is required:** AGENTS.md §1.4 says, “If you must deviate, stop, write a short Plan Amendment in the plan file, summarize it in chat, and wait for APPROVED again.” The additional source file requires that bounded amendment even though the correction is small. No implementation of this amendment has begun.

**Handoff:** Checkpoints 1–3 committed through 076c9c6. Account/address/claim/fulfilment/COD UI/services are built and the complete commerce suite passes 24/24. Fresh full unit suite 224/20 files and full DB suite 103/17 files pass; the subsequently added exact VAT/threshold case passes with all six checkout DB cases. Build/types/lint/format/37 contrast pairs per preset pass at their recorded points. Final original 180-case regression, fresh consolidated DB count, component run, scans, local checkout activation and final report remain pending. Keep existing failed evidence. Native browser process access is required on this Windows host; no browser security option was altered. Local shopping remains enabled; checkout remains default-off/unactivated, and development preview is stopped. Never modify applied SQL/checksums or stage owner next-env imports.

- [x] APPROVED — Amendment 3
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 4 — synchronize the legacy footer assertion and diagnose CMS readback

**Date/status:** 2026-12-07 (Asia/Dhaka); APPROVED by the owner. Earlier plan, all four sensitive scopes and Amendments 1–3 remain approved. This is not owner acceptance of the batch.

**Observed facts:** The original complete baseline finished 162 passed / 18 failed (12.2m). Twelve failures are two scaffold expectations in all six projects: disabled `/checkout` returned 200 instead of 404, and the old footer assertion still requires “Catalog preview. Ordering will open later.” The latter directly conflicts with the already-approved Amendment 3 unavailable wording. Six other cases need investigation: five browser-error collections include intermittent 503 shopping reads (one also includes retained synthetic media 404s), and one CMS save reports a generic error after its new draft record was committed. Two inspected 503 traces are `/api/shopping/state` at approximately two seconds; their generic bodies contain no diagnostic category. A read-only DB observation confirmed that the failed CMS draft exists. No cause is yet claimed for those intermittent failures.

**Already authorized correction:** The listed proxy and checkout page now return an actual 404 while the local checkout switch is off. Existing order confirmation/reads/cancellation/fulfilment remain available to their authorized owners. The unchanged original route-contract test passes all six projects (6 passed, 11.9s). Build/types/lint/format pass. The listed preview wrapper now forwards only the existing allowlisted shopping error category to stderr; Playwright previously discarded its stdout. No arbitrary message, body, SQL, token or personal value is forwarded. These fixes remain within the original inventory and do not change a test expectation.

**Two precise inventory additions after approval:**

1. `tests/e2e/scaffold.spec.ts`: replace only the old footer `toContainText` literal with the approved “New orders are currently unavailable.” Keep that assertion and every HTTP 404, admin/account redirect, keyboard/focus, geometry, reduced-motion, title, robots, zero-error check, project, timeout and zero retry. This synchronizes factual copy; it does not remove or relax a behavioral/security assertion.
2. `src/server/admin/actions.ts`: in the existing `saveCmsAction` only, wrap its post-save `getCmsDraft` readback in a catch that logs `CMS readback unavailable (<category>).` and rethrows unchanged. Category is only an allowlisted database code (`P1001`, `P1002`, `P1008`, `P1017`, `P2024`, `P2028`, `P2034`) or fixed `unexpected`. Never log `.message`, `.cause`, SQL, input, actor/session IDs, headers, cookies or values. Keep current same-origin, session, exact service permission/2FA, transaction, audit, response and revalidation behavior. This is diagnosis, not a speculative retry or claimed fix.

In the already-listed `scripts/serve-preview.ts`, also forward that exact fixed CMS category line to stderr, alongside the existing shopping allowlist. No arbitrary output promotion. Update existing plan/progress/decision/report docs with actual evidence. No other source/test file is added by this amendment.

**Verification and stop boundary:** Format, strict types/lint/build; run the unchanged affected CMS/publishing/shopping workflows with fixed-category capture, the corrected scaffold spec, then the original complete baseline, commerce suite/components/contrast/scans as required after any real source correction. Preserve every failed result and all data/history. Do not rerun unchanged failures merely until green, raise timeouts/retries, suppress 503s, delete fixtures, or change pool/transaction/security settings speculatively. Any required fix outside the approved inventory needs a concrete further amendment after diagnosis. Existing planned source files can receive routine proven fixes within their current scope.

**No scope expansion:** No package, schema, new destination, external provider, merchant input, design token, role/permission or business rule change. No cleanup/reset/applied SQL edit, paid resource, production/staging action, push or deployment. The local checkout flag remains unactivated until all batch checks actually pass. Earlier approvals are not requested again.

**Rollback:** Review/revert these exact copy-test/diagnostic changes together with any corresponding approved footer rollback; preserve every test and all records/artifacts. No destructive command.

**Why this gate:** AGENTS.md §1.4 requires a concrete amendment and APPROVED before using extra source files. Codex omitted the legacy scaffold test from Amendment 3's inventory; neither new file has been changed. §1.7 is not interpreted as permission to weaken a test: the sole changed expectation remains the exact approved unavailable message, with every behavioral/security assertion retained.

**Handoff:** Feature checkpoint committed 5ed5636; disabled-route correction is verified and will be saved separately. New commerce 24/24 plus extended customer checkout 6/6; unit 224/20, integration 104/17, components 12/12 (27.5s), contrast 37/37 each preset, build/types/lint/format and configured-secret scan pass at recorded points. Original baseline remains failing as described, so no activation, final acceptance or deployment claim. Development preview stopped; isolated PG retained. Restore owner next-env development imports after framework commands and never stage them. Finish the batch under its existing single final acceptance gate after approval and resolved regressions.

- [x] APPROVED — Amendment 4
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED


## Plan Amendment 5 - prevent category counts from starving shopping transactions

**Date:** 2026-12-07 (Asia/Dhaka)
**Milestone/branch:** Existing commerce-core final verification, feat/commerce-core
**Status:** APPROVED by the owner on 2026-12-07. All original approvals and Amendments 1-4 remain valid. Implement only this bounded correction.

### 1. Goal and evidence

Keep the exact category-directory counts while replacing its unbounded queue of one count query per category with one grouped published-data read, so ordinary browsing does not prevent shopping transactions from starting.

Amendment 4 scaffold verification passes 24/24 (39.6s), all six projects; current build/lint/types/source formatting and 224 units pass. Focused original CMS/publishing/layout: 2 passed / 4 failed (2.4m), both CMS cases pass, four shopping GET 503s have P2028. A further case reproduces the error. Safe internal message classification subsequently confirms before-start. An independent read-only browser probe reproduces the 503 while opening /category. No raw error/SQL/input/session value is logged.

The exact current category-directory query pattern launches 1,445 product counts concurrently against five connections. It takes 2,847 ms and an independent concurrent SELECT-1 transaction fails P2028 before-start. The corresponding collections probe (136 counts, 47 ms) succeeds, as does the homepage-only 81-job probe (334 ms). A read-only grouped category-count query matches all 1,445 current results with zero mismatches; grouped query plus concurrent transaction succeeds in 56 ms. These are separate evidence-based probes, not an unchanged browser retry until green. No row/history/image was removed or altered by these probes. Earlier CMS readback/media failures remain independently unproven; retain diagnostics and original checks.

### 2. Scope

**In scope:** Add a typed server-only grouped category-count service and use it in the existing /category directory. Read current product published-snapshot membership and snapshot product type, published status/time/schema, and existence of an active variant, matching getPublishedProductCount. Aggregate once by category membership and snapshot type, using DISTINCT product IDs so duplicated memberships or multiple active variants never inflate counts. Preserve zero counts, book/stationery/untyped category behavior, all links, markup, tokens and layout. Do not read draft/historical membership as current publication. Validate returned fixed result shape/counts on the server.

Use one static, tagged parameterized Prisma $queryRaw SELECT through the existing runtime client (no concatenated SQL, raw-unsafe calls, direct browser DB access or data writes). PostgreSQL expands the current snapshot categoryIds array with a guarded JSON-array expression, joins the product's current publication pointer and groups membership/type. Count published products once regardless of variant count. Missing/non-array membership contributes no category count. No new pricing/stock calculation is introduced. Build the in-memory lookup once; do not rescan all grouped rows separately for every category. Empty category directories retain their existing empty state.

**Out of scope:** Home/collection redesign, pagination/features, caching/invalidation policy, pool sizes, transaction options/timeouts/retries, rate limits, auth/roles/security, merchant data, schema/index/migration changes, fixture cleanup/reset/archival, dependency changes, external services, deployment/push. Do not alter any original browser test/assertion, zero-error check, timeout, project or retry setting. CMS readback diagnostic is not permission for a speculative functional CMS change.

### 3. Exact files

After approval add only these three files to section 3's bounded implementation inventory:

- src/server/catalog/public.ts - add the typed grouped category-count read; retain existing individual product-count/listing/detail services and their behavior.
- src/app/category/page.tsx - replace only the per-category Promise.all count fan-out with the new grouped service/lookup; preserve all presentation and navigation.
- tests/integration/catalog-publication.test.ts - add regression coverage; retain every existing test and assertion.

Update only already-listed plan/PROGRESS/DECISIONS/report and architecture documentation as needed to record this read behavior and actual results. Existing approved diagnostic service/wrapper paths may receive routine safe refinements within their existing boundaries. No other application/test/config file is authorized by this amendment. No deletion.

### 4-8. Database, dependencies, commands, private configuration and services

Database changes: none; single read-only query with existing runtime privileges/RLS. Test additions create only isolated technical fixtures under the existing exact local test database guard and existing guarded publication helpers. No development merchant fixture, staging/production operation or history change.

Dependencies: none (no install, upgrade, removal or download).

Commands after approval: explicit-file Prettier; npm run lint; npm run typecheck; npm run build (existing approved Google font hosts only); focused catalog-publication integration spec, then npm run test:unit and npm run test:integration; the original affected browser workflows, complete npm run test:e2e (180 original cases, workers 2, six projects, retries 0), npm run test:commerce, npm run test:components and npm run check:contrast, sequential browser/DB fixture writers with separate retained result directories. Repeat read-only category count equivalence/concurrent transaction probes, current approved private artifact scan and diff/checksum checks. Stop on unexplained failures, diagnose rather than rerun blindly. Commit working steps on feat/commerce-core. Only after actual successful final-batch exits perform the already-approved local activation/preview/report steps; no new intermediate acceptance gate.

Environment/secrets: no new variables/values. Existing approved narrow private configuration/test-artifact handling remains; do not print native errors, SQL inputs, connection URLs, credentials, cookies or identity values. Preserve owner next-env development imports and never stage them.

External services: none new. Reuse the owned isolated local PostgreSQL and loopback preview. Existing documented font downloads for build remain authorized. No live provider/messages, paid resource, deployment or push.

### 9. Risks

Count semantics could accidentally include drafts, future/archived publications, stale category relations, inactive products, duplicate memberships or duplicate variants. Compare against the existing individual service, use current publication pointers and snapshot type, and cover the negative/boundary cases in integration tests. Keep the SQL static and ORM-tagged. Return bounded aggregate rows instead of all product documents, and build the lookup once. Do not use query duration thresholds as flaky CI assertions or hide exceptions/503s. A concurrent transaction must succeed with the retained directory data after implementation, without larger pool/timeouts or fixture deletion. Earlier CMS/media issues must still pass their unchanged original workflows before claiming completion.

### 10. Test plan

- Unit: existing full suite, no new pure helper test that only mirrors implementation.
- Integration: grouped-versus-existing count equivalence for book/stationery/untyped and empty categories; published snapshot membership versus edited draft/historical relation; draft/archive/future products, absent current publication, no active variant, multiple active variants and repeated category membership. Use exact guarded isolated DB and preserve every existing assertion/history.
- Load diagnosis: repeat the owned read-only retained-directory grouped query plus concurrent transaction probe and verify zero count differences. Verify constant grouped query use in the directory; no per-category count calls. Record actual results without a hard-coded timing pass threshold.
- End-to-end: unchanged affected publishing/CMS/layout workflows, all 180 original cases and all new commerce cases across six projects, original zero-console/page-error/CSP/ownership/security checks and timeouts/retries intact. Components, both theme contrasts and private-value scan remain required.
- Manual: /category on the actual loopback preview at 360px and desktop, category counts/links/keyboard, cart state without 503; preserve empty/unavailable development states when no real owner content exists.

### 11. Acceptance criteria

- [x] One grouped category count query replaces the unbounded per-category fan-out.
- [x] Counts match the existing published-data contract, including the tested negative cases.
- [x] Concurrent shopping transaction starts successfully with retained directory data; no timeout/pool/security/test weakening or cleanup.
- [x] Required full suites/build/lint/types/format/scans pass and original CMS/media failures are independently verified.
- [x] Existing checkout activation/manual preview/report steps complete only after those successful exits.
- [x] Final combined batch owner ACCEPTED on 2026-12-07.

### 12-13. Rollback, questions and assumptions

Review/revert only the grouped helper and directory call if unsuitable, retaining all regression tests/evidence and all rows/history. No down migration, deletion/reset/force operation, vendor patch or production action. The owned retained fixture data demonstrates a real unbounded query problem; preserving it is useful regression coverage. No owner business amount/input or other new requirement is assumed. No open owner question beyond approval of these exact extra-file changes. Earlier acceptance and scoped approvals remain intact.

### 14. Owner decision and approval reason

AGENTS.md section 1.4: "If you must deviate, stop, write a short Plan Amendment in the plan file, summarize it in chat, and wait for APPROVED again." These three existing paths are outside the approved commerce inventory. This is a precise required-file gate, not a request to repeat any prior approval. No sensitive action newly requiring a separate section 1.7 permission is proposed.

- [x] APPROVED - Amendment 5
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

### 15. Admin-first content and visual impact

Read-only category-directory calculation; no admin creation/draft/preview/publication/revalidation workflow changes. Existing exact administrator permissions, 2FA/audit and draft/media privacy remain covered and untouched. No media storage operation, design token/font/layout/motion change. Real category/product data continues to be entered and published exclusively through guarded admin forms; no SQL/CSV/content workaround is required from the owner.

### Final verification note, 2026-12-07

All scoped acceptance evidence is in the commerce report/PROGRESS: 180 original cases (11.9m), 24 commerce (2.1m), 12 components (28.3s), 224 units, 107 DB cases, build/lint/types/format/contrast/privacy and actual desktop/360px HTTPS walkthrough pass. Activation initially stopped on a missing stored auth origin (the wrapper supplies it) and on counting Prisma history as an app table. The already-listed helper now uses the same exact app-table exclusion as the reviewed migration audits; read-only verification confirms history is inaccessible, all 49 app tables retain RLS, and all guards remain. Passing the exact actual wrapper origin ephemerally lets activation write only CHECKOUT_ENABLED=true. Actual readiness remains false until the owner publishes real policy/legal/COD areas. No source/test/security change between the retained loaded 176/4 and successful controlled 180/180 runs; owner paused heavy apps. Owner ACCEPTED remains unchecked. No later milestone/deployment is authorized.

**Owner acceptance, 2026-12-07:** The owner replied accepted to the final scoped commerce report. All five checkpoints and scoped acceptance criteria are complete. This closes only this local COD batch; excluded original milestone requirements remain, and a confirmed next task is required before further work.
