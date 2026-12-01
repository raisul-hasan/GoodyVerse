# Report: Working-app foundation — interim status

**Plan:** docs/plans/2026-11-28-working-app.md
**Branch:** feat/working-app
**Date:** 2026-11-28 (Asia/Dhaka)
**Status:** IN PROGRESS; this is not the final batch report or an acceptance request

**Published catalog services — 2026-12-02:** Published-only listing/search/filter/pagination, stable price/collection ordering and safe variant/taxonomy/collection reads pass **56 DB tests / 7 files**, **156 units / 9 files**, strict build/types/lint/format and **102 browser tests (2.2m)**. A repeated author search exposed a five-second transaction timeout; native published-author relation filtering fixes the query without raising the timeout or weakening checks. Existing source fields form an atomic live query projection while private edits stay in revisions; public DTOs exclude inactive options and receive their from-price from the server. Read-only PostgreSQL 17 development smoke returns 0 products/categories/collections with verified TLS and 0 mutations. Frontend browsing integration and remaining CMS public workflows are still pending; four uncommitted public component prototypes are outside this verified backend step.

**Editorial CMS working step — 2026-12-02:** Protected CMS forms/actions/private previews and the published editorial route now pass strict production build/types/lint/format, **156 units / 9 files, 53 DB tests / 7 files and 102 browser tests (2.5m)**. The editorial UI workflow covers a real body upload, private preview, exact copy/SEO publication, saved-edit isolation, republication and archive. Existing unknown/reserved URL assertions still require real HTTP 404; early routing now preserves them using the approved loopback backend without changing external TLS, CSP or admin guards. Homepage/banner/menu/settings field controls compile, but their full UI/public integration is still pending, together with catalog listing/search/category/collection pages. The owner's private admin bootstrap is still unconfigured. No full checkpoint/batch acceptance, push or deployment is claimed.

**CMS services — 2026-12-02:** Fourth-checkpoint backend now passes **156 units / 9 files and 53 DB tests / 7 files**, strict types and lint. It adds versioned/audited homepage, editorial, navigation, banner and public store-setting services with exact CMS/settings guards and safe published reads. Current browser evidence remains the verified 96-case catalog/media run; CMS forms/actions/public integration are not implemented yet. No dependency/schema/permission-policy change or completed-batch claim.

**Catalog/media checkpoint — 2026-12-02:** Verified ordered collection draft/preview/publish/archive, taxonomy previews, frozen content-image metadata, gallery/variant controls and the first published product page. Actual checks: strict production build/types, lint/format exit 0; **156 units / 9 files, 46 DB tests / 6 files, 96 browser tests (3.5m)** pass. Existing workshop result is 12 passed (26.6s); no subsequent shared dialog/control change. The full browser suite authors both book editions and stationery color/size variants, checks real images/body captions/public prices, draft isolation, collection membership and archiving at mobile/desktop plus a 768px normal-motion view. Console checks caught the formerly missing live-product route; that planned route is now implemented, with no assertion suppression. Real development Storage upload/download hash, overwrite denial and anonymous read/write denials pass; one 70-byte private technical object/evidence is retained. Security advisor lints are empty. The owner's real admin details remain blank. Homepage/CMS and Shop/Search/Category/Collection browsing are still pending; no push/remote CI/deployment or batch acceptance.

