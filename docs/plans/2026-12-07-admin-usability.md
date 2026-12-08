# Plan: Make the admin panel clear, polished and easy to operate

**Catalog release verification, 2026-12-09:** The isolated feat/catalog-launch release includes the approved native category correction and passes the unchanged full original browser suite 192/192, commerce 24/24 and components 12/12. See docs/reports/2026-12-08-catalog-launch.md for the release-specific results and owner-run Linux/host checks. Original workspace/M9 work remains preserved; no broader acceptance, push or deployment is inferred.

**Catalog release continuation, 2026-12-08:** The owner-approved catalog-launch plan incorporates the exact native category-card link correction from the proposed Amendment 3 on an isolated clean release branch. It preserves href/text/classes/content/services and all original browser assertions. Parent acceptance remains pending the release preparation report; no earlier failure was relabeled as a pass. See [the current plan](2026-12-08-catalog-launch.md) and release report for actual final evidence.

**Date:** 2026-12-07 (Asia/Dhaka)
**Milestone:** Focused admin usability correction across existing M5-M7/M16 surfaces, before catalog deployment. No full milestone completion is implied.
**Branch:** feat/admin-usability, created from 3a2e96c. All pre-existing M9/owner changes remain preserved outside task commits.
**Status:** APPROVED by the owner on 2026-12-07. The separate scoped private testing access is also explicitly APPROVED. Implementation and verification in progress.

## 1. Goal

Give the owner a coherent admin workspace for entering real products, images and website content. Make navigation, page hierarchy, editing and deliberate publication clear on desktop and a 360px phone, while preserving the existing working services and security.

The owner explicitly made the admin redesign the immediate priority before deployment. Deployment preparation and incomplete M9 promotions are deferred and preserved. This task does not deploy or complete promotions.

## 2. Scope

### Findings and evidence limits

Source inspection confirms that AdminShell renders a single wrapping row of fourteen or more unrelated links, without an active-page indicator or task grouping. The overview contains three bare counts and obsolete development copy. The root layout also renders the public shop header/announcement/footer around administration. Product editing distributes its actions between the page heading and the Publication tab. Catalog organization places all three entity editors in one long page. These are source findings, not claims of a new visual audit.

Attempted current browser inspection through Computer Use reported no browser host and no native pipe. Product Design preflight found no saved external context. The current connected browser could not be captured; no authenticated owner screenshot or credential was read. Existing code, centralized tokens and the owner-provided charcoal reference are the design target. Reference 10-my-account was reviewed for its restrained sidebar/content hierarchy, not its fake customer data or its public-shop chrome. Capture fresh before/after screens using the existing isolated browser tooling once approved; do not present historical screenshots as current evidence.

### In scope

- **A dedicated admin workspace:** desktop left sidebar, restrained top bar, useful content width and consistent page headers. Hide public shopping header, announcements, footer and cart drawer on administration routes using a small route-aware presentation wrapper; preserve the public storefront on other routes. Keep the shared skip link and a single main landmark.
- **Grouped navigation:** Overview; Catalog (Products, Authors/categories/tags, Collections, Images, Inventory); Website (Homepage, Pages, Menus); Operations (Orders, Checkout policy, Delivery); Settings/activity. Email preview stays conditional on its existing feature gate. All working existing routes remain reachable; no link to unfinished marketing/promotions or a nonexistent feature.
- Clearly identify the active route and its parent, show the current page context, provide a visible Add product action and View storefront link, and keep account/sign-out controls easy to find. Use text labels rather than decorative or invented icons.
- **Mobile navigation:** reuse the existing focus-managed drawer, with named groups, active state, Escape/close and focus restoration. Close on deliberate navigation; do not interrupt an unsaved-change confirmation or obscure form actions. No page-wide horizontal overflow or hidden-only-on-hover controls.
- **Useful overview:** actual existing product/draft/image counts, clear action cards for Add product, Images, Homepage and Pages, and a concise manual-entry workflow. Replace obsolete development copy. No fake sales, revenue, sample catalog, activity charts or unsupported operational claims.
- **Products:** clear list/search toolbar, honest empty state, status badges and an obvious Add product entry. Present existing record information cleanly; preserve title/SKU search, current result bounds and real statuses. No invented pagination or silently incomplete counts.
- **Product editor:** consistent page heading, visible saved/unsaved and publication state, sticky save/preview/review actions that do not cover content, and clearly separated Details / Images / Variants / Inventory / Publication sections. Optional presence guidance may point to incomplete sections, but never replaces or weakens server publication validation. Reuse the existing field names, stock actions, confirmations and publish/archive services. Provide a clear route back to Products and a live-product link when available.
- **Catalog organization:** clear Authors/Categories/Tags grouping using existing accessible controls, reducing the long undifferentiated editor stack. Inline author/category creation from product editing continues to work.
- **Images and collections:** clear upload/create entry points, restrained cards/list hierarchy, image detail/edit sections and honest empty/search states. Preserve alt text, gallery selection/order/focal controls and archive confirmations.
- **Homepage, pages, menus and store settings:** align headings, section grouping, list-versus-editor distinction and action placement. Preserve every existing content field and draft/preview/publish/archive action. Improve operations and activity pages with the same shared visual structure without altering their business logic.
- Preserve charcoal default, the exact Paper & Pine alternate and Fraunces/DM Sans. Use existing semantic colors, spacing, typography, border and motion tokens. New admin CSS is scoped to admin components; no token or font changes are proposed.
- Verify the redesigned screens and existing manual-entry/publication workflows. Final owner report includes real before/after evidence and exact review URLs; the owner must visually accept the result before deployment preparation resumes.

