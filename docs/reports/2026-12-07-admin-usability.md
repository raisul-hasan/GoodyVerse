# Report: Clearer admin workspace and editing

**Catalog release verification, 2026-12-09:** The isolated feat/catalog-launch release includes the approved native category correction and passes the unchanged full original browser suite 192/192, commerce 24/24 and components 12/12. See docs/reports/2026-12-08-catalog-launch.md for the release-specific results and owner-run Linux/host checks. Original workspace/M9 work remains preserved; no broader acceptance, push or deployment is inferred.

**Release continuation, 2026-12-08:** The approved catalog-launch batch carries the native category-card correction on `feat/catalog-launch` in the isolated release worktree. Original protected M9/owner files and the root preview remain untouched. Current release evidence belongs in [the catalog preparation report](2026-12-08-catalog-launch.md); historical failures below remain historical failures, not hidden or retroactively accepted.

**Plan:** docs/plans/2026-12-07-admin-usability.md

**Branch:** feat/admin-usability

**Date:** Updated 2026-12-08 (Asia/Dhaka)

**Status:** Admin implementation is previewable. Final original suite: 191 passed / 1 failed (18.2m), solely Firefox desktop public category navigation. Amendment 3 is proposed for one additional category-page file and awaits APPROVED; no proposed source edit or owner acceptance.

## 1. What was done (plain language)

- Replaced the wrapping link bar with grouped desktop navigation, a current-page marker and a focus-managed phone menu. Products, Collections, Activity and Sign out stay easy to reach on phones.
- Gave administration its own workspace. The public shop header, announcements, footer and cart drawer appear on public routes; administration retains one main landmark and the skip link.
- Added a useful overview with actual saved-record counts and entry points for products, images, homepage and pages.
- Made product saving, private preview and publication review easy to find. Details, Images, Variants, Inventory and Publication retain their existing fields and mounted state.
- Separated Authors, Categories and Tags, improved product list/search/status presentation and made the image library easier to inspect.
- Placed saved homepage sections beside the current editor on desktop. Content draft actions sit near the editor heading. Shared admin styling improves the remaining existing screens.
- Fixed CMS action completion feedback and carried a confirmed new-draft save notice across its URL remount; fields, actions and confirmations remain.
- Applied the separately approved exact quantity selector and narrow raw transaction-conflict recognition with regression tests.
- Kept both approved themes, fonts, publication confirmations, permission/2FA/audit checks, database rules and installed packages unchanged.

## 2. Files changed

Implementation commits are `164096a`, `fa2b2ec`, `b68a2c0`, `91ea682`, `c0efab6` and `e54a26a`. They cover the bounded admin presentation components, navigation helper, scoped CSS, root presentation wrapper, existing product/catalog/media/content screens, existing tabs component, two new test files, necessary CMS mobile navigation steps and task documentation. Inspect them with `git show --stat`.

The 17 pre-existing protected files, including unfinished M9 work and the owner's generated development imports, remain outside the task commit. Their SHA-256 preservation manifest is retained privately under `.local/`.

## 3. Deviations from the plan

Two bounded amendments were explicitly approved on 2026-12-08: the exact visible quantity selector and the raw rolled-back transaction conflict recognizer with unit/integration tests. No unapproved scope change. Connected browser inspection was unavailable; the plan explicitly authorized the installed isolated browser tooling for before/after review. The existing CMS browser test adds only the necessary mobile menu open/close steps around its unchanged unsaved-navigation assertion, as permitted by the plan. Diagnostic failures were corrected by precisely scoping the new saved-state selector and disabling unnecessary speculative requests on admin navigation/product links. A long account name is now truncated before it can wrap the tablet top bar; a new scroll-position assertion verifies that editor actions remain below it. No assertion or timeout was weakened.

## 4. Test results

Verified implementation checkpoints (backend logic unchanged after c0efab6; latest client code e54a26a):

