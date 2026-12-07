# Plan: M9 offers - campaigns, promo codes and free gifts

**Date:** 2026-12-07 (Asia/Dhaka)
**Milestone:** Remaining M9 promotions, its mandatory admin publishing forms and integration into the accepted local COD flow. This does not complete all of M17.
**Branch:** feat/offers-promotions, created after approval from accepted commerce handoff b863441.
**Status:** Plan and all four separate section 1.7 scoped actions APPROVED by the owner on 2026-12-07. Implementation in progress on feat/offers-promotions.

## 1. Goal

Let the owner create, save, preview, publish and archive sale campaigns, promo codes and one-gift offers in guarded admin forms. Apply authoritative prices and eligibility consistently in browsing, cart, final review and immutable COD orders, with atomic stock and coupon accounting.

The local commerce batch is ACCEPTED. Preserve its ownership, 2FA, money, stock ledger, review, replay, cancellation and cash guarantees. M9 is next because it completes pricing before online gateways or live messaging; those external accounts do not block these features.

## 2. Scope

### Owner-confirmed planning choices, 2026-12-07

1. Each eligible item gets whichever single discount is better; campaign and promo code do not combine on that line.
2. Codes with per-customer limits require current verified sign-in. Unrestricted codes can work for guests.
3. Cancellation before shipping returns coupon usage once, retaining redemption/release history.

These answers confirm policy choices, not implementation approval or a waiver of AGENTS section 1.7. The additional mechanics below are explicit proposals for approval.

### In scope

- /admin/marketing: separate campaign, code and gift lists/editors. Save incomplete drafts, privately preview saved records, validate and deliberately publish complete revisions, archive without deletion. Show publication/schedule and aggregate usage; optimistic versions and named audit actors on every write.
- Campaigns: actual name/copy, percentage, explicit enabled flag, start/end entered/displayed in Bangladesh time and stored UTC, explicit all-products/product/category coverage and display order. Current published category membership governs eligibility. Overlapping campaigns never combine; choose the lowest single campaign price, with deterministic revision-ID ties.
- Coupons: case-insensitive normalized code, explicit enabled flag, percentage/fixed Tk value, minimum items subtotal, dates, total/customer limits and optional categories. Apply/remove in cart and checkout; selection belongs to the current versioned cart. Validate in the documented order. No actual code/value/date/limit is seeded.
- Gifts: owner explicitly chooses enabled state, every qualifying order or a minimum-net-items threshold, one real published in-stock variant, dates and copy. One zero-price gift unit per qualifying order. Published gift windows cannot overlap; no invented priority among simultaneous gifts.
- Sale presentation/countdown and computed badges; shared gift strip/message on Home/Product, cart and checkout, driven by the same offer record. No copied sample numbers or static free-bookmark claim. Retain charcoal, exact Paper & Pine alternate, fonts and tokens.
- Campaign prices across Home, listings/search/categories/collections, Product, favorites/sharing and cart. Correct effective-price filters, sorting, Sale membership, counts and pagination before selecting a page.
- Extend the sole src/server/pricing entry for catalog/cart/checkout offers, integer-poisha/BigInt line rounding, code allocation, discount breakdown and VAT on net amounts. No browser money calculation or SQL discount formula.
- Signed reviews bind cart/code, current product/offer revisions, gift eligibility and relevant date boundaries. Placement recalculates using current trusted time inside its transaction; expiry/stock/limits changing requires another review.
- Coupon counters/redemptions, paid/gift physical stock, order snapshots, receipt/event/outbox and own-cart clearing commit together. Cover last-copy/use races, retries and cancellation. Outbox remains unsent.
- Confirmation/account/admin display actual saved discounts and gift lines. Preserve old order numbers/amounts/facts, receipt replay and protected access. Cancellation restores quantities and coupon allowance once; cash recording uses the saved payable total.
- Full original/commerce suites plus a separate promotions suite, both themes, 360px/desktop, keyboard/reduced motion, publication, privacy and migration audits. One M9 report/ACCEPTED gate; working commits are not a new combined-milestone exception.

