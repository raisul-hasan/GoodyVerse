# Plan: M10 cart and favorites

**Date:** 2026-12-05 (Asia/Dhaka)
**Milestone:** M10, with the current-price quote foundation it needs; original M9 promotions/delivery remain incomplete
**Branch:** feat/cart-favorites, to be created from accepted customer handoff 799b96b after approval
**Status:** Original plan, all four scoped actions and Amendments 1, 2 and 3 APPROVED. Implementation and focused regression fixes saved; fresh full regression in progress. Local enablement/report/owner acceptance remain pending.

## 1. Goal

Let guests and verified customers save real published products, maintain a persistent cart, share a read-only favorites list, and bring their guest items into their customer account. Match references 07/08 using the accepted theme, with correct server-calculated prices, quantities and counts, while keeping checkout and unimplemented promotions clearly unavailable.

The owner confirmed this next task after accepting the local customer account delivery. That confirmation authorizes this plan, not implementation, database changes or secret handling.

## 2. Scope

**In scope:**

- **Recommended delivery boundary, awaiting the owner's choice:** use actual selected published variant prices and live stock. Implement an items-only cart quote through the single pricing entry. No invented delivery charge, coupon, campaign, gift, VAT treatment or final payable total. This is the M10 dependency foundation, not acceptance of full M9. If the owner selects M9 first, revise the task before implementation.
- Guest and customer carts/favorites in the existing private PostgreSQL schema. No browser-authoritative localStorage list or prices. Use a random 256-bit, host-only, Secure/httpOnly/SameSite=Lax guest cookie; store only its SHA-256 digest. Issue it on an explicit first write, not a list GET. One cookie owns the anonymous cart/favorites pair. Proposed lifetime: 30 days, checked on the server; retained expired rows confer no access and are not cleaned up.
- Resolve account ownership from the current active, verified customer session on every request. Never accept owner/user IDs from the browser. Administrator/staff cookies do not grant a customer account list. Preserve simultaneous independent admin/customer sessions. An invalid customer cookie cannot silently authorize an account operation as a guest; require reauthentication or an explicit customer sign-out/new anonymous context.
- Add/update/remove specific cart variants, explicit Update cart, current unit prices/line totals, count of units, saved server-observed price comparison, unavailable/changed-price warnings, and an honest empty state. A cart reserves no stock and creates no order. Keep the exact existing product message that online ordering is unavailable while adding working shopping controls.
- **Quantity proposal, awaiting confirmation:** an ordinary add/update accepts integers from 1 through the lower of current stock and 10 for a published active `in_stock` variant. Zero means explicit removal only through the remove action; reject fractions, negatives, overflow and forged price/stock fields. Proposed pre-order policy: favorite allowed, cart additions blocked until purchasing rules are approved. Do not silently adopt an unconfirmed business limit.
- Technical abuse bounds proposed for approval: 100 distinct cart variants and 200 distinct favorite products per owner. Bound every request and query. Use strict schemas, the existing signed client-address/origin protections and DB limiter. Proposed normal mutation limits: 120/IP/15 minutes and 60/owner/15 minutes; bulk-add/share creation 10/owner/15 minutes; state reads 240/IP/minute; shared reads 60/IP/minute. No test-only rate-limit bypass.
- A single exported pricing function in `src/server/pricing`, with typed catalog and cart input cases. Move the three existing caller/test imports to it while retaining every catalog price/badge assertion. Prices originate only in validated current publication snapshots. Calculate quantity multiplication, line totals and subtotal with integer/BigInt intermediates inside that function; fail closed above the existing supported `MAX_POISHA` bound. The browser only formats returned amounts. Delivery/discount/gift/checkout inputs are not accepted in this task.
- Fresh list reads never silently alter a saved quantity or acknowledge a new price. A stale line becomes unavailable/invalid until explicitly repaired or removed. Exclude unavailable/invalid lines from an explicitly labeled **Available items subtotal**, explain exclusions and retain their saved intent without exposing unpublished metadata. Header/page/drawer use the same sum of saved cart units and call it **items in cart**, not items ready to check out.
- Favorites are unique by product, with an optional preferred published variant. Saving again is idempotent and may deliberately update the preference. Product detail saves the selected option; a listing card can save the product without one. A multi-option product requires an explicit option before cart insertion; never select an arbitrary edition/color. One-variant products can be added directly.
- **Add all to cart:** read the owner's saved list on the server, add one unit per eligible resolved variant, respect existing cart stock/caps, and report added/skipped/needs-option results. Skip sold-out, pre-order, unavailable and ambiguous products honestly. Do not remove favorites. An operation receipt prevents a retry or double click from adding the same batch twice.
- Transactional guest-to-customer merge after successful customer sign-in, plus an explicit retry when necessary. Union favorites and combine duplicate cart quantities, enforcing confirmed limits and reporting adjustments. When stock permits, cap combined quantities to stock/the line limit with visible feedback. Preserve already-saved unavailable intent as blocked, metadata-free lines rather than creating purchasable unpublished items. If distinct-list capacity would lose entries, leave both lists unconsumed and show a retry/review message instead of dropping entries. No last-writer-wins quantity loss.
- Claim merge only once using the source guest cart/version/consumption marker; bind it to the current customer session inside the transaction. Keep consumed guest rows as inaccessible history. A copied old guest cookie must never read or mutate the destination account. Rotate/clear anonymous ownership on successful merge and customer sign-out; subsequent anonymous shopping starts a fresh list. Never merge into administrator/staff identities or clear their cookie/factor/session.
- Ordinary merge conflicts/capacity problems must not turn correct credentials into a failed sign-in or silently discard guest items. Keep a pending-merge indication visible in shopping UI and allow a bounded retry. Recheck current customer authority after the merge step before handing back sign-in cookies; revoked/changed sessions still fail closed. Do not alter the existing auth factory, password policy, 2FA or public signup boundaries.
- Share favorites only on an explicit owner action. Proposed link lifetime: seven days, also bounded by a guest owner's expiry. Generate an independent random 256-bit capability, store only its hash/expiry, and provide the raw link only to its owner for copying. A replacement explicitly revokes the previous link; **Stop sharing** revokes it. After a refresh the raw token cannot be recovered: offer an explicitly labeled replacement, not a fake Copy action.
- Use `/favorites/shared#<opaque-token>` so the capability does not enter URL paths/query logs/referrers. The page captures it in volatile component state, clears browser history, then posts to a read-only shared-read action; no localStorage/sessionStorage, cookies for that capability, analytics or prefetch. Replay of the read is safe; expired/revoked/invalid links show one generic unavailable state. Shared output includes only current published products/options/media and their visible count, never owner name/email/IDs or private/unpublished-item existence. Recipient cart additions affect only the recipient's own cart, not the shared list.
- Build `/cart`, `/favorites`, `/favorites/shared`, the cart drawer, real favorite/cart controls and accurate header badges. Favorites show saved cards, removal, Add all and sharing controls. Cart follows the reference's item rows and right summary on desktop and stacks at 360px. Use existing dialog/drawer, focus restoration, live text feedback and motion tokens. No new palette/font/dimension-token change.
- Keep header usable at 360px: a compact icon Menu trigger retains the accessible name **Menu**, with cart access and search fitting alongside the wordmark; move other utilities into the mobile menu as needed. Desktop retains working customer Account. Cart opens a fresh drawer quote, with a normal `/cart` link as its full-page destination.
- Client state is a view of the server: refresh after writes, drawer open, navigation/auth transitions, focus/pageshow and a token-free cross-tab invalidation signal. Cancel/discard outdated requests and clear the previous viewer's state during sign-in/out so one account's list cannot flash in another context. Do not publicly cache lists, counts or capabilities. Hide shopping controls in private admin previews; preview remains read-only.
- Add the new application roots to routing and reserve `favorites` in CMS slug validation. `/cart` is already reserved. Before enabling the route, check existing CMS slug collisions without changing records; stop for an owner-approved resolution if `favorites` is in use. Preserve all other actual HTTP 404, CSP, nonce and administrator redirects.
- Extend DB/security/workflow tests, owner walkthrough, feature map and memory. Test normal and reduced motion at 360/768/1280px and both current presets. Commit verified working steps on the task branch; one final scoped report and acceptance gate.