### Out of scope

Deployment/hosting configuration, actual publishing to Netlify, Git push/merge/main/tag, new providers/packages, theme-token/font/palette changes, database migrations, auth/role/permission/business-rule changes, payment/coupon/gift development, invented analytics, new business modules, broad storefront redesign, agent entry of real merchant content, deletion/reset/cleanup and weakening any test or security rule.

## 3. Files

Planning changes only this plan and factual PROGRESS/DECISIONS entries. No application edit, dependency operation, branch switch or private configuration access before approval.

**Create after approval:**

- src/lib/admin-navigation.ts
- src/components/admin/admin-navigation.tsx
- src/components/admin/admin-page-header.tsx
- src/components/admin/admin-status.tsx
- src/components/admin/admin-editor-sections.tsx
- src/components/admin/admin-overview.tsx
- src/components/admin/admin-public-chrome.tsx
- src/styles/admin.css
- tests/unit/admin-navigation.test.ts
- tests/e2e/admin-usability.spec.ts
- docs/reports/2026-12-07-admin-usability.md

**Change, limited to this correction:**

- src/app/layout.tsx
- src/app/admin/layout.tsx
- src/app/admin/page.tsx
- src/app/admin/loading.tsx
- src/app/admin/error.tsx
- src/app/admin/products/page.tsx
- src/app/admin/products/new/page.tsx
- src/app/admin/products/[id]/page.tsx
- src/app/admin/products/[id]/preview/page.tsx
- src/app/admin/catalog/page.tsx
- src/app/admin/collections/page.tsx
- src/app/admin/collections/[id]/page.tsx
- src/app/admin/media/page.tsx
- src/app/admin/inventory/page.tsx
- src/app/admin/content/homepage/page.tsx
- src/app/admin/content/pages/page.tsx
- src/app/admin/content/pages/[id]/page.tsx
- src/app/admin/content/navigation/page.tsx
- src/app/admin/content/preview/[type]/[id]/page.tsx
- src/app/admin/settings/page.tsx
- src/app/admin/audit/page.tsx
- src/app/admin/orders/page.tsx
- src/app/admin/orders/[id]/page.tsx
- src/app/admin/orders/loading.tsx
- src/app/admin/orders/error.tsx
- src/app/admin/commerce/page.tsx
- src/app/admin/delivery/page.tsx
- src/components/admin/admin-shell.tsx
- src/components/admin/admin-data-table.tsx
- src/components/admin/product-editor.tsx
- src/components/admin/variant-editor.tsx
- src/components/admin/taxonomy-editor.tsx
- src/components/admin/collection-editor.tsx
- src/components/admin/media-editor.tsx
- src/components/admin/media-picker.tsx
- src/components/admin/file-upload.tsx
- src/components/admin/inventory-form.tsx
- src/components/admin/publication-controls.tsx
- src/components/admin/content-editor.tsx
- src/components/admin/navigation-editor.tsx
- src/components/admin/settings-editor.tsx
- src/components/admin/order-list.tsx
- src/components/admin/order-editor.tsx
- src/components/admin/commerce-settings-editor.tsx
- src/components/admin/delivery-editor.tsx
- src/components/ui/tabs.tsx (only optional controlled selection, retaining default behavior and keyboard semantics)
- src/styles/globals.css (import the scoped admin stylesheet)
- tests/e2e/admin-publishing.spec.ts
- tests/e2e/admin-cms.spec.ts
- docs/06-pages-spec.md
- docs/11-admin-cms-and-media.md
- docs/13-admin-operating-guide.md
- docs/PROGRESS.md
- docs/DECISIONS.md
- START-HERE.md