**Admin forms update — 2026-12-02:** Product/taxonomy/media/inventory forms and guarded Server Actions now pass strict types/lint/production build and **90 browser tests (1.6m)** across six browser/viewport projects. The changed dialog passed **12 workshop tests (26.6s)**. Actual UI coverage includes two book variants, inline taxonomy, private image upload/preview, opening stock, publication, unsaved navigation, direct stale/changed-role action replay, keyboard focal position and unused-image archiving. The latest backend checks remain 156 units and 42 DB tests. See [the operating guide](../13-admin-operating-guide.md#working-admin-forms-2026-12-02) for exact owner steps. Collections, CMS and public pages remain unfinished. Owner bootstrap inputs, real cloud object smoke and full batch checks remain pending; no push/deployment.

**Current backend update — 2026-12-01:** Product/taxonomy draft-publication, sole catalog pricing, transactional/idempotent stock and private media services/HTTP pass **156 units, 42 DB tests, 72 browser tests (49.1s)** and strict lint/format/types/production build. Tests cover draft/live isolation, ready images, exact permissions, upload bounds, revoked finalization, duplicate stock submissions and old-image denial after a pointer change. The interrupted helper outage was repaired without resets; its failed run is superseded by a full successful rerun. PostgreSQL setup now exits normally and preserves the running task-owned instance. This is a backend working step; admin catalog/media forms, collections, CMS and public pages remain unfinished. No real owner admin/cloud image, push, remote CI or deployment. Historical updates follow.

**Latest verified update — 2026-11-29:** Owner approved Amendment 4. Secure-admin checkpoint now passes lint/format/strict types, production build, **148 units, 34 DB tests, 54 browser tests (40.9s)** and the unchanged **12 component tests**. Only Windows WebKit's native SameSite comparison has the explicit approved exception; actual browser cookie headers and remaining native flags are required everywhere. Native cross-origin logout returns 403 without altering session/assurance on all six browser/viewport projects. No whole auth test is skipped and application cookie/CSRF/CSP policy is unchanged. Owner bootstrap inputs remain pending; catalog/media/CMS and public pages remain unfinished. Save this working checkpoint locally; no push, remote CI or deployment. The earlier paragraphs below are historical.

**Current update — 2026-11-29:** Persistence checkpoint is committed as a1247d6; approved type-only Amendment 3 is committed as **44bd1f8**. The exact development database/private bucket/runtime role and three migrations are verified. Owner DB/key inputs are configured; bootstrap name/email/password remain pending. No real owner admin or merchant data has been created. Secure-admin source is uncommitted while verification finishes: lint, format, strict type-check and production build pass; **148 unit tests, 34 real DB tests and 12 component tests pass**. Full browser run: **46 passed / 2 failed (1.6m)**, only Windows WebKit native SameSite inspection. A nonsecret standalone HTTPS control reproduces its None report for an explicit Lax header; app headers/origin guards stay unchanged. The next test adjustment requires owner approval under AGENTS §1.7. Checkpoint 2 and the full batch are unfinished; no push, remote feature CI or deployment. Older paragraphs below describe historical verification points.

**Later infrastructure update:** Owner selected the connected organization. After rechecking the zero monthly quote, `goody-verse-dev` was created in Singapore as `nsbxedrbzdqikjowbusp`. It is healthy on PostgreSQL 17.12; initial public tables are empty and the security advisor returned no lints. Ignored private configuration/app-only secrets are prepared, without printing values. Owner input for DIRECT_URL and SUPABASE_SECRET_KEY is pending; no schema migration, app DB connection, bucket or merchant data yet. The earlier foundation sections below describe their earlier verification point.

The verified partial foundation is committed locally as **46eb256**. The development preview was started at `http://127.0.0.1:3000`; root and workshop HTTP checks passed. Restart with the documented command if it is no longer running. No feature push or deployment was performed.

## 1. What was done (plain language)

- Installed the exact approved runtime/development dependencies and applied the separately approved scoped Effect 3.22.1 security override. Every direct pin remains unchanged.
- Built the initial centralized Paper & Pine theme, Fraunces/DM Sans module, honest preparation screen, shared header/footer and reusable controls with a development-only workshop.
- Added exact decimal-text/poisha conversion and display helpers, safe-link/structured-content validation, Bangladesh date display and actual-token contrast validation.
- Added isolated, server-only password, authenticator, protected-secret, recovery-code-hash and exact-action permission helpers. These are tested foundations, **not a working login or database-backed admin guard yet**.
- Isolated Next preview/component/build caches and kept strict checking. Prepared a dedicated browser harness for the workshop. Fixed observed WebKit dialog focus restoration and the production workshop's early HTTP 404 rejection.
- Inspected only account/project metadata for Supabase. The existing organization is Free and its project-creation quote is 0 monthly. Owner organization selection remains pending. No project/bucket, database connection/migration, credential/env-file access or admin bootstrap has occurred.

## 2. Files changed

- package.json/package-lock.json: exact approved dependencies, approved scoped override and contrast/component test commands.
- next.config.ts, tsconfig.json, vitest.config.ts and environment schema: fixed cache-target allowlist, strict generated-type handling and real server-runtime conditions for unit tests.
- src/config, src/styles, root layout/page, shop header/footer and initial src/components/ui controls: central theme/fonts and accessible frontend foundation.
- src/app/dev/components, development workshop and src/proxy.ts: local-development-only showcase, rejected before production streaming begins.
- src/lib and src/server/auth/security helper modules, unit/browser tests, script and workshop test config: verified boundary logic and interactions.
- Official font notices in design/brand/licenses; architecture/design/dependency/setup/plan/progress/decisions documentation.
- The pre-existing generated next-env.d.ts change stays outside authored commits. No other owner changes are incorporated.

## 3. Deviations from the plan

Approved **Amendment 1** only: patch the vulnerable Effect dependency beneath Prisma's config package using a scoped override, retaining Prisma 7 and every direct pin. The first component test run hit restricted font/browser execution and exposed a real WebKit focus defect; it was corrected and rerun with approved access. Production tests exposed streamed `notFound()` returning HTTP 200; an early request guard fixed it. Tests were retained.

No fake persistence or relaxed authentication substitutes for missing infrastructure. Most of the planned batch remains to be implemented after resource selection and private setup inputs.

## 4. Test results

Actual successful summaries for the current foundation:

```text
npm install (approved Effect override): changed 1 package, and audited 725 packages in 5s
npm audit --audit-level=high: found 0 vulnerabilities
Prisma CLI/client: 7.10.1; @prisma/config@7.10.1 -> effect@3.22.1 overridden
PASS: Prisma configuration, Argon2id native hash/verify, Sharp native decode/re-encode
Unit: Test Files 7 passed (7); Tests 117 passed (117)
Contrast: 35/35 contrast pairs passed
Formatting: All matched files use Prettier code style!
Lint: exit 0
Strict type-check: exit 0
Production build: compiled successfully; TypeScript finished; static pages generated
Production browser regression: 24 passed (15.8s)
Component browser checks (including real fonts/no external browser requests): 12 passed (20.2s)
```

- Browser coverage: Chromium, Firefox and WebKit at 360px and 1280px, keyboard/reduced motion, labeled controls, focus restoration, tab navigation, no overflow, no console errors, real self-hosted font loading and production workshop exclusion. The post-guard development rerun also passed all 12 checks.
- 724 lockfile dependency records, all with declared licenses. Installed node_modules measured **840,303,542 bytes**, below the approved 1.5 GiB budget.
- Two initially preloaded Latin WOFF2 files measured **36,980 + 36,560 = 73,540 bytes**, below the 200 KiB budget. Font notices preserved.
- Database/Storage integration and end-to-end merchant publishing: **not run; required infrastructure/inputs pending**. No remote CI/push/deployment was performed for this batch. These foundation results do not satisfy full batch acceptance.

## 5. How you can check it by hand

1. Follow [LOCAL_SETUP.md](../LOCAL_SETUP.md) to run the loopback development preview.
2. Open `http://127.0.0.1:3000/`: light Paper & Pine preparation screen, selected fonts and honest ordering-unavailable notice.
3. Open `http://127.0.0.1:3000/dev/components`: development-only form/action/state examples; try tab arrows, disclosure, overlays and Escape/focus return at 360px.
4. The production browser suite checks that the workshop returns **404**. `/admin`, `/shop`, `/checkout` and account routes remain unavailable at this interim stage; do not enter real credentials or expect product entry yet.

## 6. Known issues and shortcuts

- The complete backend/database/admin/catalog/CMS/storefront workflow is unfinished. No resource selection or secret input is assumed. No fake books, stock, dashboard totals or business facts are shipped to fill the gap.
- Isolated security helper tests are not a substitute for real-database session/2FA/rate/audit/permission-negative tests and browser admin workflows. Those remain mandatory before exposing admin writes.
- Full CSP/HTTPS bootstrap, media pipeline, pricing service, schema/migrations, real storage tests, remaining components, tablet/normal-motion work and CI expansion remain within the approved batch, not completed here.
- ESLint's previously documented support-status limitation remains; it was not upgraded. Vendor licenses/notices, including Prisma Studio's EPL-2.0 elkjs dependency, must be preserved/reviewed when packaging; no deployment packaging occurs here.

## 7. Proposed next step

Obtain the owner's Supabase organization choice, create only the verified zero-cost Singapore development project, establish the private configuration and continue checkpoint 1 persistence and then guarded admin workflows under the existing approvals. Do not request ACCEPTED for this interim report.

## 8. Docs updated

- [x] PROGRESS.md / DECISIONS.md / approved plan and amendment
- [x] Architecture, design status, dependency inventory and local setup
- [ ] Final batch completion report and owner acceptance — still pending

## Admin/publishing/branding verification

- Admin UI Create → Publish: not implemented/tested yet.
- Public merchant records without deployment: not implemented/tested yet.
- Negative-role/action matrix: isolated helper tests pass; authoritative DB guards/actions still pending.
- Media storage/audit integrity: pending real infrastructure and implementation.
- Visual: central tokens/fonts, actual contrast matrix and initial 360px/desktop/reduced-motion browser checks pass.
- Merchant SQL/CSV: no merchant content has been entered at all; the required eventual UI-only workflow remains the acceptance gate.

## Interim update — 2026-11-29 (batch unfinished)

Approved Amendment 2 was executed. The task-owned PostgreSQL 18 test instance listens only on `127.0.0.1:55432`; SCRAM, wrong-password denial, ownership and restricted runtime checks pass. The original Windows service is unchanged. Supabase development now has its private media bucket and a separate restricted runtime login, with verified CA/hostname connections and credentials kept private. No application migration, admin bootstrap or image object upload has run.

Added the validated private-schema Prisma model/config, separate draft/live slugs, bounded runtime/test clients, local setup/check commands, image validation/re-encoding and private storage adapters. Prepared database integration tests are **unrun**. Supabase's auth/DOM declarations exposed a TypeScript 6 conflict; the Storage interface uses standard HTTP fetch instead, with no package/check changes. Its API-key header approach passed a real read-only private-bucket settings check. Full object workflow/access testing remains required.

Actual results:

```text
Prisma format/validate/generate: pass
Local ownership/SCRAM/restricted-runtime/wrong-password checks: pass
Cloud setup/runtime identity and verified TLS checks: pass
Private bucket/MIME/6 MB normalized-object settings check: pass
Unit: 8 files passed; 143 tests passed (964ms)
Contrast: 35/35 pairs passed
Lint, formatting and strict type-check: exit 0
Production build: compiled successfully; TypeScript finished; static pages generated
Browser regression outside sandbox: 24 passed (21.5s)
Component suite outside sandbox: 12 passed (26.2s)
Client private-value scan: 19 files; 0 matches
Migrations/database integration/merchant workflow/remote CI: not run
```

Initial browser runs inside the sandbox failed with Firefox `browserContext.newPage: Target crashed`. Stopped those runners and ran both complete suites serially outside the sandbox without changing assertions, configuration or browser security. All three browsers then passed. The test-image animation fixture initially contained identical frames that the encoder collapsed; corrected the authored fixture to two different timed frames and retained the animation rejection assertion.

Manual checks remain the preparation screen/workshop described above, plus `npm run db:setup:test` and `npm run db:check:test` from owner PowerShell. No sign-in/admin/product entry is available yet. Current local startup and secret handling are documented in [LOCAL_SETUP.md](../LOCAL_SETUP.md).

**Next gate:** separate explicit permission under AGENTS §1.7 for Prisma to clear/recreate only the disposable local shadow application schema during generation. Do not reset the development or real test records. Continue checkpoint 1 migrations/DB tests after that permission; first-admin private identity is a later prerequisite. This update is not a batch completion report or ACCEPTED request.

## Persistence checkpoint verified — 2026-11-29

The owner subsequently approved only disposable local shadow-schema recreation. The installed CLI generated three timestamped migrations; reviewed SQL now creates the private schema, constraints, immutable snapshot/history and stock-ledger triggers, indexes, RLS and restricted runtime grants. All three apply from an empty shadow and are applied to local test and the exact Supabase development project. No development fixture/admin/merchant row or image object was created. Future changes must use forward migrations rather than editing these applied files.

Two local attempts exposed malformed/duplicated trigger SQL from JavaScript replacement-string expansion. Both transactions rolled back completely; verified absence of their new index/function, preserved failed history and marked them rolled back with Prisma. Corrected the still-unapplied SQL, proved a fresh shadow application, and then applied the corrected migration to test. No test/development reset or erased failure history. The cloud received only the corrected, tested files and has no failed migration.

Actual verification:

```text
Fresh local shadow: all 3 migrations applied
Local test: all 3 migrations applied; repeated forward deployment preserved fixtures
Real DB tests: 5 files passed; 21 tests passed (4.96s)
Supabase development PostgreSQL 17.12: all 3 migrations applied
Cloud metadata: 31 app tables / 31 RLS enabled; 3 finished / 0 failed migrations
Runtime DDL and audit rewrite: false
Anon/authenticated schema usage: false; direct reads denied with 42501
Restricted runtime ORM queries: passed; development merchant/user/media/settings counts zero
Supabase security advisor: no lints
Units: 8 files passed; 143 tests passed (906ms)
Lint, format, strict type-check and production build: pass
```

The 21 tests cover grants/RLS, immutable audit/snapshots/usages, real FK/source ownership, draft versus published URL/data, duplicate live slugs, media alt/size/variant/primary/reference guards, normalized email, session-assurance ownership/expiry, transactional ledger/audit failure and two concurrent last-copy adjustments. They do not claim a working admin UI or actual order creation. Earlier unchanged frontend browser suites passed 24 + 12 tests; no UI changed in this checkpoint.

CI preparation adds an isolated PostgreSQL 17.12 container with generated/masked credentials, migration and integration steps. It has not been run remotely; no Docker installation/download or feature push was performed. A later concrete push/image-download approval is required. Owner manual database checks: `npm run db:setup:test`, `npm run db:check:test`, `npm run test:integration`. These touch only task-owned local test data.

Checkpoint 1 is verified for continuation under the approved batch exception. Continue checkpoint 2 secure admin without a separate ACCEPTED. A private input question is pending for the owner's chosen bootstrap name/email/password; no inferred Git identity/default password. Full auth/2FA/CSRF/rate/role/browser and real object workflow tests remain mandatory. The overall batch is unfinished.