**Out of scope (will NOT be done):**

- Full M9 campaigns, coupons, gifts, delivery zones/fees, VAT/final order totals; M11 checkout, order snapshots, stock reservation, account claiming or cancellations; payments/couriers; M15 addresses/order/profile dashboard; real messages or external sharing services.
- Pre-order purchasing unless the owner supplies rules and approves a revised plan. No invented fulfillment promise or stock reservation countdown.
- Supabase Auth/Data API/public grants, new projects/buckets/paid resources, production/staging changes, deployment, package/browser downloads, push/merge/tag/release, admin role assignment or auth/2FA changes outside the limited customer shopping hooks.
- Merchant seeds, direct DB editing of business content, automatic catalog cleanup, deletion of carts/accounts/history/media, retention jobs or expired-list cleanup. Only separately approved removal of the acting owner's list-item rows and capability/cookie revocation is included.

## 3. Files

Create only this plan during planning. Everything else waits for plan and scoped approvals.

**Create:**

- `docs/plans/2026-12-05-cart-favorites.md`
- `docs/reports/2026-12-05-cart-favorites.md`
- `src/server/shopping/policy.ts`
- `src/server/shopping/schemas.ts`
- `src/server/shopping/cookies.ts`
- `src/server/shopping/owner.ts`
- `src/server/shopping/cart.ts`
- `src/server/shopping/favorites.ts`
- `src/server/shopping/merge.ts`
- `src/server/shopping/sharing.ts`
- `src/server/shopping/service.ts`
- `src/server/shopping/client.ts`
- `src/app/api/shopping/[action]/route.ts`
- `src/app/cart/page.tsx`, `src/app/cart/loading.tsx`, `src/app/cart/error.tsx`
- `src/app/favorites/page.tsx`, `src/app/favorites/loading.tsx`, `src/app/favorites/error.tsx`
- `src/app/favorites/shared/page.tsx`
- `src/components/shop/shopping-provider.tsx`
- `src/components/shop/shopping-controls.tsx`
- `src/components/shop/shopping-utilities.tsx`
- `src/components/shop/cart-drawer.tsx`
- `src/components/shop/cart-view.tsx`
- `src/components/shop/favorites-view.tsx`
- `src/components/shop/shared-favorites-view.tsx`
- `scripts/setup-shopping.ts`
- `scripts/migrate-shopping.ts`
- `prisma/migrations/20261205000000_shopping_lists/migration.sql` — one new forward migration; never edit the three applied migrations
- `tests/unit/shopping.test.ts`
- `tests/unit/cart-price.test.ts`
- `tests/integration/shopping.test.ts`
- `tests/integration/shopping-security.test.ts`
- `tests/e2e/shopping.spec.ts`
- `tests/e2e/shopping-sharing.spec.ts`
- `tests/helpers/shopping.ts`

**Change:**