### Additional proposed mechanics

- Percentage precision: integer basis points, 0.01-100 percent. Parse fixed Tk amounts with the existing strict decimal-text money parser. No float money.
- Percentage discounts round half up once per complete paid line. Unit display is the one-unit result; cart/order show base amount, actual line saving and net amount so multi-unit rounding is clear.
- Fixed coupon: cap at eligible normal-price items subtotal, allocate proportionally to eligible base lines using integer largest remainder and stable variant-ID ties, then compare the campaign/code saving on each line. A losing code allocation is not stacked or reassigned. The actual benefit can be below face value when campaign prices win; show the exact result before placement. This is a proposal, not an existing owner fact.
- Coupon minimum spend uses available-items subtotal after campaigns, before the code/VAT/delivery. Restrictions apply to paid lines; codes do not independently discount delivery or VAT. Existing published tax policy applies to discounted amounts.
- Valid code with no additional saving: explain it, consume no use. Apply/quote never reserves allowance; only successful placement with a positive actual code saving records a use. Revision changes never reset counters; archived code identities cannot be reused.
- Gift minimum uses paid net items subtotal after discounts, before VAT/delivery; gifts cannot qualify themselves. Paid quantity cap remains ten per variant subject to stock; one gift is a marked extra line. Shared paid/gift SKU reserves/reverses combined physical quantity once. Losing the last gift invalidates the old review; the buyer reviews again without it, rather than silently losing an acknowledged gift.
- Public eligibility requires published state, the enabled value in the selected revision, the date window and current valid published coverage/stock. Date windows are [start, end), evaluated on the server. No cron is needed for price correctness. Gift window conflict checks are serialized and permit adjacent nonoverlapping schedules.
- Merge preserves an existing customer-selected code; otherwise copies the guest selection and revalidates for current verified ownership. Invalid selections stay visible/removable and block final placement until resolved. Purchase clears only its own selection/items; sharing never exposes code/usage/identity.
- One public-offer refresh source checks known date boundaries, navigation/focus and at most every 30 seconds while visible/online for availability changes. Deduplicate requests and refresh only on meaningful public signature changes. Timer never decides prices. Gift copy disappears on fresh server eligibility; cart reserves nothing. Preserve safe navigation/read lifecycle and zero-error checks.

### Out of scope

Online gateways/refunds, real email/SMS/OTP/social/courier, phone-only coupon identity, loyalty/tiers/BOGO/bundles, shipping discounts, marketing mail, reviews/Q&A, bestseller/reporting jobs, returns, production SEO/caching/deployment, paid resources and agent entry of merchant content. No theme/font/token/package change, public admin signup, weakening a check, record/file/branch deletion or applied migration edit. Admin offer forms support M9; full M17 remains incomplete.

## 3. Files

During planning change only this plan, PROGRESS, DECISIONS and factual owner policy notes in business rules/OWNER_INPUTS. These are bounded implementation paths after approval; extra paths need an amendment. Existing tests may gain coverage/additive wire-field assertions while retaining original facts/checks/timeouts/browsers. Existing storefront specs outside this list remain unchanged.

**Create:**