**Delete:** none.

Existing browser specs may receive only navigation steps/selectors necessary for moved presentation while retaining every original behavior assertion, data verification, security check, timeout, browser, worker count and retry setting. All other source and specs remain unchanged. Additional paths require an approved amendment.

### Preserve work already in progress

Record exact current dirty-file inventory and hashes before implementation. Preserve all M9 schema, migrations, scripts, services, tests and permissions as they are; do not repair or activate M9 during this task. Create the task branch without resetting, stashing, deleting or rewriting those changes. Commit only the listed admin UI/docs/new tests; exclude all existing M9 source changes. PROGRESS/DECISIONS retain their earlier facts and record this reprioritization. Owner's pre-existing next-env.d.ts development imports are preserved/restored after framework commands and never staged. No automatic branch cleanup. This UI branch is not by itself the later deployment release branch.

## 4. Database changes

None. No schema, migration, RLS, grant, counter, price, stock or order rule changes. The current isolated test database has eight successful migrations and 58 application tables; use the existing verified environment, without reset, history edit or a new migration. The actual development project remains at its accepted earlier schema. Do not regenerate that database from the unfinished M9 schema.

Only technical fixtures in the owned isolated test database may be written through existing guarded catalog/media/CMS/stock services during tests. No real merchant content, order processing, admin bootstrap, credential changes or production data mutation. Current exact server action and 2FA guards remain authoritative; hiding public chrome is presentation, never authorization.

## 5. Dependencies

| Package            | Why                                                                     | License                     | Size                      |
| ------------------ | ----------------------------------------------------------------------- | --------------------------- | ------------------------- |
| None added/changed | Reuse installed Next.js/React, existing drawer/tabs/forms and token CSS | Existing lockfile unchanged | No new dependency payload |

No icon, chart, animation, admin-template or UI-framework install. No package/lockfile/config-version change.

## 6. Commands that will be run

- Read-only rg, file reads, git status/diff/log and hashes for the bounded task and preservation audit.
- After approval: git switch -c feat/admin-usability from the existing committed 3a2e96c foundation; git add only bounded task paths; working Conventional Commits; no push or merge.
- Existing installed prettier on changed application/test files, npm run lint, npm run format:check, npm run typecheck, npm run test:unit, npm run test:integration and npm run check:contrast.
- npm run build; original npm run test:e2e, npm run test:commerce and npm run test:components, sequentially against their isolated database. No browser installation, extra retries, longer timeouts, reduced assertion set or omitted project.
- Existing Playwright runner may execute a focused new admin-usability spec for diagnosis, followed by the full unchanged suites. Use installed browser binaries and controlled technical accounts. This plan explicitly requests owner permission to use that installed browser tooling for current before/after visual capture, because the connected browser host is unavailable.
- Existing npm run dev:https or npm run preview:https -- --port 3000 for owner walkthrough; current root data-bearing preview is retained until the approved implementation needs a restart. Local test server 3100 remains separate. Stop/restart only owned preview/test processes; no unrelated app shutdown.
- Native Windows browser/startup escalation may be needed for the previously reproduced sandbox limitation; private diagnostics remain ignored and redacted. No external deployment or live provider command.

## 7. Environment variables and secrets needed

No new variables or secrets. Tests/preview use existing APP_ENV, APP_BUILD_TARGET, BETTER_AUTH_URL, NEXT_PUBLIC_BASE_URL, DATABASE_URL, TEST_DATABASE_URL, TEST_DIRECT_URL, TEST_STORAGE_MODE, SUPABASE_URL, SUPABASE_STORAGE_BUCKET, SUPABASE_SECRET_KEY, BETTER_AUTH_SECRET, ADMIN_2FA_ENCRYPTION_KEY, RECOVERY_CODE_PEPPER, RATE_LIMIT_PEPPER and existing feature flags. No key value is printed, pasted or committed.