- `prisma/schema.prisma` — five new models, relations and the variant composite key described below. The ignored `src/generated/prisma/**` output is regenerated using the existing installed generator, not edited by hand or staged.
- `src/server/pricing/index.ts`, `src/server/catalog/public.ts`, `src/app/admin/products/[id]/preview/page.tsx`, `tests/unit/catalog-price.test.ts` — one canonical typed pricing entry, unchanged existing catalog results and a bounded published-products-by-ID reader for lists.
- `src/server/config/env-schema.ts`, `src/server/config/env.ts`, `tests/unit/env-schema.test.ts` — the default-off local shopping flag/configuration.
- `src/server/customer-auth/service.ts`, `tests/integration/customer-auth.test.ts` — limited post-login merge/current-authority recheck and customer-logout cookie detachment; preserve every existing denial and independent admin behavior.
- `src/components/customer/auth-form.tsx`, `src/components/customer/sign-out-button.tsx` — clear/refresh the shopping view across existing auth transitions; keep current sign-in destinations and safe response contract.
- `src/app/layout.tsx`, `src/components/shop/header.tsx`, `src/components/shop/mobile-menu.tsx`, `src/components/shop/product-card.tsx`, `src/components/shop/variant-selector.tsx`, `src/app/product/[slug]/page.tsx`, `src/styles/components.css` — provider, actual controls, selected option, responsive layouts and existing tokens only. Keep previews read-only.
- `src/proxy.ts`, `src/server/cms/schemas.ts`, `tests/unit/content-validation.test.ts` — new route reservation/private headers and collision safeguards; retain unknown-page 404 tests.
- `scripts/serve-preview.ts` — enable shopping in the verified isolated test runtime only; preserve its TLS/ownership/secret behavior.
- `tests/e2e/scaffold.spec.ts`, `tests/e2e/customer-auth.spec.ts` — add deliberate route/auth-transition assertions as needed; no skipped/removed assertions or new browser waivers. Existing admin publishing/media/CMS specs remain unchanged.
- `README.md`, `START-HERE.md`, `docs/02-business-rules.md`, `docs/03-architecture.md`, `docs/04-data-model.md`, `docs/06-pages-spec.md`, `docs/07-integrations.md`, `docs/08-security-testing-launch.md`, `docs/09-roadmap.md`, `docs/13-admin-operating-guide.md`, `docs/OWNER_INPUTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/storefront-feature-map.md` — confirmed policy, real scope, schema/operations guidance and results.
- `.env.example`, ignored `.env.local` — only after separate approval; add `SHOPPING_ENABLED` while preserving all existing values. Read existing TLS/test artifacts only within the scoped gate. An ignored pre-change Prisma schema copy and diagnostic/test results may be retained in `.local/`; no cleanup.

**Delete:** No files/branches, catalog/media/accounts, parent list rows, operation receipts or audit history. The separate scoped approval must cover only owner-authorized cart/favorite item removals, consumed guest markers, and expired/revoked shopping cookie/share authority. No general DELETE privilege beyond the two new item tables.

`next-env.d.ts` has an owner-supplied dev-import diff: preserve/restore it after framework generation and never stage it. Package files/lockfile, palette/font/token files, existing admin auth/2FA/permission modules, inventory/pricing business content and applied migration files remain unchanged. Any additional source/schema/dependency/security-check requirement is an amendment gate.

## 4. Database changes

One additive, transactional Prisma-managed migration in private schema `goody_verse`; 31 existing tables become 36. First verify/apply to the owned isolated local test database, run real permission/constraint/behavior tests, then apply the identical reviewed checksum to **development project nsbxedrbzdqikjowbusp only**, after its identity/TLS/environment preflight. No staging/production or shadow reset. No historical migration rewrite or unrecorded live DDL iteration.

| New table | Principal fields and invariants |
|---|---|
| `carts` | UUID, timestamps, unique nullable `user_id`, unique nullable `guest_token_hash`, nullable guest expiry, monotonic version, nullable consumed timestamp/destination cart. Exactly one owner type; guest expiry required; account ownership never supplied by a request; consumed guest access denied |
| `cart_items` | UUID, cart/variant FKs, integer quantity, nullable server-observed unit price in `_poisha`; unique `(cart_id, variant_id)`; quantity 1 through the confirmed limit; nonnegative bounded observed price; no client-price authority |
| `wishlists` | UUID, timestamps, unique nullable user/guest owner digest, guest expiry, version, merge-consumption/destination marker, unique nullable share hash and expiry; owner/hash/expiry pairing checks |
| `wishlist_items` | UUID, wishlist FK, product FK, optional preferred variant; unique `(wishlist_id, product_id)`; preferred variant must belong to that product |
| `cart_operations` | Append-only receipt: UUID, cart FK, unique `(cart_id, request_id)`, validated action/request digest and bounded structural outcome, timestamp. No raw cookie/share token, credential, customer contact, mutable product copy or price authority |

Add `variants(id, product_id)` composite uniqueness solely for the preferred-variant/product FK; retain existing SKU and stock rules. Use `RESTRICT` references instead of cascaded historical deletion. Index every owner/token lookup, expiry, parent/foreign-key lookup and consumed destination. Keep ownership/version checks in server transactions; standard SQL checks/unique/FKs also reject malformed rows directly.

Enable RLS on all five tables and grant only the existing restricted `goody_verse_runtime` role the exact needed operations: parent SELECT/INSERT/UPDATE; item SELECT/INSERT/UPDATE/DELETE; receipt SELECT/INSERT only. Keep PUBLIC/anon/authenticated unable to access the private schema, tables, sequences or helper functions. Use the existing server-runtime policy model; do not pretend `auth.uid()` identifies these Better Auth users. Do not create privileged/security-definer helpers or widen existing table grants. Application actor checks enforce list ownership and are tested independently of RLS.

Use ordered version claims/transactions for concurrency: validate current customer/session authority, acquire target list claims in a consistent order, then write items/receipt/consumption/audit. A stale version is a conflict with a fresh view; no blind overwrite. Same request ID and digest replay is a no-op with fresh current data; a changed payload with that ID is rejected. Merge source claims prevent replay after a retry/sign-in race. Do not lock or update stock or catalog rows for shopping operations.

Migration generation compares a retained copy of the pre-change Prisma model to the new model, outputs only the new forward SQL, then adds the reviewed checks/RLS/least-privilege statements before first application. Existing database history/ownership/drift are preflight checks, never an invitation to reset. The migration runner accepts only explicit `test` or verified `development`, checks exact database/role/project and sanitized status output, and never puts a connection string/password in process arguments or logs. Use the project's approved Prisma workflow rather than introducing a separate Supabase CLI migration history.

All automated fixtures/mutations stay in isolated test PostgreSQL with fake media. No merchant/customer sample data is inserted into development; manual owner shopping uses real admin-published records. Development migration creates empty structures only.

## 5. Dependencies

| Package | Why | License | Size |
|---|---|---|---|
| None added/upgraded/removed | Installed Next/React, Prisma/pg, Zod, Better Auth, Node crypto, existing dialogs and test tools suffice | No new license | 0 new package bytes |