```text
Unit:        Test Files 24 passed (24); Tests 274 passed (274)
Integration: Test Files 19 passed (19); Tests 124 passed (124)
Formatting:  All matched files use Prettier code style!
Contrast:    charcoal 37/37; paper-pine 37/37
Privacy:     checkedTaskFiles 42; privateValueLeaks 0
Checkout:    24 passed (3.2m)
Components:  12 passed (49.0s)
CMS/publish: 24 passed (7.2m), original six-project focused run
Diagnostic:  192 passed (17.4m), original-assertion mirror, observers only
Customer:    6 passed (41.0s), unmodified original spec, no observers
Original:    1 failed; 191 passed (18.2m), final complete original command
```

Lint and strict type-check exit successfully, including the latest image-search readiness change. The production build exits successfully. Browser verification is **not yet complete**:

- First complete run: **189 passed / 3 failed (14.4m)**. The same CMS journey in all three mobile browsers attempted Pages without opening the redesigned navigation. The permitted menu-step correction and tablet change then passed **18 targeted checks (1.0m)** across all six projects.
- Second complete run: **187 passed / 5 failed (13.0m)**. Two original shopping tests matched both a visible quantity input and a temporary hidden Next.js streaming copy. One WebKit publishing run reported speculative requests from the two homepage creation links. Two new WebKit image-search checks typed before hydration attached the search handler.
- Fixed the latter admin causes within the approved files: disabled unnecessary homepage prefetching and reused the existing hydration-readiness pattern to keep image search disabled until interactive.
- Subsequent focused run: **17 passed / 1 failed (2.9m)**. All 12 new admin usability checks pass. The original book/collection publication journey passes five browser projects; Firefox mobile timed out on a public category link after publication had succeeded. The unchanged original browsing helper with every original retained fixture value then passed six isolated Firefox mobile repetitions. The intermittent timeout is recorded, not claimed fixed; no assertion, timeout or retry was changed.
- A separate six-attempt quantity diagnostic reproduced exactly one visible input plus an invisible copy under `S:0`; the hidden copy disappeared after four sampled animation frames. The guest cart still had zero lines. Amendment 1 was approved on 2026-12-08 and that exact selector correction is now applied.

After Amendment 1, the six-project shopping run was **5 passed / 1 failed (44.1s)**. Lint, strict types and formatting pass. The hidden-input ambiguity is resolved. Chromium mobile then failed because cart add returned HTTP 503. A direct service-level reproduction ran ten concurrent pairs: **5 of 20 requests returned 503**, each with DriverAdapterError / cause.kind TransactionWriteConflict and no top-level Prisma code. The current helper recognizes only P2034/P2002, so it misses this database-confirmed rollback shape. At that checkpoint, backend source and tests were unchanged pending the additional amendment. This is an actual recovery defect; the failure is not filtered or declared passing.

Amendment 2 was APPROVED and implemented in c0efab6. The helper now recognizes only the verified raw rollback form alongside its existing Prisma codes, preserving the attempt limit/backoff and denials. New tests cover bounded recovery, permanent failures, actual PostgreSQL rollbacks and independent guest writes. All 274 units, 124 DB tests, lint/types/format/build/contrast pass. The exact prior ten-pair reproduction now returns **20/20 HTTP 200, zero 503**. The original guest-shopping journey passes **all six projects (32.0s)**. The completed full run is **188 passed / 4 failed (19.9m)**, with every shopping/cart journey passing. Four publishing/navigation/load checks remain open. Read-only sampling found FC27 using about 6.2-6.87 CPU cores, and the owner was asked to pause it before a quieter rerun. That is a workload observation, not proof that every failure is environmental. No timeout or assertion was changed. Checkout and component reruns after the backend fix pass with the updated summaries above.