AGENTS section 1.7 requires a separate explicit APPROVED for private configuration/test-artifact handling before tests/preview read it. Request once after plan approval: only existing .env.local plus owned ignored TLS/test-auth/media diagnostics used by the current wrappers; no modification of merchant values or production secrets. Reuse the already configured admin; never read/bootstrap/reset the owner's password or factor. No token/design/auth/role/permission change is in scope.

## 8. External services touched

No new destination. Tests use the existing owned loopback PostgreSQL and fake file-backed storage. Actual read-only owner preview can use the existing Singapore development Supabase project/storage after the applicable scoped private-access approval. Existing font hosts may be requested by the installed production build under the approved font flow. No Netlify/Vercel account/project change, real message, payment/courier/email API, paid resource, public screenshot upload or deployment.

## 9. Risks and handling

- **New navigation breaks an old task:** keep working routes, exact action labels and browser journeys; test direct URLs, active parents, back navigation and viewport changes. Every nav item must land on an existing screen.
- **Dirty M9 work accidentally enters a UI commit:** keep a before/after hash inventory and explicit staged-path review; never stage the schema, new migrations, permission logic or M9 source/tests.
- **Public chrome disappears on the wrong page:** strict route-boundary matching, unit cases for /admin versus similar public slugs, and storefront/customer regression coverage. No DB/auth code in a client navigation module.
- **Sticky toolbar hides errors/content:** nonoverlapping document layout, reachable fields/actions at 360px and zoom; test keyboard scrolling and dialogs.
- **Editor refactor loses unsaved values:** preserve mounted tab panels, stable field state, existing version checks, leave-page warnings and confirmation behavior. No autosave, implicit publish or hidden side effects.
- **Mobile drawer competes with leave confirmation:** retain the existing dirty-draft navigation guard and focus restoration; do not close a dirty form without its current confirmation.
- **Checklist incorrectly promises publication:** guidance only, based on existing entered fields; real server validation and corrective errors stay authoritative.
- **Global styling changes the shop:** new CSS scoped to administration with existing tokens. No shared token edit; both themes and public visual regressions checked.
- **Sensitive captures:** use isolated technical accounts/content; capture authenticated editor screens only after sign-in/2FA, never passwords, QR/recovery codes, preview mail or owner data. New sensitive specs keep tracing off; original trace/security settings stay unchanged.
- **Overclaiming quality:** current connected-browser visual audit is unavailable. Fresh baseline/after captures, inspection and owner review are mandatory before calling the correction accepted. No claim of universal perfection or production readiness.

## 10. Test plan

**Unit:** route matching, grouped navigation/current parent/breadcrumb consistency, conditional email link and no false prefix match. Existing tabs/workshop keyboard semantics and full current units remain.

**Integration:** full current suite unchanged, preserving exact 58-table/security checks and original catalog/media/CMS publication/stock/permission behavior. No new database/business implementation is proposed.

**End-to-end:** all original six browser projects and commerce/component checks. New admin usability spec covers desktop/sidebar and mobile drawer, active page, back paths, sign-out, overview links/count truth, empty and populated lists, product tabs with unsaved values, save/preview/review/publish/archive, image upload and catalog/homepage updates. Existing publishing/CMS tests retain their complete product/collection/content assertions. Add direct route/no-public-chrome checks and public/storefront chrome regression checks.

**Visual:** before/after Overview, Products, populated Product editor (Details/Images/Publication), Catalog, Images and Homepage editor at 360/768/1280px, charcoal and Paper & Pine; keyboard focus/drawer, reduced motion, real technical images, text wrapping and zero page-wide horizontal overflow. Test lists and honest empty states. Review saved captures, not merely file existence. No fake dashboard data.

**Owner walkthrough:** https://127.0.0.1:3000/sign-in/admin; private sign-in/2FA; Overview -> Add product; Authors/categories/tags; Images; Details/Images/Variants/Inventory/Publication -> Save draft -> private Preview -> explicit Publish; View storefront -> Shop/product. Edit Homepage/Pages/Menus; check active navigation and mobile drawer. Owner alone enters real merchant records; automated publication fixtures stay isolated.

## 11. Acceptance criteria