Keep exact versions and lockfile. No state-management library, Redis, payment SDK, social-share script, animation package or external service is needed.

## 6. Commands that will be run

During planning: read-only `rg`, file/image inspection, `git status/diff/log`, installed-source review and official documentation reads at already documented hosts. No tests/framework/database command that loads private configuration was run during planning.

After the plan and applicable separate gates:

- `git switch -c feat/cart-favorites 799b96b`, preserving the owner generated-file diff; reviewed-path `git add` and Conventional Commits for verified DB/services/UI steps and final documentation. No push/merge/tag.
- Read-only installed CLI `--help` checks; `npm run db:check:test`; the non-resetting `npm run db:setup:test` only if the owned helper is stopped. Privately verify development identity/TLS and CMS slug collision before its affected step.
- Retain the public pre-change schema at ignored `.local/shopping-schema-before.prisma`; `npx --no-install prisma migrate diff --from-schema .local/shopping-schema-before.prisma --to-schema prisma/schema.prisma --script --output prisma/migrations/20261205000000_shopping_lists/migration.sql --config prisma7.config.ts`. Inspect/add the specified checks and grants before applying anything. No `db push`, `migrate reset`, automatic shadow recreation or piping a diff directly into a database.
- `npm run db:validate`, `npm run db:generate`; `node --import tsx scripts/migrate-shopping.ts --target test`; tests/security metadata checks; then the same runner `--target development --confirm-project nsbxedrbzdqikjowbusp` only after the scoped development gate and successful preflight/test evidence. Failures are generic; keep private artifacts for review.
- `node --import tsx scripts/setup-shopping.ts` to enable only the verified local flag privately, after the migration succeeds. It preserves existing identities/keys/URLs and validates the fixed HTTPS wrapper contract. No account/bootstrap operation.
- `npx --no-install prettier --write <listed source/test paths>`, `npm run format:check`, `git diff --check`, `npm run lint`, `npm run typecheck`, `npm run check:contrast`, `npm run test:unit`, `npm run test:integration`, `npm run build`.
- Focused installed Playwright shopping/auth checks followed by `npm run test:e2e`; `npm run test:components -- --output=.local/<unique-run>`. Use unique ignored run directories to retain earlier evidence. Coordinate test database writers; do not run integration and browser mutations together. Existing security assertions/timeouts/waivers remain unchanged.
- `npm run preview:https -- --port 3000` or `npm run dev:https`; existing isolated preview/workshop ports 3100/3200. Controlled restarts of task-owned servers only, no data/file reset.
- Small local Node/Playwright diagnostics, public-bundle/file-trace/secret-pattern scans and screenshots of nonsensitive populated/empty states. The two new shopping specs exclude bearer-token traces only after the explicit gate; all assertions remain. Never capture private share capabilities, proof links, credentials, cookies, owner inbox/QR/recovery content into logs/report screenshots.

No package/browser download, external CI run, source/file deletion, live service call, deployment or general cleanup command.

## 7. Environment variables and secrets needed

**Names only; no environment/secret file was read during planning.**

- New `SHOPPING_ENABLED`: default false; true only for the approved local development/test delivery. Nonlocal environments remain unavailable under existing app/database guards.
- Existing `APP_ENV`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BASE_URL`, `RATE_LIMIT_PEPPER`, current customer auth configuration, `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, `TEST_DIRECT_URL`, and existing ignored TLS/ownership/test artifacts, handled privately only after the scoped gate.
- No new provider secret or signing key. Guest/share capabilities are independent Node-generated random values; only SHA-256 digests are persisted. Existing rate-limit pepper hashes limiter identifiers, never becomes a public token. Raw capabilities exist only in their secure cookie or an explicit private share response/volatile client state.

Do not read other `.env*` files, print values, overwrite current customer/admin keys, rotate owner credentials, bootstrap another administrator or package ignored private files. Generated client output and diagnostics remain ignored.

## 8. External services touched

- Planning: official Supabase/Prisma documentation at documented hosts; no project/database or account mutation.
- Implementation: existing owned local test PostgreSQL and the verified Singapore **development** PostgreSQL project over current verified TLS, solely for the reviewed forward migration and normal app operations. No new project, paid resource, Auth/Data API/RLS change outside the five new tables, or bucket/media change.
- Existing font build cache/approved font sources only if the installed build requires them; same Fraunces/DM Sans. No new package/engine/browser downloads authorized; stop if an unexpectedly missing binary requires one.
- Shared links use the app's own origin/clipboard only. No WhatsApp, Facebook, email, SMS, courier, payment or third-party messaging/tracking call. Local links demonstrate behavior in separate local browser contexts, not a deployed public service.

## 9. Risks and how they are handled

- **Unfinished M9/unknown policy:** owner chooses the items-only boundary and confirms quantity/pre-order proposals. No final charge, delivery fee, coupon result, free gift or ordering promise is fabricated. Preserve original incomplete milestone coverage.
- **Guest/account IDOR or session crossover:** random hashed capabilities, server-resolved current customer identity, strict no-owner-ID bodies, authenticated writes bound inside transactions, old-source consumption, logout rotation and client-view clearing. Test distinct guests/customers and simultaneous admin/customer sessions, changed/expired/blocked/deleted identities and pending merge.
- **Duplicate additions/lost updates:** operation ID/digest receipts, unique item keys, optimistic versions and consistent claim ordering; rollback on partial failure. Concurrent merge/add/update/remove and duplicate bulk retries have real DB tests, including the same guest trying two accounts.
- **Stale/unpublished catalog:** bounded batch reads select immutable live publication pointers plus live stock, not editable drafts. Retained unavailable private list rows render only generic repair states; shared views omit them. Publishing/archiving/repricing updates current quotes without redeploy. Cart state never grants access to draft media or reserves inventory.
- **Money tampering/overflow:** routes accept IDs/quantities/versions only; one canonical pricing function receives server-owned current inputs, uses exact integer intermediates and explicit supported bounds. Preserve all existing price/badge cases; no totals/discount computations in UI or alternate pricing helper.
- **Capability disclosure:** fragment share URL, cleared history, no-referrer/no-store, explicit opt-in/replace/revoke and bounded expiry, hashed storage, no private capabilities in traces, bundles, SSR HTML or logs. Read-only shared capability cannot edit its list or bypass another cart owner. Clipboard failure has a private manual-copy fallback.
- **Database security/drift:** additive recorded migration, test first, exact target preflight, restricted runtime/new-table RLS/public denial, append-only receipts and unchanged old histories. Existing custom constraints remain intact. Any drift, reset prompt, extra schema/security-definer need or project mismatch stops for an amendment; no silent privilege escalation.
- **Routing collision:** `favorites` was not reserved in the old CMS. Check actual saved/published collisions after the secret/read gate and before enabling the route; never silently shadow or rename owner content.
- **Small-screen/header/focus regression:** compare references 07/08 at matching widths, adapt the table and compact tools at 360px using existing tokens, and preserve keyboard focus/drawer restoration and reduced motion. Private previews have no shopping controls or writes.