The owner replied Ready and FC27 was confirmed stopped. A quiet affected-journey run passed 5/6; the remaining WebKit desktop trace identifies a successful CMS archive response being cancelled by navigation after premature success feedback. The already-listed CMS editor now tracks the action transition, queues new-draft navigation until it settles and keeps result/dialog updates together. A first focused run passed 22/24, exposing new-draft notices lost when the keyed editor remounts. The editor now hands off only the confirmed ID/version once within that browser tab; it stores no draft content or persistent data. Lint, strict types, formatting and production build pass. All original actions, fields, guards, confirmations, assertions and time limits remain. The corrected unchanged six-project focused run passes 24/24 (7.2m). The following complete run at e54a26a is **191 passed / 1 failed (15.9m)**. All admin/publishing and Firefox category checks pass. The WebKit desktop customer registration/verification/sign-in/reset/sign-out journey completes every functional/security assertion, then its final browser-error check reports an access-control error and a console error. Auth traces remain deliberately off to protect credentials/proofs. A private copy retains every original assertion/limit and adds only fixed static-route/status event labels, with no URLs, headers, bodies or proofs logged. Six diagnostic replays pass (38.6s). The expanded sample passes 24 journeys then has six sign-in failures (2.0m); a read-only test DB check confirms its login bucket reached 56 against the unchanged limit of 50. Those six diagnostic-load failures do not reproduce the access-control error; no bucket was reset or limit changed. A private mirror of all original WebKit desktop checks then passes 32/32 (3.1m) in the original file order, with identical assertions, limits and trace/privacy policies plus the route-only observers. The full six-project diagnostic mirror then passes **192/192 (17.4m)** with zero unexpected auth diagnostics. Canonical comparison confirms all 11 mirrored files retain original logic except resolved import paths and passive safe observers. The unmodified original customer journey then passes **6/6 (41.0s)** without observers. Neither result is being substituted for the required original full command: a fresh complete original run was then started in .local/admin-original-final-20261208.log/results; its final result is recorded below. The intermittent failure is not filtered, declared fixed or accepted.

The final complete original command has now finished **191 passed / 1 failed (18.2m)**. The sole failure is Firefox desktop in the existing book/collection journey after successful publication: clicking the public category leaves the URL on /category beyond five seconds. The retained trace proves a 200 category-detail RSC response in 172.683ms, 306,148 stored bytes, a terminal newline and zero Flight error rows. No framework root cause is claimed. Other five projects pass 32/32; Firefox desktop passes 31/32. The customer journey passes in this original run as well. All original assertions/settings remain. Amendment 3 proposes only native document links for the directory cards in src/app/category/page.tsx, keeping data/layout/style and all tests. That additional public file is outside the approved admin inventory; it has not been changed. Await APPROVED under AGENTS section 1.4.

The latest admin working step is committed without claiming a green full regression or owner acceptance. The final full suite remains required after any approved correction. Private diagnostic logs remain ignored; nothing was deployed.

Final visual capture passes: 48 native screenshots across charcoal and Paper & Pine at 360/768/1280px; every route returns 200, with zero page-wide overflow and zero console/page errors. The 12 contact sheets were inspected, with individual product, catalog, image-library and homepage screens inspected at readable size. An earlier diagnostic found one retained technical fixture with a missing image file; the fixture was replaced through existing test upload/save/publish services and every capture refreshed. No merchant asset or production logic was changed for this diagnosis.

Before/after evidence (before on the left, after on the right): [Overview](../../.local/visual/admin-comparison/overview-1280.png), [phone product editor](../../.local/visual/admin-comparison/product-360.png), [homepage editor](../../.local/visual/admin-comparison/homepage-1280.png). These are actual browser captures with isolated test data; growing test counts and fixture titles differ between runs. The fresh product fixture includes verified stored image bytes.

## 5. How you can check it by hand