- [ ] Owner approved plan; separate private testing scope approved before applicable access.
- [ ] Existing M9/owner changes preserved, unstaged and unmodified; task commits contain only bounded correction paths.
- [ ] Grouped active navigation, mobile drawer and dedicated admin workspace are coherent and usable.
- [ ] Overview, product entry/list/editor, catalog, media and content pages have clear hierarchy/actions and truthful states.
- [ ] All existing routes, field capabilities, confirmations, current 2FA/permissions/audit and publication behavior remain working.
- [ ] Owner can manually create every currently supported catalog/content item with no SQL, CSV or redeployment.
- [ ] Fresh visual review, both themes, 360px, keyboard/reduced-motion, full tests/lint/types/build/format/contrast/privacy pass with actual output retained.
- [ ] No new package, schema, theme token, fake data, public secret, skipped test or console/page error.
- [ ] Docs and report accurately record scope/evidence/remaining deployment work.
- [ ] Owner replies ACCEPTED after reviewing the actual admin panel.

## 12. Rollback

Use reviewed revert commits for this bounded UI correction. Preserve all data, history, media, M9 files and owner edits; no reset, file/branch deletion or migration rollback. Keep the last working local preview available where practical. No remote release has occurred. Any new file/scope/behavior beyond this list needs an approved amendment.

## 13. Open questions and assumptions

- The existing charcoal direction and fonts are settled; this is a workspace/layout correction, not a new theme. Existing code and owner-provided reference supply the visual target; no template rebuild or image-generation alternatives are required.
- Owner's latest instruction makes admin usability immediate; deployment preparation resumes only after this correction is reviewed. Promotions remain deferred and unaccepted.
- No new merchant fact is needed for a UI correction. Actual counts and content may be empty; present helpful empty states.
- Detailed current visual capture requires the installed browser tooling because the connected browser host is unavailable. Approval of the explicit capture/test command scope authorizes its use, not access to the owner's private browser credentials.
- Plan lists a bounded presentation pass across existing admin pages; it does not promise new operational modules, global search, analytics, live providers or deployment.

## 14. Owner decision

- [x] APPROVED - owner replied Approved, then separately APPROVED the scoped private testing access on 2026-12-07
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

Approval is required by AGENTS.md sections 1.2-1.4, not by an invented design gate. The separate section 1.7 private-test configuration gate is stated above; no further token/auth/business/dependency gate is introduced for this plan.

## 15. Admin-first content and visual impact

This directly improves existing /admin product/catalog/collection/media/inventory and content/settings workflows. Drafts remain private, previews guarded, publication deliberate, and public Shop/Search/Category/Product/Home updates still use saved published records and existing revalidation. Server current-session action permissions, completed 2FA and audit writes remain untouched and tested, including guest/customer/staff/revoked denial.

Images still use the existing private object store and database metadata; no upload-size/storage-policy change or cleanup. Charcoal, exact Paper & Pine, centralized fonts/tokens and reduced motion remain. The owner continues all normal merchandising/content entry entirely through the admin UI.

### In-scope editor lifecycle correction found during verification, 2026-12-08

With FC27 confirmed stopped, five of six affected journeys passed unchanged. The retained WebKit desktop trace pinpoints a CMS archive action returning 200, immediate success feedback, and subsequent navigation cancelling its still-finishing response. Within the already-listed content-editor.tsx and existing action-safety scope, track server-action completion separately from URL navigation, keep completion feedback pending until the action transition settles, and queue the new draft URL afterward. Apply result/dialog updates atomically in the action transition so focus can return to an enabled control. Keep all server actions, inputs, confirmations, permissions, versions, timeouts and assertions unchanged. No additional file, API or business rule is introduced. The first transition-only rerun passed 22 of 24 checks; two new-draft checks exposed the keyed editor remount clearing its confirmed saved notice. Carry only the returned draft ID/version in a single per-tab notice handoff, consume it when that exact saved editor mounts, and keep all draft content out of the handoff. No persistent storage or server request state is written. Lint/types/format/build pass; the corrected unchanged six-project run passes 24/24 (7.2m). Full regression is next.

## 16. Plan Amendment 1: select the visible product quantity control

**Status: APPROVED by the owner on 2026-12-08. Exact single-selector implementation and verification in progress. Original private testing approvals remain valid within their existing scope.**

### Evidence and reason