## 10. Test plan

- **Unit:** strict action/request/response schemas, token hashing/format/expiry and owner-cookie parsing, quantity/body/item caps, preferred option rules and rate policy; canonical catalog/cart prices, integer rounding/zero/overflow/bounds/line eligibility; operation digest/replay handling; CMS reserved slug and safe default flag. Retain every catalog price and security assertion.
- **Integration:** actual new-table/check/FK/unique/RLS/grant tests as setup/runtime/untrusted DB roles; no raw capability stored; guest/account ownership matrix and no user-ID/mass-assignment bypass; active verified session requirements; stale version/no lost update; concurrent idempotent add/update/remove/bulk and merge claims; rollback, capacity/no-data-loss handling, expired/consumed guest denial and cross-account merge attempts. Check no inventory movement/stock/order changes and untouched admin credentials/factors/sessions. Verify share read/expiry/rotation/revocation and preference/product mismatch constraints; unavailable metadata cannot leak. Real limiter thresholds, origin/address spoofing and bounded-body denial are mandatory.
- **Publication/pricing integration:** admin saves a private price/media/option edit: existing cart/favorites still read the published record. Publish the edit: new quotes and stale-price notices update. Archive/inactivate/sell out: line becomes unavailable or requires quantity correction; no draft title/price/media in shared output. All amount math runs through the sole entry.
- **End-to-end:** published book and stationery options -> selected add -> drawer -> `/cart` updates/removes -> same server unit count in header/page/drawer; favorites add/remove/persist/reload/bulk/option selection; distinct browser guests cannot share private authority; sign in merges once, logout separates subsequent anonymous lists; correct auth still works when merge needs review. Two local contexts exercise shared URL read/recipient add, no mutation by share token, expiry/revoke/replacement, cleared fragment and no identity leakage. Exercise forged price/owner fields, CSRF, invalid customer status, private cache headers, slow/failing requests and keyboard controls. Both presets at 360/768/1280px; reduced and normal motion. Screenshots contain only isolated public fixture content, never capabilities or identity secrets.
- **Regression:** complete existing 168 unit / 67 integration / 150 browser / 12 workshop baseline plus new tests; exact resulting counts recorded after execution, never assumed. Keep existing admin publishing/media/auth suites and their console checks unchanged. Retain only the already approved Windows WebKit native SameSite inspection limitation, with real wire and origin assertions; no new skips/timeouts/security waiver. Separately check development Strict Mode fragment handling.
- **Manual owner checks:** after implementation, open `https://127.0.0.1:3000/shop`; use an actual admin-published item. Select its edition/color at `/product/<published-slug>` and add to cart/favorites. Open `/cart`, edit quantities and compare its unit count to the header/drawer; open `/favorites`, remove/add all and create a share link. Open that private copied link in a separate browser, verify no owner identity/editor controls and add to the recipient cart. Sign in as a separate customer to merge guest lists; sign out and check the prior account is not visible anonymously. As current-2FA admin, save a private price change, confirm it stays private, then publish and confirm the cart refreshes/warns without deployment. No SQL/CSV/sample production content required. Checkout remains unavailable.

## 11. Acceptance criteria

- [ ] Owner confirmed the scoped M10/M9 boundary and quantity/pre-order choices; plan and all applicable separate gates approved before affected work.
- [ ] Actual published products/options can be added/updated/removed/saved by the acting guest or customer, persist through reload, and show correct authoritative counts/prices and explicit unavailable/stale states.
- [ ] Guest merge is atomic, owner-bound, retry-safe and visible; consumed tokens/logout cannot expose a customer list or grant admin/staff authority. No source entries are silently lost on capacity failure.
- [ ] Shared favorites is explicitly opt-in, read-only, identity-free, published-only and expiring/revocable; a recipient can add only to their own cart. Raw capabilities do not enter logs, stored records, traces or public HTML/bundles.
- [ ] One canonical pricing entry handles unchanged catalog pricing and exact bounded cart quote math; forged amounts/owners/stock/quantities are rejected. Cart does not reserve stock or fabricate checkout totals/promotions.
- [ ] Additive migration and exact new-table runtime/RLS permissions verified in isolated tests and verified development only; existing data/history/grants remain intact.
- [ ] Reference-based cart/favorites/header/drawer work at 360/768/1280px in both themes, with keyboard/loading/empty/error/normal/reduced-motion states and admin previews still read-only.
- [ ] Build, lint, strict types, format, contrast, all unit/integration/browser/component checks and private-artifact scans pass; report contains actual summaries and manual URLs/clicks.
- [ ] Docs/memory accurately record scoped M10 delivery and incomplete M9/M11/M13/M15 dependencies; owner says ACCEPTED. No next task, production change, push or deployment is implied.

## 12. Rollback

Disable only `SHOPPING_ENABLED` through the approved private local setup mechanism; keep catalog/admin/customer access and all rows/history intact. Hiding shopping never changes stock/prices or revives consumed authority. Propose targeted code revert commits on the feature branch if needed; no resets, forced push, schema/table/data/file deletion or historical migration edits. Additive tables may remain unused. If an applied migration needs repair, stop and propose a new forward amendment, not a destructive down migration. Let capabilities expire or explicitly revoke only the acting owner's link/cookie through approved operations.