1. Open https://127.0.0.1:3000/sign-in/admin. Use your existing private administrator credentials and authenticator. No password or factor was reset.
2. On Overview, check the grouped sidebar, highlighted page, real record counts and Add product action. At phone width, open Admin menu; Escape should close it and return focus.
3. Open Products, search a title/SKU and choose a record or Add product. Switch among Details, Images, Variants, Inventory and Publication. Unsaved field values should remain present.
4. Save draft, then Preview saved draft. Review & publish opens Publication without publishing by itself; Publish product still asks for confirmation. Posting Inventory stock is an immediate separate action.
5. Open Authors & categories and switch Authors/Categories/Tags. Open Images, inspect a thumbnail and expand Edit image details.
6. Open Homepage, search Saved sections and select a record. Check the adjacent editor and Save content draft / Preview saved content / Publish content actions. Open Pages, Menus and Store settings through the sidebar.
7. Use View storefront, then https://127.0.0.1:3000/shop. The public shop chrome should return. Normal deliberate publication updates the public site without redeployment.

The owner preview is running from an ignored reviewed-source snapshot with e54a26a overlays, with its own generated client matching the unchanged six-migration development database. It reuses installed packages and existing private configuration/TLS, rather than applying unfinished M9 changes. Verified using the local CA: `/sign-in/admin` 200, `/admin` 307 to sign-in when anonymous, `/shop` 200. Those checks used anonymous requests, with no owner sign-in, password reset or factor reset. To restart this prepared preview after stopping its existing process: from `G:\GoodyVerse`, run `node .local/admin-owner-preview.mjs preview`. This local artifact is not deployment configuration.

## 6. Known issues and shortcuts

- This is a local UI correction, not a deployment or approval to finish M9. The existing unfinished promotions work and pending migration amendment remain deferred.
- Isolated browser screenshots show technical test records and test-database counts. They are not the merchant's real catalog or trading statistics. No merchant content was entered automatically.
- Existing result limits and horizontally scrollable data tables remain explicit. No invented pagination or analytics was introduced.
- The existing Windows WebKit native SameSite reporting limitation remains the previously documented approved exception. This task makes no new security-test exception.
- The final original browser suite is still red: 191/1 (18.2m), public Firefox category navigation. Diagnostic 192/192 and original focused 6/6 are not substituted for that result. Proposed native category-card navigation awaits separate amendment approval. No test wait, retry or error filter was changed.
- An earlier original full run had an intermittent WebKit customer access-control/console error after functional/security completion. Diagnostic full 192/192, original customer 6/6 and the latest complete original customer cases all pass; no deterministic cause or auth fix is claimed.
- Owner visual acceptance is still required. Data tables retain intentional local horizontal scrolling on narrow screens; the page itself does not overflow. The source snapshot build reports the expected multiple-lockfile warning from using installed parent dependencies; it compiled and type-checked successfully without a configuration change.

## 7. Proposed next step

Await APPROVED for Amendment 3 in the existing admin-usability plan. It adds only the public category-directory source file for native card links, preserving every original test, appearance, service and data rule. After approval, implement the bounded change, run focused publishing and the full original suite with unchanged checks, refresh the existing owner preview and report for visual ACCEPTED. The plan explains the document-reload tradeoff and rollback. No extra source change is authorized now. Deployment preparation remains later work after this correction is accepted and the next task confirmed. No deployment, push or merge occurred.

## 8. Docs updated

- [x] PROGRESS.md
- [x] DECISIONS.md
- [x] START-HERE.md; pages specification; admin/CMS specification; admin operating guide; approved task plan; this report.

## Admin/publishing/branding verification

- Existing original publication/CMS/permission tests remain intact; full final browser results are pending.
- Product/content create, save, preview, publish, revise and archive continue to use guarded server services and published snapshots. No SQL/CSV entry requirement was added.
- Existing metadata/private storage and audit behavior are unchanged. Database integration checks pass.
- Both palettes pass their 37 contrast checks. Final captured desktop/tablet/phone review passes with reduced motion. The new browser spec also checks drawer keyboard focus, empty product/image results, mounted field state, deliberate publication and unobscured sticky actions with a long account name.

This is an in-progress verification report. The completion/sign-off report will follow after verification passes; do not mark this task ACCEPTED yet.