The admin correction is implemented in 164096a, fa2b2ec and b68a2c0. The latest full browser run had 187 passes and five failures. Its three admin causes were corrected within the approved files: homepage speculative requests and image-search interaction before hydration. All 12 new admin usability checks subsequently pass. The original book/collection journey passes five projects; Firefox mobile timed out on a later public category click. The unchanged public browsing helper, with every original retained fixture value, then passed six isolated Firefox mobile repetitions. That intermittent timeout is recorded, not claimed fixed.

The two remaining full-run shopping failures have a separate reproduced cause. The first exact-label quantity selector matches both the actual visible input and Next.js's temporary hidden streamed copy. A six-attempt native diagnostic captured one visible control and one invisible control under S:0. The hidden control disappeared after four sampled animation frames; the guest cart had zero lines. This does not demonstrate a duplicate visible buyer control or duplicate cart mutation.

The original shopping spec is outside section 3's allowed test-file inventory. AGENTS section 1.4 therefore requires APPROVED before changing it. The owner's later continue instruction is not that explicit amendment approval.

### Exact additional file and change

Add only **tests/e2e/shopping.spec.ts** to the allowed change inventory, limited to its first product-page quantity locator in the guest-shopping journey. Replace:

```ts
.getByLabel(`Quantity for ${product.input.title}`, { exact: true })
```

with:

```ts
.getByRole("spinbutton", {
  name: `Quantity for ${product.input.title}`,
  exact: true,
})
```

Keep the following fill("2") and every subsequent quantity, subtotal, persistence, favorite, security and empty-cart assertion exactly as they are. Do not use first(), an index, an arbitrary sleep, a retry, a broader label, an error filter or a longer timeout. Two visible inputs with the same exact accessible name would still fail strict selection.

No original browsing-helper change is proposed. Do not suppress or claim to repair the Firefox category timeout. Preserve diagnostics if it recurs. Any additional file or behavior change still requires its own review under the existing protocol.

### Verification, boundaries and rollback

- Run the unchanged guest-shopping journey across all six configured projects with the corrected visible-control selector, followed by the complete 192-check browser suite. Preserve workers, retries, timeouts, original trace policies and every assertion.
- Use a fresh owned ignored output directory for each diagnostic/final run so a later suite cannot overwrite failure evidence. This changes artifact location only, not test behavior or coverage.
- Run lint, strict type-check and formatting for the changed spec. Existing unit/integration/checkout/component/visual evidence remains recorded; run further checks when changes or failures justify them. Issue no completion or ACCEPTED request until required verification passes.
- Continue only within the existing private environment/TLS/test-artifact approval and owned isolated database. No new dependency, schema, environment value, service, theme token, auth/permission/business rule, merchant write, message, paid resource, deployment, push or merge.
- Roll back the one locator using a reviewed revert commit if needed. Preserve all records, original assertions, unrelated M9 work and owner changes. No deletion/reset.

**Owner decision, 2026-12-08:** APPROVED for this single-file, single-selector amendment and unchanged full regression with retained diagnostics. Only the approved first quantity locator is changed.

## 17. Plan Amendment 2: recognize rolled-back adapter transaction conflicts

**Status: APPROVED by the owner on 2026-12-08. Bounded implementation and verification in progress. Amendment 1 is applied in 91ea682.**

### Goal and verified finding

Allow an existing cart operation to recover from the specific database rollback already covered by its intended conflict-retry policy. The approved selector correction resolved the hidden-input ambiguity. Its six-project shopping run then had five passes and one Chromium mobile failure: cart add returned HTTP 503, so the drawer did not open.

A direct service-level probe, without the UI, ran ten concurrent pairs of guarded cart-add requests. Five of twenty replies were HTTP 503. Every captured failure was an Error subclass named DriverAdapterError with cause.kind equal to TransactionWriteConflict and no top-level Prisma code. The installed adapter maps PostgreSQL 40001/40P01 to this kind. PostgreSQL logged a serialization rollback. The existing retryShoppingWrite function recognizes only P2034/P2002 and misses the raw adapter form surfaced at transaction completion. Private diagnostics record structural error fields and counts, never messages, SQL values, cookies or credentials.

### Exact additional files and implementation

Add only these existing files to the approved change inventory:

- **src/server/shopping/owner.ts:** change only retryShoppingWrite's retryable-error recognition. Preserve P2034/P2002 behavior and additionally recognize an actual Error whose name is DriverAdapterError and whose non-null object cause has kind TransactionWriteConflict. No other functions in this file change.
- **tests/unit/shopping.test.ts:** add regression coverage for that exact raw adapter shape, mixed recognized conflict forms, eventual success, exhaustion at the existing attempt limit, and immediate rejection of auth/business/version, timeout and unrelated adapter errors. Retain every existing test.
- **tests/integration/shopping.test.ts:** add a controlled native PostgreSQL conflict probe using isolated technical fixture rows, plus concurrent independent-guest cart API coverage. Verify committed results, quantity/prices, one receipt per request, unchanged inventory and isolation. Retain existing same-cart races, ownership denials, merge and replay checks.

The additional recognition is structurally bounded as follows; it joins the existing code checks without changing the retry loop:

```ts
error instanceof Error &&
  error.name === "DriverAdapterError" &&
  typeof error.cause === "object" &&
  error.cause !== null &&
  "kind" in error.cause &&
  error.cause.kind === "TransactionWriteConflict";
```

Keep the existing maximum three total attempts and existing 10/20 ms backoff. Retry only the confirmed fully rolled-back conflict. Do not retry an unknown network/commit outcome, timeout, validation error, permission failure or stale-version business conflict. Every retried transaction still executes its existing ownership, version and idempotency checks. Preserve terminal failure handling and existing receipts. Do not suppress an error or change a browser assertion to make this pass.

### Database, dependencies, configuration and external services

No schema, migration, RLS/grant, isolation-level, role/permission, price/discount/stock/order rule, dependency, environment value, live provider or resource change. Use only existing owned test-database fixtures and private test-artifact access. Any transaction-probe rows are isolated technical records; preserve them rather than deleting/resetting. No real merchant write, production/staging action, new host, paid resource, deployment, push or merge. The separate unfinished M9 promotions amendment remains unapproved and untouched.

### Risks and validation

Misclassifying an unknown failure as rolled back could repeat a committed action. Require the exact trusted error name and conflict kind, preserve the bounded attempt budget and verify idempotent receipts. Non-conflict and authority failures must still execute once and propagate normally.

Run focused shopping units and real-database integration tests first, then all unit/integration tests, lint, strict types, formatting and the production build. Run the original guest-shopping journey across all six projects, followed by the full 192-check browser suite and unchanged checkout/component suites as required for the backend change. Preserve all workers, timeouts, browser projects, test retry settings and security checks. Retain a unique ignored output directory for each run. Keep the earlier intermittent Firefox category timeout recorded; investigate retained evidence if it recurs, without claiming it fixed or changing the helper under this amendment.

Update the existing plan, report, PROGRESS and DECISIONS with actual results. Refresh only the existing ignored owner-preview snapshot with the approved helper and its unchanged six-migration development schema/client. No development migration. Request ACCEPTED only after required verification passes and the owner can review the actual panel.

### Acceptance and rollback

- The reproduced raw rollback is recognized within the existing bounded retry budget; unrelated failures are not retried.
- Concurrent independent guest operations succeed with correct isolated cart results; same-cart/version races and replays preserve their existing guarantees.
- Required suites pass without skipped/weakened checks or arbitrary sleeps. No unrelated M9/owner file changes.
- Roll back only this bounded helper/test correction through reviewed revert commits if needed; no reset, deletion, history edit or data rollback.

**Owner decision, 2026-12-08:** APPROVED for this exact helper-recognition and unit/integration-test scope. Only the specified helper recognition and tests are changed.

## 18. Plan Amendment 3: use native navigation for category-directory cards

**Status: PROPOSED on 2026-12-08. Not approved or implemented. Stop before changing the additional application file. Existing plan and scoped private testing approvals remain valid only within their authorized boundaries.**

### Goal, finding and limits

Finish the retained public category-navigation regression without weakening its original five-second URL assertion or hiding errors. The admin correction is committed through e54a26a and the owner preview is refreshed. The full diagnostic mirror passes 192/192 (17.4m), with canonical comparison proving all 11 copied specs retain original logic except import resolution and passive safe route/status observers. The unmodified original customer journey passes all six browsers (41.0s).