- docs/plans/2026-12-07-offers-promotions.md
- docs/reports/2026-12-07-offers-promotions.md
- prisma/migrations/20261207000000_promotions/migration.sql
- src/lib/datetime.ts
- src/server/promotions/schemas.ts
- src/server/promotions/policy.ts
- src/server/promotions/admin.ts
- src/server/promotions/publication.ts
- src/server/promotions/public.ts
- src/server/promotions/catalog.ts
- src/server/promotions/context.ts
- src/server/promotions/coupons.ts
- src/server/promotions/redemptions.ts
- src/server/promotions/gifts.ts
- src/server/promotions/client.ts
- src/server/shopping/promotions.ts
- src/app/admin/marketing/page.tsx
- src/app/admin/marketing/actions.ts
- src/app/admin/marketing/loading.tsx
- src/app/admin/marketing/error.tsx
- src/app/admin/marketing/preview/[kind]/[id]/page.tsx
- src/app/api/promotions/public/route.ts
- src/components/admin/promotion-list.tsx
- src/components/admin/campaign-editor.tsx
- src/components/admin/coupon-editor.tsx
- src/components/admin/gift-promotion-editor.tsx
- src/components/admin/promotion-preview.tsx
- src/components/shop/offers-provider.tsx
- src/components/shop/promotion-banner.tsx
- src/components/shop/sale-campaign-banner.tsx
- src/components/shop/promotion-countdown.tsx
- src/components/shop/promo-code-form.tsx
- src/components/shop/gift-offer.tsx
- scripts/migrate-promotions.ts
- scripts/setup-promotions.ts
- playwright.promotions.config.ts
- tests/helpers/promotions.ts
- tests/unit/promotion-price.test.ts
- tests/unit/promotion-validation.test.ts
- tests/unit/promotion-dates.test.ts
- tests/integration/promotions.test.ts
- tests/integration/promotion-pricing.test.ts
- tests/integration/promo-redemptions.test.ts
- tests/integration/gift-stock.test.ts
- tests/integration/promotion-security.test.ts
- tests/promotions-e2e/admin-offers.spec.ts
- tests/promotions-e2e/promotion-shopping.spec.ts
- tests/promotions-e2e/promotion-orders.spec.ts

**Change:**

- prisma/schema.prisma
- src/server/pricing/index.ts
- src/server/catalog/public.ts
- src/server/shopping/cart.ts
- src/server/shopping/schemas.ts
- src/server/shopping/service.ts
- src/server/shopping/merge.ts
- src/server/shopping/owner.ts
- src/server/checkout/service.ts
- src/server/checkout/client.ts
- src/server/orders/create.ts
- src/server/orders/transition.ts
- src/server/orders/read.ts
- src/server/orders/schemas.ts
- src/server/inventory/transactions.ts
- src/server/media/service.ts
- src/server/auth/permissions.ts
- src/server/config/env-schema.ts
- src/server/config/env.ts
- src/server/publishing/revalidate.ts
- src/components/admin/admin-shell.tsx
- src/components/admin/order-editor.tsx
- src/components/admin/order-list.tsx
- src/components/shop/cart-view.tsx
- src/components/shop/cart-drawer.tsx
- src/components/shop/shopping-provider.tsx
- src/components/shop/shopping-controls.tsx
- src/components/shop/shopping-utilities.tsx
- src/components/shop/checkout-form.tsx
- src/components/shop/checkout-summary.tsx
- src/components/shop/order-confirmation.tsx
- src/components/shop/price.tsx
- src/components/shop/product-card.tsx
- src/components/shop/variant-selector.tsx
- src/components/shop/favorites-view.tsx
- src/components/shop/shared-favorites-view.tsx
- src/components/customer/order-detail.tsx
- src/components/customer/orders-list.tsx
- src/components/customer/account-overview.tsx
- src/app/layout.tsx
- src/app/page.tsx
- src/app/sale/page.tsx
- src/app/product/[slug]/page.tsx
- src/app/shop/page.tsx
- src/app/search/page.tsx
- src/app/category/page.tsx
- src/app/category/[slug]/page.tsx
- src/app/collections/[slug]/page.tsx
- src/styles/components.css
- scripts/check-db.ts
- scripts/migrate-commerce.ts
- scripts/setup-commerce.ts
- scripts/serve-preview.ts
- package.json
- .github/workflows/ci.yml
- playwright.config.ts
- playwright.commerce.config.ts
- tests/helpers/commerce.ts
- tests/helpers/shopping.ts
- tests/unit/catalog-price.test.ts
- tests/unit/cart-price.test.ts
- tests/unit/checkout-price.test.ts
- tests/unit/commerce-validation.test.ts
- tests/unit/env-schema.test.ts
- tests/unit/permissions.test.ts
- tests/integration/audit.test.ts
- tests/integration/catalog-publication.test.ts
- tests/integration/shopping.test.ts
- tests/integration/shopping-security.test.ts
- tests/integration/checkout.test.ts
- tests/integration/orders.test.ts
- tests/integration/order-security.test.ts
- tests/integration/cod.test.ts
- tests/integration/inventory.test.ts
- tests/integration/commerce-settings.test.ts
- tests/commerce-e2e/checkout.spec.ts
- tests/commerce-e2e/commerce-admin.spec.ts
- tests/commerce-e2e/orders.spec.ts
- README.md
- START-HERE.md
- docs/02-business-rules.md
- docs/03-architecture.md
- docs/04-data-model.md
- docs/06-pages-spec.md
- docs/07-integrations.md
- docs/08-security-testing-launch.md
- docs/09-roadmap.md
- docs/11-admin-cms-and-media.md
- docs/13-admin-operating-guide.md
- docs/OWNER_INPUTS.md
- docs/PROGRESS.md
- docs/DECISIONS.md
- docs/storefront-feature-map.md
- .env.example

**Delete:** none. Forward migration replaces only the obsolete paid-only order-line uniqueness/check predicates with paid/gift-aware guards, under the separate explicit constraint-replacement approval below. No table/row/snapshot/file/branch deletion. Purchase still removes only purchased rows from its own cart.

**Limits:** Catalog changes only for authoritative offers/filter/sort/page/clock context; no unrelated redesign. Existing order/cart/ledger/auth/config changes only for selected offers, exact permissions, DTOs, snapshots and atomic use/gift lifecycle. Migration auditors gain exact current-schema awareness, preserving all old checks; never use a permissive greater-than table check. Preserve/restore owner next-env.d.ts development imports and never stage it. Generated Prisma output and private diagnostics remain ignored. Package JSON may add test:promotions; pins/overrides/lockfile stay unchanged.

## 4. Database changes

One reviewed Prisma forward migration, proposed 20261207000000_promotions, after six existing migrations. Generate from the saved schema using installed Prisma tooling; review SQL before first use. Test on the exact owned local database, then apply identical checksummed SQL only to the verified Singapore development project. Project/Prisma history rules override generic Supabase direct-DDL/CLI iteration guidance. No db push/reset, shadow reset, staging/production mutation or applied SQL/EOL/checksum edit.

**Nine new private application tables: 49 -> 58 RLS-protected tables.** Prisma history remains separate/inaccessible.

| Table | Purpose and guards |
|---|---|
| sale_campaigns | Stable lifecycle/actors/version and selected draft/published pointers |
| sale_campaign_revisions | Append-only coverage/date/percentage/copy revisions; correct source/pointer |
| promo_codes | Unique normalized stable code, lifecycle/pointers and nonnegative active-use counter |
| promo_code_revisions | Append-only percentage/fixed/category/minimum/date/limit policy |
| promo_code_customer_usage | Unique code/verified user pair and nonnegative active-use count |
| promo_code_redemptions | Immutable one redemption/order, stable code/revision/owner and positive actual saving |
| promo_code_releases | Immutable one release/redemption, linked to authorized pre-shipping cancellation |
| gift_promotions | Stable lifecycle/actors/pointers; serialized published-window conflict checks |
| gift_promotion_revisions | Append-only gift-variant FK, qualification/date/copy; one gift unit |

- Cart gains nullable selected code FK. Selection/mutation/merge/placement use its version/current owner; viewing/applying does not redeem.
- Order gains pricing version, immutable nullable offer/code references/snapshot, zero-default discount and nullable legacy-compatible net subtotal. OrderItem gains immutable is_gift default false, discount/net and selected revision facts. Legacy null net resolves to old subtotal on the server; no historical amount rewrite or repricing.
- New pricing-version rows require base minus discount equals net, valid bounds, VAT/total consistency and actual order sums. Version-one orders retain old invariants. Normal unit price times paid quantity is base subtotal; discount/net/tax express charged result. Gift rows are quantity one, zero charge/tax and explicitly marked.
- Replace order/variant uniqueness with order/variant/is_gift plus at most one gift/order and paid/gift shape checks. Keep items append-only. Existing unique order/variant/movement-reason remains: aggregate physical paid+gift quantity for one movement/SKU and one reversal.
- Preserve checkout request-body shape and input-digest serialization: code is selected on the versioned cart, not submitted as a new untrusted Place field. Existing receipt replay still returns the original order after edits/expiry/cancel, without reusing allowance. Expand signed review facts; old uncommitted reviews can require re-review.
- Add positive bounded counters, FK/source/ownership/uniqueness/append-only/date guards and useful lifecycle/date/user/code/variant indexes. Exact least-privilege runtime grants; no new extension, browser/service-role exposure, deletion grants or security-definer bypass.
- Preserve old 49 record counts, order amounts/IDs/receipt hashes, stock/movement fingerprints and sequence state before/after migration. No identity bootstrap or development seed. Audits verify exact 58/58 and all old subset grants plus inaccessible history.