## 13. Open questions and assumptions

- Three questions were sent during planning: confirm the proposed **10-unit variant cap**; choose **items-only M10 now versus finishing full M9 first**; and confirm **pre-orders may be favorited but not added to cart yet**. No unanswered/preselected response is recorded as a fact. The draft uses the recommended choices for review only; conflicting answers require updating it before implementation. Explicit plan approval adopts these stated proposals, followed by the separate business/auth gate.
- Proposed technical defaults for review: 30-day guest capability, seven-day share link, 100 cart variants, 200 favorite products, explicit share replacement/revoke, operation receipts and the stated request limits. Record them only after approval; no unrelated delivery/VAT/COD facts are invented or demanded for this item-subtotal scope.
- Existing local customer authentication is accepted, but real delivery and guest-order claims remain later work. Shopping is development-only and cannot turn those partial milestones into accepted production features.
- Current accepted base is `799b96b`; the only pre-existing worktree change is the owner's `next-env.d.ts` development imports. This draft is the sole new planning file; no task branch/database/service/configuration was created or changed during planning.
- Empty real merchant catalog is a valid state. Owner enters actual products/prices/photos through guarded admin, never an automatic development seed. All browser/integration fake data stays in the owned isolated test target.
- A need for additional files/models, a new key/download/dependency/host, altered admin semantics, disabled checks, extra migration target or live service requires a precise amendment and approval.

The owner's explicit plan approval adopts the recommendations stated in the draft and chat: maximum 10 units per variant subject to stock; items-only M10 now; pre-orders may be favorited but cannot be added to cart. It also adopts the stated proposed technical defaults. This records plan approval, not a submitted answer to the earlier async questions. Implementation of the policy/auth/security/setup actions still waits for the separate scoped gate below.

## 14. Owner decision

- [x] APPROVED - owner replied `approved` on 2026-12-05.
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

**Separate AGENTS section 1.7 gates, to request only after plan approval:**

- [x] Adopt the confirmed shopping quantity/pre-order/lifetime/cap/sharing policies and implement only the specified customer merge/logout/view-isolation hooks; preserve administrator auth/2FA and catalog permissions.
- [x] Privately read/update only `.env.example`/`.env.local` and the ignored local TLS/test/setup/shopping artifacts needed for checks, preserving all existing values; exclude bearer-token diagnostic traces only from the two new shopping specs, retaining every assertion and existing security test/trace.
- [x] Generate/apply only the reviewed additive five-table migration, constraints/indexes and exact new-table RLS/runtime privileges to the owned local test database and verified development project nsbxedrbzdqikjowbusp. No staging/production, old history rewrite, new public grants or reset.
- [x] Permit routine removal of the acting owner's cart/favorite **item rows**, source guest consumption markers and relevant cookie/share rotation/revocation required by these flows/tests. No parent/account/admin/catalog/media/history cleanup or destructive shell/Git operation.

Approval of earlier tasks is not reused for these actions. No package/download, paid resource, external message, push/merge/tag or deployment approval is requested or implied here.

## 15. Admin-first content and visual impact

- No new merchant editor or publication model. Existing admin saves drafts/previews/publishes products, variants/prices, images and stock; shopping reads that exact selected publication plus live stock. Private draft metadata/media never appears through a list, preview-derived cart write or share capability. Saving a draft alone does not change shopping quotes.
- Existing exact admin action/2FA/audit negatives run again for guest/customer/staff, including direct mutation attempts. New shopping authority is list ownership, never catalog/media/CMS write permission. Structural merge/share/operation history omits credentials/capabilities/contact content and uses authoritative actors; preserve the admin-only audit helper unchanged.
- Images remain existing published object-storage references through the guarded media path. No upload/bucket policy/write/cleanup change, no data URIs or hard-coded merchant photos. Retain all original media/revision/history records.
- Use the screenshot charcoal default and Paper & Pine alternate, Fraunces/DM Sans and current centralized tokens. No new color/font/spacing token is proposed. Purposeful addition/favorite feedback, drawer focus/entrance and live announcements have reduced-motion support; never delay an interaction for decoration.
- Owner can manage merchant products through admin and exercise customer shopping with normal pages, without SQL, CSV or redeployment. Real empty/unavailable states replace screenshot samples and unimplemented checkout/coupon/gift promises. The final report must distinguish a working cart from an order/payment system.

## Planning evidence and technical choices