The required final original full command, without observers, reproduces the category problem in Firefox desktop's existing book/collection publication journey. Its retained trace in .local/admin-original-final-20261208-results shows the category-detail RSC request returned HTTP 200 in 172.683ms, with a stored 306,148-byte response ending in a newline and zero Flight error rows. The unchanged assertion still sees /category after five seconds. The original category card already has prefetch=false. Earlier original Firefox mobile category failures and passing isolated reproductions remain recorded. No backend timeout, failed response, hidden duplicate control or deterministic framework root cause is established by this evidence.

Propose a bounded rendering/navigation choice: ordinary same-origin browser document navigation for this directory's category cards. This avoids depending on the observed stalled client-router commit for these links. It is a deliberately limited fallback, not a claim to repair Next.js globally or explain the separate earlier intermittent WebKit customer error. That customer error remains documented and unfiltered.

The final original run is complete: **191 passed / 1 failed (18.2m)**. Its sole failure is the Firefox desktop category navigation above; all other projects pass 32/32. The original customer journey also passes in this run. The diagnostic mirror does not replace this failing original result. No application change for this amendment has been made. Present this bounded proposal and await APPROVED before editing the additional source file.

### Exact additional application file

Add only **src/app/category/page.tsx** to the allowed application inventory:

- Remove its next/link import.
- Replace only each directory card's Link element with an ordinary a element using exactly the existing /category/ + category.slug href and category.name text. Remove the now-inapplicable prefetch prop.
- Preserve the same h3/card structure, grouping, image fields, labels, classes, empty state, server services, published-only filtering, grouped counts and metadata. No inline handler, timer, retry, client-side redirect, extra request or script is added.

No test source file changes are proposed. Every original publication, data, permission, CSP, shopping and URL assertion remains. No longer timeout, skipped/filtered error, first()/index selector, arbitrary delay or test retry.

Update only the existing task plan/report, PROGRESS and DECISIONS alongside that one source file. Verification artifacts remain owned, ignored and redacted. Any additional source file or behavior requires a separate reviewed amendment.

### Database, dependencies, environment and services

No schema, migration, query, count semantics, price/stock/order/promotion rule, auth/session/role/permission logic, theme token, font, package or lockfile change. No new environment variable, secret value, destination, resource, merchant write, message, paid action, deployment, push or merge. Existing scoped private local configuration/TLS/test-artifact access suffices; do not request it again. Preserve all 17 protected owner/M9 files and the original development schema/client. No cleanup, reset or deletion.

### Tradeoff and verification

Category-card activation reloads the document instead of using a client-side route transition. This may feel less seamless, while giving the browser direct ownership of navigation. Existing persisted cart/favorites/session cookies must remain correct across it. Same URLs, native keyboard/modifier-key behavior, accessible labels, published data, image layout and both palettes remain.

1. Run lint, established strict type-check, formatting and production build after the bounded source edit; restore the owner's generated development imports afterward.
2. Run the unchanged original book/collection publication journey in all six projects, then the complete original 192-check suite, using fresh retained output. Preserve two workers, zero test retries, all timeouts and original trace/privacy/security policies.
3. Verify actual category-card mouse and keyboard Enter activation, browser Back, both themes and 360px/desktop using owned technical fixtures and the approved local tooling. Check no page-wide overflow or console/page errors and the same product/count result.
4. Existing backend, checkout and component passing evidence remains; repeat or broaden only where a new change/failure creates a relevant concern. Do not touch their assertions or call a live provider.
5. Refresh only the existing ignored owner snapshot from committed approved source after successful verification, preserving its six-migration/49-table development client. Recheck verified-CA anonymous sign-in/Shop 200 and protected admin redirect; never read/reset owner credentials.
6. Record actual results and known limits, then request owner visual ACCEPTED only when required verification passes. This amendment does not accept the UI, M9 or any full original milestone, or authorize deployment preparation.

### Acceptance and rollback

The originally failing category journey and complete original suite must pass with unchanged checks. Category cards retain their displayed content, URLs, published counts, keyboard access and layout; persisted shopping remains correct. No unrelated owner/M9 edit enters the task commit. If the native choice does not resolve the observed regression, retain the evidence and stop for a further reviewed decision; do not expand the fix silently.

Rollback only the bounded category-link change with a reviewed revert commit. Preserve records, media, history, branches, assertions and all unrelated files; no reset, deletion, migration rollback or force push.

**Owner decision:** Await an explicit APPROVED for this amendment. AGENTS section 1.4 requires this because src/app/category/page.tsx and public category-card navigation are outside the original admin correction inventory; no additional permission gate is invented.