**Targets:** test = owner-marked G:/GoodyVerse/.local/test-postgres, 127.0.0.1:55432/goody_verse_test, restricted runtime/dedicated setup identity. Development = nsbxedrbzdqikjowbusp, Singapore, approved session-pooler/5432, strict CA/hostname validation/restricted application role. Verify private configuration only when separately authorized; no different target, new project/bucket or paid resource.

## 5. Dependencies and technical choices

| Choice | Why | New dependencies / license / size |
|---|---|---|
| Installed Next/React/strict TS | Extend actual forms and buyer flow | None; existing approved licenses; 0 added bytes |
| Pinned Prisma 7.10.1 + pg/Postgres | Reviewed typed transactions/migrations; installed API signatures | None; no CLI/client upgrade |
| Existing Zod, money parser, BigInt | Strict input, exact allocation/line tax | None |
| Existing guards/audit/stock routine | Current ownership/admin 2FA and atomic ledger | None; fifteen exact offer action permissions |
| Immutable revisions + redemption/release | Old orders stay fixed; restore allowance without erasing evidence | Nine tables above; no external system |
| Batched thin reads + one pricing function | Correct price-dependent results without SQL discount arithmetic | No search/cache provider/price job |
| Intl/Date with explicit Bangladesh conversion | UTC storage, timezone labels, round-trip date validation | No date/timezone package |

**Catalog design:** Keep native SQL fast paths when campaign prices cannot affect membership/order, including no-active-campaign and nonprice-only cases. Otherwise select minimal published candidates/active-variant price/target facts in bounded batches within one repeatable read, bulk-load campaigns, evaluate candidates through the sole function, filter/sort/count and choose page IDs, then load full card snapshots. Apply nonprice predicates/explicit IDs first; selected CMS/favorite reads do not scan unrelated products. Use bounded processing/top-page summaries rather than all image/body documents; no silent catalog cap or dropped results. Pass frozen trusted time and caller transaction/context through helpers; never open an independent nested pricing transaction inside placement. No query/category/variant and no second SQL money formula. Benchmark retained-data queries; scale issues require diagnosis, not a timeout/pool increase or arbitrary cap.

**Concurrency:** Preserve bounded serializable retry only for proven rolled-back conflicts. Owner/phone checks precede consistent coupon/code-user counter locks, cart/version and sorted variants. Cancellation claims the owned order, returns allowance before stock restoration in a compatible order and appends one release. All usage/stock/order/receipt/event/outbox/own-cart effects commit or roll back together. Admin saves cannot overwrite counters. Claiming an old guest order does not invent retroactive verified-user code usage.

**Clock/UI:** Quote issuance and current eligibility are separate; old client issuance time cannot revive an expired offer. Current server time decides eligibility; review validity ends at the earliest five-minute bound or offer boundary. Browser receives server price/badge/time facts. Refresh only public metadata, never coupon lists/usage/identities, on meaningful signatures. Countdown uses text, no animation/assertive live announcements, and a static end-time/reduced-motion fallback.

**Official references reviewed 2026-12-07:**

- [Prisma transactions](https://www.prisma.io/docs/orm/fundamentals/transactions): writes in a transaction commit/roll back together. Current docs show a newer API; retain locally verified Prisma 7 transaction signatures, not incompatible examples/upgrades.
- [Supabase RLS/grants](https://supabase.com/docs/guides/database/postgres/row-level-security), also consulted through connected docs search: grants and row policies are distinct; preserve private server access.
- [Supabase changelog](https://supabase.com/changelog.md): relevant breaking entries scanned; no adoption of new SDK/Auth/Data API/CLI/branch/storage features. Keep current server Postgres/storage path.

## 6. Commands that will be run

Planning: read-only source/docs/status and documented official-host research; write this plan/memory/confirmed policy notes. No environment-file read, app code, install, DB call or migration during planning.

After plan and separate scoped approvals:

- Review status; create feat/offers-promotions from accepted commerce handoff, retain owner edits and ignored private pre-change schema/audit evidence.
- Installed Prisma migrate diff from saved schema produces only new SQL; npm run db:validate and db:generate. Discover exact installed flags with --help. No reset/db push/shadow recreation/history edit.
- Run scripts/migrate-promotions.ts --target test via installed tsx; exact checksum/inventory/grant/ledger/history/legacy-order audits. Then same helper --target development --confirm-project nsbxedrbzdqikjowbusp under its separate scope. Stop only owned preview for schema/runtime switch; preserve other apps/data.
- npm run lint, typecheck, format:check, check:contrast, test:unit, test:integration, build; git diff --check; explicit-file formatting. Existing browser/font hosts only; no package/browser install/upgrade.
- Full original npm run test:e2e, existing test:commerce, new test:promotions and test:components, sequentially with distinct retained artifacts/no fixture-writer overlap. Keep original six projects, two baseline workers, zero retries and every original timeout/assertion.
- Baseline/commerce exercise enabled promotions with no active global technical offers so accepted flows pass in actual enabled mode; separate tests prove disabled legacy behavior. Archive only owned technical offer fixtures through guarded publisher, retaining IDs/revisions/redemptions/audits. Focused runs aid diagnosis, not replace complete suites.
- Prepare CI wiring/current migration checks without push/remote run. Any obsolete-stage invocation is replaced only by a current superset retaining historical security checks, never skipped.
- After actual successful exits, run scripts/setup-promotions.ts --enable-local using installed node/tsx/react-server conditions and exact actual HTTPS origin supplied ephemerally if needed. Verify 58/58, history isolation/runtime identity; normal enable writes only PROMOTIONS_ENABLED=true.
- Owned npm run dev:https; actual desktop/360px walkthrough, safe screenshots, configured-secret public/build/development/source/server-trace scans including retained test keys; restore owner generated imports. Small Conventional Commits and final report; no push/merge/tag/deploy.

No unchanged retry until green: retain failures and diagnose fixed categories/timelines. Record environment changes and a controlled diagnostic run where relevant; do not alter deadlines or close unrelated apps.

## 7. Environment variables and secrets

**New:** PROMOTIONS_ENABLED, default false/local-only; component workshop disables public offer fetching. No provider credential or business value belongs in environment variables.

**Existing names only:** APP_ENV, NODE_ENV, APP_BUILD_TARGET, BETTER_AUTH_URL, NEXT_PUBLIC_BASE_URL, SHOPPING_ENABLED, CHECKOUT_ENABLED, DATABASE_URL, DIRECT_URL, TEST_DATABASE_URL, TEST_DIRECT_URL, RATE_LIMIT_PEPPER and existing admin/customer/preview keys; owned TLS/test markers. Values stay private. Normal setup preserves everything except the new flag. Explicit rollback authorization may stop new checkout before disabling offers; existing order reads/cancel/claim/cash remain. No other environment files, credential/PII/proof/capability printing or admin seed.

## 8. External services

Planning: documented official Prisma/Supabase docs only. Implementation: existing owned local test PostgreSQL, exact zero-cost Singapore development PostgreSQL with verified TLS and owned loopback previews. Existing font hosts remain needed and covered by the new task scope where applicable. No new host/account/project/bucket/extension/paid resource/live provider or production/staging deployment. No storage write: reuse guarded published media. No Supabase Auth/Data API/provider migration.

## 9. Risks and handling

- Money/unit-versus-line rounding: one engine supplies base/discount/net/VAT; show exact line savings. Test quantities, ties, zero and maximum amounts; no float/duplicate formula.
- Filtering after slicing: thin canonical evaluation precedes price-dependent results; native fast paths remain where valid. Measure queries/timing, not hide limits or grow pools/timeouts.
- Shared gift SKU: explicit paid/gift guards and aggregated movement/reversal, not two conflicting movements.
- Last code use/cancel/replay: locked conditional counters, immutable once-per-order redemption/release and current verified identity. Viewing/quoting/zero-benefit never consumes.
- Expiry after review: current trusted clock/revisions/boundary validity; no use of issuance time as eligibility clock. Invalid retained code stays removable; acknowledged gift cannot silently disappear.
- History: forward/default-null fields preserve amounts/IDs and receipt serialization; test legacy reads/replays/cancel. Historical release/reversal works with disabled/archived offers.
- Publication/privacy: current exact admin action/2FA/audit/private previews. No private code/usage/future/draft data in public metadata; gift images must be published/ready, old image snapshots remain owner-readable.
- Interrupted technical fixtures: exact test DB/marker plus task-owned creator/name identity before guarded archival. Assert all history retained; stop on foreign/real offers. Never change development merchant data.
- Schema: exact 58-table inventory plus old checks/grants/history, no public/delete grants or security-definer shortcut.
- UI/polling: one bounded visible-page source, no per-card polling/input reset/perpetual motion. Preserve focus/stale-view/CSP/zero-error tests. Extra source paths need amendment.
- Scope: M9 only; not newsletter/reviews/reporting/full M17. Missing real offer values are admin inputs, not a reason to demand unrelated gateway credentials.

## 10. Test plan

**Unit:** full existing suite plus boundaries/overlap, BPS/percent line rounding, fixed largest remainder/caps/minimum/categories, per-line better-discount ties/no-benefit code, VAT on net, overflow/zero payable, one gift/shared SKU, strict date/code and DTO validation. Preserve old amounts and assert additive zero/null metadata. No trivial implementation-mirroring tests.

**Integration:** actual owned DB/guarded publication: draft privacy, publish/version/archive, future/start/end instant, published membership versus drafts, gift availability/inactive variants, correct discounted min/max/sort/count/page. Code validation order, verified/guest, counters across revisions, no apply/quote consumption, last global/user use race, replay, double cancel and archived-code release. Last gift/paid stock races/shared SKU grouping/rollback, revoked owner/current exact admin 2FA/CSRF. Legacy orders/receipts remain correct; COD follows saved net. Assert exact 58 protected tables and no browser/delete/history access, preserving previous assertions.

**End-to-end:** full original and commerce suites plus enabled promotions suite across six projects. Author real technical offers via admin forms, privately preview/publish, observe consistent Sale/Product/Home/cart/checkout without redeploy. Expiry/out-of-stock removes messages and changed review requires acknowledgement. Limited sign-in/unrestricted guest code, apply/remove/retained error, cancellation/reuse and buying the gift SKU are real isolated workflows. No fixture-only public controls. New sensitive order specs use approved trace-off/blank-on-failure discipline, preserving assertions; original trace/security settings unchanged. No skipped case, raised timeout or retry.

**Visual/performance/privacy:** reference 04/08/01 charcoal alignment, exact alternate/fonts, 360/768/1280, keyboard/focus/loading/empty/error, static/reduced-motion countdown and no overflow. Preserve nine-result pagination/known screenshot fixes. Retained thin-read query counts/timings plus large pure-pricing input benchmark; no arbitrary catalog cap or mandatory bulk merchant seed. Full contrast, built/development/source private-value scans, server trace/credential inventory and migration byte checks. Retain synthetic test-image packaging limitation for later deployment.

**Owner walkthrough:** https://127.0.0.1:3000/sign-in/admin and private authenticator, then /admin/marketing. Actual choices -> Save draft -> Preview -> Publish. Separate profile: /sale/product -> cart/code -> /checkout -> protected confirmation; same saved facts in /account/orders and /admin/orders. Eligible cancellation returns stock/allowance once. Agent writes technical fixtures only in owned test DB; owner chooses real development entry. No provider call.

## 11. Acceptance criteria

- [ ] Plan and applicable separate scopes approved before implementation.
- [ ] Guarded admin offer draft/preview/publish/archive works without SQL/CSV.
- [ ] All visible prices/badges and price-dependent results use one engine/current publications.
- [ ] Confirmed policies and other mechanics approved with this plan implemented and tested.
- [ ] Usage/gift stock/cancel/replay/rollback atomic and idempotent; old orders correct.
- [ ] Shared eligibility drives dates/stock/copy; no fake claim/draft leak/stale review accepted.
- [ ] Exact guards/audits/migration/58 RLS/grants/history and all original/new suites/mobile/contrast/performance/privacy/preview pass with output.
- [ ] Local flag enabled after success; merchant offer values remain owner-entered; no live/production work.
- [ ] Docs/memory/report/working commits complete; owner ACCEPTED for M9 scope.

## 12. Rollback

Stop new checkout before disabling offers if prices are affected; preserve authorized old-order read/cancel/claim/fulfilment/cash and historical code release/stock reversal. Archive problematic offer through audited UI when appropriate. Reviewed revert commits only; no reset/force/delete/applied migration rewrite. Retain nine tables/history/carts/orders/ledger/private configuration. Schema repairs require reviewed forward migration. No data-deleting/down or production action. Flag change alone never rewrites an order or marks payment paid.

## 13. Questions and assumptions

Three owner choices are confirmed above. All other listed mechanics are explicit recommendations to approve/change before implementation. Actual discounts/codes/dates/gift SKU/threshold/copy are required admin inputs, not invented facts. No new provider account is requested. Stack/theme/target are existing choices. Extra path/object/package/rule/host needs a concrete amendment. No whole original milestone or production acceptance inferred.

## 14. Owner decision and separate scopes

- [x] APPROVED - owner replied approved on 2026-12-07
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

The plan and all four scopes below are APPROVED: owner replied APPROVED for all four scoped actions on 2026-12-07. Prior commerce permissions are not being used as blanket authorization.

1. Exact offer/money/usage/gift rules, discount snapshots and fifteen admin permissions: read/write/preview/publish/archive for campaigns, codes and gifts. Current session/2FA and verified-customer restriction remain. No broader login/role/branding change.
2. Privately handle only .env.example/.env.local and owned ignored TLS/setup/test-auth/trace artifacts; never print values. Normal enable changes only PROMOTIONS_ENABLED; explicit emergency rollback can stop checkout before disabling offers. Other values preserved.
3. Review/apply only the described forward migration on exact owned test and Singapore development, including replacing reviewed paid-only uniqueness/check constraints and exact 58-table/grant/history audits. No row/table/file/branch removal, reset, staging/production, new project/paid resource/browser grant.
4. Own-cart code selection/removal/merge/clearing, redemption/release and paid/gift stock/cancel through guards; archive only task-owned isolated offer fixtures through publisher, preserving all rows/history. Existing font hosts/native browser runtime for checks; no new package/host/live provider/message/push/deploy.

Gate source is [AGENTS.md](../../AGENTS.md) sections 1.3/1.4/1.7, not an inferred skill requirement. Do not ask again once a scope is granted unless its boundary changes. No intermediate milestone sign-offs; final M9 report/ACCEPTED before another task.

## 15. Admin-first and visual impact

/admin/marketing creation/draft/private preview/publish/archive connects to Sale/Product/Home/cart/checkout and saved orders. Exact per-kind/action permission, current 2FA, version and audit mandatory. Test guest/customer/staff/password-only/revoked direct-action denial; no staff publishing.

No new storage/provider: select existing real published product/media references and validate gift stock. Protect draft previews and old order snapshots. No theme/font/token change; use shared token classes/reference composition, accessible contrast, alternate and reduced motion. Owner enters every real value/copy through admin without seed editing, SQL, CSV or redeploy.