- Inspected current source: no cart/wishlist models exist; the current canonical function prices catalog variants only. `getPublishedProductBySlug` selects the published revision and overlays live variant stock. Public card/detail, customer session gateway, private DB/runtime/migration wrappers and isolated test harness already provide the appropriate foundations. References 07/08 were viewed directly; known count, placeholder and gift inconsistencies are explicitly excluded.
- Keep the installed Prisma workflow and generate an inspectable forward diff rather than iterating unrecorded SQL on development. Prisma v7 documents schema comparison/output options and warns that create-only development migrations can still prompt for a reset on drift; this plan avoids that path. [Prisma CLI reference](https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference).
- Private new-table RLS and least-privilege grants complement server ownership checks; no browser Supabase identity is introduced. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security). [Changelog](https://supabase.com/changelog.md) reviewed 2026-12-05; current changes do not require changing this project's database client/Auth/Storage configuration. No Supabase project API was called during planning.
- No implementation checks were run or claimed. The accepted baseline remains 168 unit, 67 integration, 150 browser and 12 component tests, with 37 contrast pairs per preset. That baseline is not evidence that the proposed shopping feature already works.

All four scoped actions explicitly approved by the owner on 2026-12-05. No broader action is authorized.

## Plan Amendment 1 - complete owner checks and database audit inventory

**Status:** APPROVED - owner replied `approved` on 2026-12-05. Original four scoped approvals remain valid; resume implementation within this amendment.

**Evidence:** The first migration was applied only to the owned local test database. Its guest-token regular-expression branch can yield SQL NULL for an account row with inappropriate guest-expiry metadata; PostgreSQL CHECK accepts UNKNOWN as well as TRUE. A read-only expression confirmed this. The application never supplies that invalid combination, but the database invariant must reject it independently. Separately, the full integration suite now reports 76 passes and one expected inventory assertion failure: the existing audit test still expects 31 private/RLS-protected tables, while there are now 36. The 175 unit tests, lint, strict types and formatting pass. Development remains unmigrated; no shopping flag, real content or credentials have been changed.

**Exact scope addition:**

- Create `prisma/migrations/20261205000001_shopping_owner_guards/migration.sql`, a second forward migration adding two strict owner-shape checks to `carts` and `wishlists`. Do not edit/reapply the already applied SQL or its checksum. Do not DROP a constraint/table, delete a row or reset a database.
- Change the already listed `scripts/migrate-shopping.ts` to recognize five migration directories, verify the original active checksums plus both new forward migrations, and apply/verify the added guard constraints in the same approved test-then-development sequence.
- Change the additional file `tests/integration/audit.test.ts`: update its exact application-table/RLS inventory assertion and title from 31 to 36. Keep every table protected and every other audit assertion. This is the planned table-count increase, not a disabled/weaker check.
- Extend the already listed `tests/integration/shopping-security.test.ts` to reject account/guest metadata mismatches directly, verify both guard constraints and retain the ownership/role/permission matrix. No new package, secret, host, role, public permission or business policy.

**Reviewable repair SQL** (the second table uses the identical predicate with its own constraint name):

```sql
BEGIN;
SET search_path = goody_verse, pg_catalog;
ALTER TABLE carts ADD CONSTRAINT cart_owner_complete CHECK (
  (user_id IS NOT NULL AND guest_token_hash IS NULL
   AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL)
  OR
  (user_id IS NULL AND guest_token_hash IS NOT NULL
   AND guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL)
);
ALTER TABLE wishlists ADD CONSTRAINT wishlist_owner_complete CHECK (
  (user_id IS NOT NULL AND guest_token_hash IS NULL
   AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL)
  OR
  (user_id IS NULL AND guest_token_hash IS NOT NULL
   AND guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL)
);
COMMIT;
```

**Verification and rollback:** Apply the second file first to isolated test PostgreSQL, assert malformed combinations are rejected, rerun all unit/integration/lint/types checks and retain records/history. Development receives the two reviewed migrations only after those pass and the existing target/checksum/TLS preflight succeeds. If validation fails, stop and retain the unchanged records; do not bypass, clean up or rewrite history. All remaining original UI/browser/report work and acceptance gates remain required.

- [x] APPROVED - Amendment 1
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 2 - scope publishing assertions to the actual page

**Status:** APPROVED by the owner on 2026-12-05. Execute only the two-file semantic scoping below; no assertion/security waiver.

**Evidence and reason:** Approved backend/UI work is saved in `9fb9439` and `5f8df7f`. Latest checks pass: 177 unit cases, 82 isolated DB cases, all 30 new shopping browser cases across six projects, all 12 component cases, strict lint/types/build/format and 37 contrast pairs in each preset. New screenshots show actual isolated fixture media after the worker was configured to use the existing file-backed browser adapter. No merchant seeds or public placeholder content were created.

The attempted full regression run exposed a schema-construction eval probe (fixed before constructing shared shopping schemas, without changing CSP) and existing publishing specs whose global exact-text locators transiently match both the active page and React's hidden streaming transport node. A targeted unchanged 24-case regression run finished 21 passed / 3 failed. After the hydration-safe background update, a 12-case publishing/shopping run finished 11 passed / 1 failed: the homepage's exact published-copy assertion. Trace ancestry confirms one copy beneath `MAIN#main-content` and a temporary copy beneath `BODY/DIV#S:0[hidden]`; later captures contain only the active main copy. Other observed failures use the same unscoped price/editorial-copy pattern. No failure is being waived or counted as a pass.

The original section 3 explicitly left admin publishing/CMS specs unchanged. Adding them now therefore needs the AGENTS section 1.4 amendment gate, even though the proposed semantic scoping preserves their actual UI checks.

**Only additional files to change:**

- `tests/e2e/admin-cms.spec.ts`: scope the affected published/revised editorial and homepage exact-text assertions to the active semantic `main` region.
- `tests/e2e/admin-publishing.spec.ts`: scope the affected saved-draft/public variant price and related exact-text assertions to the active semantic `main` region.

Use the existing locator text and assertion unchanged, with a unique actual-page region, for example:

```ts
// Before: searches even React's hidden transport nodes outside the page.
await expect(publicPage.getByText(expectedCopy, { exact: true })).toBeVisible();
// Proposed: the same exact copy must be visible in the actual page.
await expect(publicPage.getByRole("main").getByText(expectedCopy, { exact: true })).toBeVisible();
```

Verify a single active main region where needed. Preserve strict uniqueness, exact text, visibility, draft-isolation negatives, role denials, CSP/console assertions, real media checks, all browser projects, zero configured retries and existing timeouts. No `.first()`, skipped case, relaxed assertion, fixed sleep, security exception, application workaround or test-run exclusion is authorized. If a remaining failure has another cause, stop and diagnose it rather than broadening this amendment.

**Everything else unchanged:** No schema/migration, business rule, role/auth/CSP policy, dependency, secret, new network host, cleanup, paid resource, live message, deployment or push. Original scoped approvals continue only for their existing purposes. `SHOPPING_ENABLED` remains off in development until final verification; the owner's `next-env.d.ts` dev imports remain unstaged.

**Verification after approval:** Run the affected existing specs first across representative Chromium/Firefox projects, then all 180 browser cases across all six projects with no exclusions. Keep all required lint/type/unit/integration/component/build/format/contrast evidence and final public/secret-artifact review. Only after the regression suite passes, privately enable the already-approved local shopping flag, restart the owned preview, check actual development empty states, finish the planned report/docs and request ACCEPTED. No next milestone.

**Rollback:** If the semantic scoping does not resolve the demonstrated issue, retain failure evidence and stop. Propose a targeted revert commit if needed; no reset, deletion, history rewrite or waiver. Restore the original locator expressions through a reviewed code change rather than weakening expectations.

- [x] APPROVED - Amendment 2
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 3 - bring lazy preview images into view before checking bytes

**Status:** APPROVED by the owner on 2026-12-05. Add only the reviewed real-image scroll preparation; retain all assertions and run the full suite.

**Evidence:** Amendment 2 semantic text scoping is implemented. Its 14-case targeted run passed 13 cases; the unchanged Firefox editorial preview image predicate failed. Two isolated unchanged repetitions passed (2 passed, 22.0s), but the full regression reproduced the same image predicate failure. The retained trace has no image network request; its image has `loading="lazy"`, while repeated retained test-menu entries produce a very tall header. No failed assertion is waived. The active-main text correction remains valid and all new shopping cases previously passed across six projects.

**Proposed narrow change:** In the same two already listed files, `tests/e2e/admin-cms.spec.ts` and `tests/e2e/admin-publishing.spec.ts`, explicitly bring each target preview/gallery image into view before its existing load predicate when needed. For the editorial preview:

```ts
const image = preview.getByRole("main").getByRole("img", { name: alt, exact: true });
await image.scrollIntoViewIfNeeded();
// Keep the existing complete && naturalWidth > 0 predicate and .toBe(true).
```

Use the actual image/region and exact alt text, retain strict uniqueness, loaded-byte assertions, negative access checks and all browser cases/timeouts/retry settings. This is a real browser scroll, not mocking bytes, removing lazy loading, changing permissions, forcing CSS, increasing a timeout or skipping a test. Apply the same preparation only to existing media-load predicates in these two files if needed; keep all current expectations. No additional source/test file, application behavior, dependency, database change, account/resource, business policy, secret, external host, cleanup or deployment.

**Why approval:** Amendment 2 deliberately limited changes to semantic text locators. This additional browser interaction goes beyond that exact description, so AGENTS section 1.4 requires this concrete amendment before editing it. It does not request a weakened security check.

**Verification:** Run both affected specs on representative Chromium and Firefox, then all 180 browser cases across all six projects without exclusion or retries. Retain original failure artifacts and existing unit/database/component/lint/types/build/contrast/format evidence. Privately enable the already-approved local flag and verify the real local preview only after the final regression passes, then finish the report and ask ACCEPTED. Stop for any distinct unresolved cause rather than broaden this permission.

**Rollback:** Restore only the added scroll interaction via a reviewed commit if unsuitable; retain history/artifacts and all original assertions. No reset/deletion/waiver.

- [x] APPROVED - Amendment 3
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

## Plan Amendment 4 - wait for the actual hero before measuring its font

**Status:** Incorporated and APPROVED in the 2026-12-06 commerce-core combined plan, with all four separate scoped actions approved. Apply this exact correction as checkpoint 1; the original assertions remain.

**Evidence:** Approved Amendments 2/3 pass all 14 targeted publishing cases. The fresh full run also exposed a separate Chromium-mobile visual assertion in `tests/e2e/storefront-design.spec.ts`: `parseFloat(getComputedStyle(heading).fontSize)` returned NaN immediately after homepage navigation, before the stable streamed heading could be measured. The existing assertion still requires a real hero heading font between 32 and 44 CSS pixels. Do not waive it or alter the design to suit the test. Parallel output initially obscured this earlier result; it is now recorded as failed.

**Additional trace evidence (same proposed file, 2026-12-06):** Unchanged Chromium repetitions later captured 18 matches from global `.product-card img` while the real page has nine cards. React then removed its hidden transport copy; the loop waited for removed index 9 until the existing 240-second case timeout. Both initial repetitions timed out; the remaining diagnostic pair was stopped without skipping a check or changing any source. Scope the image collection to the actual main region as part of this same readiness correction:

```ts
for (const image of await view.getByRole("main").locator(".product-card img").all())
  await image.scrollIntoViewIfNeeded();
```

**Only additional file:** `tests/e2e/storefront-design.spec.ts`.

**Exact fix:** Scope the screenshot/hero section lookup to the actual semantic main region. Find the hero heading by its existing exact `heroTitle` rather than a global/first detached match. Wait for that same heading to be visible, then use Playwright's existing default assertion timeout to poll its computed numeric font size until the existing lower bound succeeds. Assert the original upper bound against that exact observed value. Preserve both 32/44 bounds, all other geometry/count/CSS/console/permission checks, screenshots, cases, projects, timeouts and zero configured retries. Example:

```ts
const heading = section.getByRole("heading", { name: heroTitle, exact: true });
await expect(heading).toBeVisible();
let size = Number.NaN;
await expect.poll(async () => {
  size = await heading.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  return size;
}).toBeGreaterThanOrEqual(32);
expect(size).toBeLessThanOrEqual(44);
```

This adds readiness for actual UI measurements and excludes only hidden transport images outside the real main region. The existing nine-card counts, loaded-image/screenshot checks and both font bounds remain. No CSS/theme/token/application change, extra delay, larger timeout, range relaxation, skipped assertion/case, fixture cleanup, dependency, auth/permission change, database migration, secret, external host, real message, deployment or push. All prior scoped approvals remain limited to their original actions.

**Why approval:** This visual spec was outside the original inventory and Amendments 2/3. AGENTS section 1.4 requires approval before adding it, even though every visual/security requirement is preserved.

**Verification:** Run the unchanged visual workflow with this readiness fix in Chromium desktop/mobile, then a fresh complete 180-case suite across all six projects with no exclusions or retries. Keep earlier failure artifacts. Finish already required lint/types/format/unit/integration/component/build/contrast/private-artifact checks and local preview only after full regression passes. Any distinct unresolved failure is diagnosed rather than waived.

**Rollback:** Restore the prior direct measurement via a reviewed commit if unsuitable. Keep all assertions, evidence and history; no reset/deletion.

- [x] APPROVED - Amendment 4, incorporated in the commerce-core plan
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED
