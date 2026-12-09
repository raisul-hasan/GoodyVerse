# Plan: Prepare Goody Verse for the owner's manual deployment

**Date:** 2026-12-08 (Asia/Dhaka)
**Reviewed base:** eb689cd; latest application correction e54a26a. Planning documentation will be copied explicitly into the new branch after approval.
**Milestone:** Bounded deployment-readiness batch: current admin/category correction, clean release, production-compatible code, local verification and manual deployment handoff. Not deployment, M0-M24 completion or order-taking launch.
**Branch:** Proposed feat/catalog-launch in G:\GoodyVerse\.local\catalog-release, a clean worktree from the reviewed committed admin source. Preserve the original feat/admin-usability workspace, 17 protected owner/M9 files, databases and owner preview.
**Status:** APPROVED on 2026-12-08. Owner separately approved all four local setup scopes, then replied Approved to the explicit plan approval request. Implementation is local-only; owner performs manual deployment.

## 1. Goal

Deliver a locally verified, clean release and complete instructions for the owner to deploy Goody Verse manually to Netlify with a separate Supabase production project. Include production-compatible admin 2FA, catalog/content publishing, private 10 MB image handling, database migrations/setup/backup tools and an exact manual smoke-test checklist.

The owner creates/configures hosted resources, supplies production secrets, runs production migrations/bootstrap, pushes/connects the repository and publishes the site. The agent does none of those operations. Real-product entry and live verification are owner steps after manual deployment, not conditions that block this preparation report.

This plan combines the four preparation checkpoints below with one final ACCEPTED for the prepared release, explicitly requested in section 14. It incorporates the current category correction without another duplicate amendment approval. It does not accept full original milestones or waive sensitive local-action gates.

## 2. Scope

### Verified findings

- Current admin/catalog/CMS/media features and charcoal redesign are implemented. Latest original full browser run: 191 passed / 1 failed (18.2m), Firefox desktop category navigation. The category-detail response was 200 in 172.683ms, with a stored 306,148-byte Flight body and zero error rows, while the URL stayed on /category. Parent admin Amendment 3's exact proposed native category-card link change is included here. It has not been applied.
- Diagnostic mirror 192/192 (17.4m) and original customer journey 6/6 (41.0s) do not substitute for that failing original run. The earlier intermittent WebKit customer error remains documented, not claimed fixed.
- Production restrictions are real: auth URLs currently permit localhost only; DB construction rejects non-local APP_ENV; storage hardcodes the development project; DB TLS reads an ignored CA file; proxy rewrites assume loopback ports; auth IP proofs come from the local HTTPS wrapper. Replace these with explicit production protections, never deploy with APP_ENV=local as a workaround.
- Netlify Node middleware cannot use filesystem or C++ addons. The current proxy transitively imports both through DB/auth services. Keep those checks in Node functions behind an authenticated boundary; do not omit them.
- Netlify buffers at most 6 MB, with approximately 4.5 MB effective binary request capacity. Existing input images may be 10 MB and processed objects 6 MB. Use private staged uploads and authorized streamed image responses, without lowering the approved input limit or making a bucket public.
- Connected organization jgnudbpuruzzxppcbdko is Free; read-only quote for another Supabase project on 2026-12-08 is USD 0/month. Existing goody-verse-dev is healthy in Singapore; another unrelated project is inactive. No resource was created. Recheck the exact quote before creation; never modify either existing project to free quota.
- Root has unfinished dirty M9 schema/migrations/services/permissions/CI/audit work: owned tests have 58 tables, actual development has six reviewed migrations/49 tables. Release from committed source, not the dirty working tree; no reset/stash/deletion or existing development migration.

### In scope: four preparation checkpoints

1. **Clean release/category correction:** preserve root hashes; create an isolated worktree after approval from committed six-migration/49-table history. Apply only the native category-card link change from parent Amendment 3. Keep the admin design, original checks and limits. Set up fresh owned local release test databases.
2. **Production-compatible runtime/uploads:** implement strict configurable deployment-target validation, production DB/TLS/storage configuration, trusted Netlify request boundary/Node guard bridge, private staged 10 MB uploads, authorized streaming and narrow expired-quarantine cleanup code. Preserve sessions/2FA/actions/CSRF/rate limits/CSP/audit. Hosted customer accounts/shopping/checkout remain off; existing local features/tests stay.
3. **Local verification:** test the additive migration only against new owned local databases; run original/new suites, builds, strict checks and offline provider packaging. Inspect for M9 contamination, unsupported middleware imports and secret leakage. Use technical fixtures and no production credentials. Verify Linux packaging only if an already available approved Linux environment exists; otherwise record that the owner's Linux CI/Netlify build is still required, without claiming it ran.
4. **Manual handoff:** finish configuration templates, manifest instructions, exact commands for new project/private buckets/restricted runtime/migrations/admin bootstrap, Netlify build/environment/Git setup, backup/restore/scheduling and rollback. Test tools locally with owned fixtures; do not execute their hosted/OS-registration operations. Commit prepared code on the release branch, provide local review steps and the remaining owner deployment checklist, report actual results and ask ACCEPTED for preparation only.

The agent will not create a Netlify/Supabase project or bucket, use a Netlify account token, configure hosted secrets, migrate/bootstrap production, register an OS backup task, push a branch, connect Git, deploy, promote/unpublish/roll back a hosted site or perform live data entry. Those are the owner's manual operations. No separate agent publish-approval step is needed because publishing is outside agent scope.

### Technical choices

- **Hosting:** prepare for the owner to select Netlify Free on a verified Free team, with no paid upgrade/recharge. One Next.js app provides UI/backend, on an assigned netlify.app subdomain. Vercel Hobby restricts commercial use. Free quotas may pause service; no promise of unlimited traffic or paid-grade uptime.
- **Runtime:** retain Node 22.18.0/npm 11.6.1 and existing Next/React/Prisma/Better Auth/Argon2/Sharp pins. Pin the three Netlify dev packages below for reproducibility, despite the provider's automatic-update preference. Test compatibility; no silent version upgrade.
- **Database:** instructions for the owner to create goody-verse-prod, Singapore/ap-southeast-1, in the selected Free organization. The owner records exact project/pooler IDs from the dashboard; the agent does not create or connect production. Restricted goody_verse_runtime identity for the app; privileged migration/setup identity stays operator-only. Verified transaction pooler 6543 for serverless runtime, session/direct 5432 for migration/backup. Validate installed adapter prepared-statement options; small production pool (proposed maximum 2 per instance), existing connection/query deadlines, no longer test timeouts.
- **TLS/identity:** keep certificate and hostname verification. Supply the official CA as a base64 environment value in production, not an ignored filesystem dependency. Nonsecret deploy/catalog-target.json is delivered as an explicitly unconfigured template with the expected migration hashes. The owner fills exact site/project IDs, canonical HTTPS origin and pooler host/region before production build. Validate the schema locally with test fixtures; production preflight must reject blank/template values. Do not invent target IDs or silently generate an allowlist from unverified runtime inputs. Configuration must agree; reject mismatched targets/users/ports, credential-bearing URLs, fake production storage and localhost production origins. Preview/fork builds get no production secrets/data.
- **Request boundary:** a Netlify Edge Function uses Context.ip, strips incoming application proof/forwarding headers and signs fresh trusted IP metadata in the existing format. Never trust arbitrary X-Forwarded-For or browser roles. Proxy retains nonce/CSP/cache handling but delegates its existing DB/auth/publication/order decisions to a fixed same-origin Node guard endpoint. That endpoint requires bounded, timestamped, body-bound HMAC-authenticated requests, validates fields and returns only a small decision. Keep native/DB/auth imports out of middleware. Fail closed on absent/invalid proofs, invalid responses or transport failure. Bound loopback dispatch explicitly for existing tests; production dispatch uses only the canonical HTTPS target. Prevent recursion without a public bypass. Page/action server guards remain independent and authoritative.
- **Catalog mode:** LAUNCH_MODE=development|catalog. Production initially requires catalog, CUSTOMER_AUTH_ENABLED=false, SHOPPING_ENABLED=false, CHECKOUT_ENABLED=false, AUTH_EMAIL_MODE=disabled. Disable corresponding customer/order APIs/pages and unavailable admin operations links; preserve catalog/stock/media/CMS/settings/activity and local commerce behavior. Keep initial catalog noindex until real content/SEO are reviewed; this is public link-based browsing, not full SEO/commerce acceptance.
- **Staged uploads:** production prepare -> direct private upload -> complete; retain local multipart flow for original tests. Preparation/completion each require current admin media.upload with completed 2FA and audit. Issue a write-only signed capability for one random immutable key in a separate private quarantine bucket. No public list/read, browser DB or service key. Provider token lasts two hours; application intent lasts 15 minutes and records latest provider-token expiry. Proposed maximum 3 outstanding intents/admin; retain existing upload-rate ceiling and 10,000,000-byte input limit.
- **Finalization:** bounded server download of only the intent's key, actual type/pixel/decompression/animation and metadata validation, existing WebP re-encoding/renditions and DB media references. Final processed storage stays append-only. Atomic claim, owner/session/expiry checks, stable asset identity and idempotent completed confirmation prevent duplicate published assets. Unknown/partial outcomes remain private without overwrite/blind write retry. Revocation prevents finalization even if an earlier write-only capability still exists.
- **Image delivery/CSP:** retain /api/media/[id] publication/preview authorization and private/no-store headers; stream its bounded processed bytes within Netlify's 20 MB streamed limit. Preserve the 6 MB processed-object ceiling. No public/signed read redirect that bypasses later authorization. Only admin documents gain the exact verified signed-quarantine-upload endpoint prefix in connect-src; no wildcard provider origin, extra scripts, public storage or weaker remaining directives.
- **Quarantine cleanup:** only after latest provider-token expiry plus five-minute grace, an authenticated scheduled job may remove the intent's exact unreferenced quarantine key in bounded batches. Never processed assets, catalog/order/audit/history rows or arbitrary keys. Retain a tombstone/audit, recheck status/references and fail safely. Separate deletion scope in section 14 is mandatory before testing/enabling it.
- **Backups:** prepare encrypted DB/processed-image export and restore tools, verified using owned local technical fixtures and a fresh local spare DB. Supply a reviewed script/instructions for the owner to register one limited current-user daily task, hidden and catch-up when available. The agent registers no OS task and reads no production backup/key. The owner keeps its encryption key separately. Document PC-availability limits; no claim of managed continuous backups or live production restore verification.

### Out of scope

All agent-operated hosted resource/account changes, production secrets/migrations/bootstrap, Git push/connection, deployment/promotion/unpublish/host rollback, live catalog entry/verification and OS task registration are excluded by the owner's manual-deployment instruction.

Online payments, M9 repairs/coupons/gifts/activation, customer signup/live email/SMS/courier, order-taking, returns/refunds, unrelated account/marketing work, theme/font/token changes, invented merchant facts or agent product seeding, paid plans/domains/resources, unrelated projects, main push/merge/tags, reset/stash/force push, existing data cleanup and weakened/skipped tests/security. No production test products, testimonials, fake phone numbers or placeholder claims.

## 3. Files

Planning changes only this plan and factual PROGRESS/DECISIONS notes. After approval, application changes/commits below belong to the isolated release worktree, never the root's protected M9/owner paths. Copy planning docs into that branch; root memory may retain an explicit pointer to the active worktree. Generated clients/.next/.netlify/private artifacts stay ignored and unstaged. No other source path is pre-authorized.

### Create

- docs/plans/2026-12-08-catalog-launch.md (this plan, copied into the release worktree)
- netlify.toml
- deploy/catalog-target.json
- prisma.catalog.config.ts
- prisma/schema.prisma (the model for the explicitly approved additive intent table in section 4)
- prisma/migrations/20261208000000_catalog_upload_intents/migration.sql
- netlify/edge-functions/request-boundary.ts
- netlify/functions/media-quarantine-cleanup.ts
- src/config/catalog-release.ts
- src/server/config/deployment.ts
- src/server/http/guard-protocol.ts
- src/server/http/request-guards.ts
- src/app/api/internal/request-guard/route.ts
- src/app/api/internal/media-cleanup/route.ts
- src/app/api/admin/media/prepare/route.ts
- src/app/api/admin/media/complete/route.ts
- src/app/api/admin/media/staging/[id]/route.ts (owned fake local storage only; production 404)
- src/server/media/upload-intents.ts
- src/server/media/providers/staging-storage.ts
- src/server/media/providers/local-staging-storage.ts
- src/lib/admin-upload.ts
- scripts/build-catalog.ts
- scripts/check-catalog-release.ts
- scripts/setup-catalog-production.ts
- scripts/migrate-catalog-production.ts
- scripts/bootstrap-catalog-admin.ts
- scripts/backup-catalog.ts
- scripts/restore-catalog-backup.ts
- scripts/schedule-catalog-backup.ps1
- tests/helpers/catalog-deployment.ts
- tests/unit/deployment.test.ts
- tests/unit/request-guards.test.ts
- tests/unit/media-upload-intents.test.ts
- tests/unit/catalog-backup.test.ts
- tests/integration/catalog-deployment.test.ts
- tests/integration/media-upload-intents.test.ts
- tests/e2e/catalog-launch.spec.ts
- playwright.catalog.config.ts
- docs/CATALOG_DEPLOYMENT.md
- docs/reports/2026-12-08-catalog-launch.md

### Change, bounded to this plan

- package.json, package-lock.json (three exact dev packages and catalog commands)
- .gitignore (owned private/backup/Netlify artifacts, never source/tests)
- .env.example (names/blank placeholders only)
- next.config.ts, tsconfig.json (provider output layout and strict active generated-route validation; no compiler/lint weakening)
- src/app/category/page.tsx (only parent Amendment 3's native card links)
- src/proxy.ts (portable dispatch; existing DB decisions move intact into Node)
- src/server/config/env-schema.ts, src/server/config/env.ts
- src/server/db/client.ts (explicit production target/pool/TLS, no privileged runtime)
- src/server/auth/auth.ts (operator-only first-production-admin helper; retain development bootstrap/session/password safeguards)
- src/server/security/origin.ts (trusted-boundary documentation/messages; preserve signature/origin checks)
- src/server/media/schemas.ts, src/server/media/service.ts
- src/server/media/providers/supabase-storage.ts (verified configuration/bounded downloads; processed objects remain append-only)
- src/server/media/providers/local-test-storage.ts (strict additional owned catalog-test profile, no production fake mode)
- src/components/admin/file-upload.tsx
- src/app/api/admin/media/route.ts (retain local multipart, hosted signed contract)
- src/app/api/media/[id]/route.ts (authorized streaming, same access/cache rules)
- src/components/admin/admin-shell.tsx, src/components/admin/admin-navigation.tsx, src/lib/admin-navigation.ts (catalog route availability, same layout/local navigation)
- scripts/check-db.ts, scripts/setup-test-db.ps1, scripts/serve-preview.ts (isolated release test profile/build target, never the root instance)
- scripts/migrate-commerce.ts, scripts/setup-commerce.ts (only the exact clean-release 50-table inventory audit; never copy root's dirty M9 versions)
- .github/workflows/ci.yml (committed clean baseline/new exact schema audit and complete Linux checks; split jobs if needed, retain individual limits/checks)
- tests/helpers/accounts.ts, tests/helpers/media.ts
- tests/integration/setup.ts, tests/integration/audit.test.ts, tests/integration/auth.test.ts, tests/integration/media.test.ts
- tests/unit/env-schema.test.ts, tests/unit/admin-navigation.test.ts
- AGENTS.md (only the expressly approved batch/sign-off exception, no weaker security)
- START-HERE.md, docs/PROGRESS.md, docs/DECISIONS.md, docs/OWNER_INPUTS.md
- docs/03-architecture.md, docs/07-integrations.md, docs/08-security-testing-launch.md, docs/11-admin-cms-and-media.md, docs/13-admin-operating-guide.md, docs/LOCAL_SETUP.md
- docs/plans/2026-12-07-admin-usability.md, docs/reports/2026-12-07-admin-usability.md (incorporation/evidence, never backdate approval/acceptance)

**Delete:** no source/Git files, existing data, branches or processed assets. Agent testing may delete only newly created owned local quarantine fixture files under the separately approved scope. Hosted cleanup remains disabled by default until the owner explicitly configures/enables its reviewed policy during manual deployment. No dirty M9 file is copied/repaired. Additional file/behavior/package requires an approved amendment.

## 4. Database changes

Start with committed six-migration/49-table history. Add media_upload_intents in one reviewed migration, for exactly 50 RLS-protected app tables. Never edit applied migrations or change existing development/test schemas.

Intent fields: generated UUID, user/session ownership, unique request key, unique random quarantine key, validated metadata/type/declared bytes, state, application/provider expiry, processing lease/version, stable media-asset reference, completion/cleanup timestamps and provenance. Bound bytes/types/states; restrictive FKs; ownership/state/expiry indexes. Runtime SELECT/INSERT/UPDATE only; no DELETE, anon/authenticated/Data API grant or public policy. Preserve ledger/snapshot/audit constraints.

Use a new owned PostgreSQL 18 cluster on 127.0.0.1:55433 with workspace/project/purpose marker, SCRAM and restricted runtime role. Dedicated goody_verse_catalog_test/shadow and fresh owned bootstrap/restore DBs only. Existing 55432/58-table data untouched. Validate paths/names/ownership, refuse collisions/reset/overwrite. CI uses fresh disposable DBs and generated masked credentials, never production inputs.

Prepare seven exact reviewed migrations plus restricted-grant/setup scripts and hashes. The owner runs them only against their new confirmed-empty goody-verse-prod after reviewing exact target IDs. Agent verification runs solely on owned local databases and never connects/migrates production. Owner commands require explicit target confirmation, reject nonempty/mismatched targets and sanitize errors. Builds never auto-migrate; runtime cannot migrate/create roles.

## 5. Dependencies

Public registry metadata read 2026-12-08; nothing installed during planning.

| Package                 | Version | Why                                                                           | License | Unpacked bytes |
| ----------------------- | ------- | ----------------------------------------------------------------------------- | ------- | -------------: |
| @netlify/plugin-nextjs  | 5.16.11 | Reproducible OpenNext packaging                                               | MIT     |      3,294,408 |
| @netlify/edge-functions | 4.0.4   | Official trusted-context/IP types                                             | MIT     |          4,477 |
| netlify-cli             | 27.23.1 | Isolated offline provider build/inspection only; no account/deploy invocation | MIT     |      1,334,033 |

Dev dependencies only; sizes exclude transitives/compression and are not browser bundle sizes. Resolve/pin/audit transitive versions/licenses and actual lockfile delta after approval. No Next/React/Prisma/auth/Sharp/SDK upgrade. Verify exact-version analytics opt-out before CLI invocation; isolate state in ignored artifacts, no global credential-profile read. Compatibility requiring another version/package needs an amendment.

## 6. Commands that will be run

Only after plan and applicable separate local scopes:

- Read-only rg/Git status/diff/tree/log/hashes and source/artifact/preservation checks. Create feat/catalog-launch in the isolated worktree, copy planning docs only, and commit bounded working steps. Never reset/stash/delete or commit/push main. No Git push of any kind in agent scope.
- Install only the three pinned dev packages/transitives; use reviewed lockfile in the worktree. Verify analytics opt-out/isolated CLI state before any offline CLI invocation. No global credential profile or account login.
- Existing lint/typecheck/format/unit/integration/contrast/build, new catalog build/preflight tools and offline provider packaging. Preserve strict generated route validation; do not stage generated files.
- Set up only the new owned PostgreSQL 18 cluster/test/bootstrap/restore databases. Generate/review/test the additive SQL locally. Never modify original 55432/development data or run production commands.
- Run original six-project publishing/full 192, unchanged commerce/components and new catalog tests, with existing workers/retries/timeouts/assertions/privacy. Fresh ignored output; sensitive new specs trace off.
- Linux packaging checks only in an already available approved environment. Do not install Docker/WSL or trigger remote CI. Prepare complete Linux CI for the owner's manual branch push; if unavailable locally, label the actual host/Linux results pending owner execution.
- Test migration/bootstrap/backup/restore/cleanup contracts with new local technical fixtures. Cleanup deletion tests only after explicit local quarantine scope. Backup scheduling uses inspect/dry-run only; no OS registration.
- Review and document owner-only production commands: target configuration, project/buckets/role, seven migrations, admin bootstrap/2FA, Netlify settings/environment/Git/publish and post-deploy checks. Do not execute them, request production credentials or ask for a final agent deployment permission.

## 7. Environment variables and secrets needed

Names only; never print/commit private values or embed them in browser assets/logs.

Local implementation/testing uses existing APP_ENV, NODE_ENV, APP_BUILD_TARGET, NEXT_PUBLIC_BASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET, ADMIN_2FA_ENCRYPTION_KEY, RECOVERY_CODE_PEPPER, RATE_LIMIT_PEPPER, TEST_DATABASE_URL, TEST_DIRECT_URL, TEST_STORAGE_MODE and feature flags, with generated test-only values in the release worktree. Only scoped root local test/TLS inputs may be read if needed; do not change merchant values or read/reset the owner's development password/factor.

Templates/documentation for the owner's manual production setup include DATABASE_URL, DIRECT_URL, SUPABASE_URL, SUPABASE_STORAGE_BUCKET, SUPABASE_SECRET_KEY, SUPABASE_PROJECT_ID, SUPABASE_QUARANTINE_BUCKET, DATABASE_CA_CERT_BASE64, LAUNCH_MODE, NEXT_PUBLIC_UPLOAD_TRANSPORT, HOST_REQUEST_GUARD_KEY, CRON_SECRET, NETLIFY_SITE_ID, CATALOG_CONFIRM_PROJECT_ID, CATALOG_CONFIRM_SITE_ID, BACKUP_ENCRYPTION_KEY, MEDIA_QUARANTINE_CLEANUP_ENABLED and the existing signing/2FA/recovery/rate keys. Cleanup defaults false. Production mode requires customer/shopping/checkout false, email disabled and payment/SMS/courier sandbox. Owner privately fills offline BOOTSTRAP_ADMIN_NAME/EMAIL/PASSWORD when running their bootstrap; never host them.

The agent neither needs nor reads production credentials, a Netlify account token, hosted environment values or production backups. Templates contain names/blanks only. Local private scope is limited to release .env.example/.env.local and owned ignored test/TLS/staging/backup-fixture/offline-CLI artifacts. No unrelated .env/global profile. Owner fills real production secrets only in their editor/dashboard; no secrets in chat. Hosted production-only secrets must not reach previews/forks.

## 8. External services touched

- Agent: official read-only documentation/package sources, approved registry/Prisma/font downloads for listed dependencies, and owned loopback test services. Offline Netlify packaging only; no account/API/site operations, telemetry or uploads.
- Owner-only manual steps: Netlify Free team/site/build/canonical subdomain and Git connection; new Singapore Supabase project/DB/private buckets; production secret configuration; GitHub feature push/Linux CI; optional backup scheduler. Document exact target verification and free quotas. Agent does not operate any of them.
- Previously read Supabase organization/zero-cost quote is historical planning evidence, not a permanent quote or resource authorization. Owner rechecks Free availability before creating anything. Existing projects stay unchanged.
- No live payment/email/SMS/courier, paid service, domain purchase, third-party backup/tracking/message or deployment by the agent.

## 9. Risks and how they are handled

- Localhost-only config, middleware native imports and upload limits are deployment work, not just a Publish click. Verify them; do not call current source production-ready.
- M9 contamination: preserve root hashes; clean committed schema/history; exact staged paths/migration inventory. Never mix 58-table client and 49/50-table DB.
- Guard bypass/SSRF/recursion: fixed origin/endpoint, bounded body-bound timestamped HMAC, cookie/header scope, constant-time verification, fail-closed decisions and independent page/action guards. Test raw function URLs and spoofed headers on host.
- Auth regression: retain Argon2, signing, 2FA, role freshness, exact actions, CSRF and rate limits. New production allowlists/bootstrap/boundary/CSP require separate security scope and positive/negative tests. No hosted preview inbox/public signup.
- Capability revocation/partial uploads: one private immutable key, current role/session/2FA at completion, bounded/expiring intent, atomic stable identity. Unknown outcomes remain private; no blind retry/overwrite. Raw bytes cannot publish. No sensitive capture.
- Unsafe cleanup: separate quarantine bucket/class, DB-owned key, provider-expiry grace, reference recheck, audit; no general delete in processed storage. Separate scope before actual local/runtime deletion.
- The scheduled relay must be provider-only or independently authenticated; direct public invocation must fail before requesting cleanup. Verify the real host behavior.
- Limits/latency/cold start: supported Node function guards, small pools, streamed images and bounded processing. Verify real large images/dynamic pages; never lengthen tests or pay silently. Region choice remains free.
- Secret/account mistakes: the agent never handles production inputs or hosted accounts. The guide specifies production-only secret scope, no preview/fork exposure, and Git attachment/publish sequencing for the owner.
- Free quotas/backups: owner rechecks pauses/costs before manual setup. Prove local encrypted fixture recovery; document production backup/scheduling steps and PC-availability limits. Do not claim live backup/availability verification or take orders.
- Missing owner content: honest empty catalog until owner enters real books/photos/details after deployment. No fixture catalog/phone/claims or SQL/CSV seed. Real live entry is in the owner checklist, not a blocker for the preparation report.
- Source/native build drift: pins/lockfile/checksums, offline packaging and available-environment verification. Explicitly distinguish Windows/local results from unrun Linux/Netlify checks; the owner must run the latter. Diagnostics do not replace original suites. Preserve failures; category fallback is not a global Next fix.

## 10. Test plan

- **Unit:** strict environment/origin/project/role/port/TLS/feature combinations, production fake denial, HMAC/body/expiry/target, nonce/CSP/cache, navigation availability, intent state/ownership/idempotency/cleanup, backup encryption and sensitive-log absence. All original units remain.
- **Integration:** real owned 50-table DB, exact RLS/grants/history, first-admin setup in fresh owned DB and duplicate denial, revoked/expired/staff/customer/incomplete-2FA/forged-origin denials, internal guard failures, upload races/replay/expiry/partial outcomes, same publication protections, cleanup cannot delete referenced/processed objects. Preserve original pricing/stock/order/auth assertions; change only exact new schema inventory/owned test setup.
- **E2E:** category mouse/Enter/Back in six browsers; original 192 and unchanged commerce/components. New catalog profile tests closed features, 360px/desktop/both themes, private staged upload above host binary limit and at/below 10 MB, invalid/over-limit denial, save/preview/publish/edit/archive and immediate public updates. Preserve original privacy, new sensitive specs trace off.
- **Provider build:** pinned CLI/adapter offline packaging, unsupported middleware dependency and private-asset scans. Run Linux native checks only if an approved Linux environment is already available; otherwise prepare all required CI jobs and label their execution pending the owner. Never claim Netlify/Linux runtime verification from Windows-only results.
- **Manual post-deploy checklist for the owner:** actual HTTPS/canonical origin, guest admin denial, no fake/debug/mail routes/preview secrets, forged-origin/IP/internal-guard denial, private staging denial, real large-image streaming/revalidation. Owner enrolls 2FA, enters a real product/photo/price/stock/site content, and checks Home/Shop/Search/Category/Product/Collection on phone/desktop without redeploy. The agent does not run or claim these live checks during preparation.
- **Recovery:** encrypted local technical DB/image export, new owned spare restore and fingerprints/access verification. No existing DB overwrite or real production data. Verify scheduling script in dry-run only; owner registration is documented separately.

## 11. Acceptance criteria for preparation completion

- [x] Plan/bounded batch exception and necessary local sensitive scopes approved before use.
- [x] Original 17 owner/M9 files/data/history preserved; clean release excludes dirty M9.
- [x] Category correction and original required suites pass, without weakened checks or hidden failures.
- [ ] Production-compatible middleware/Node boundary, origin/TLS/DB/storage/2FA/action/CSP/rate/availability contracts pass local tests and offline packaging checks.
- [x] Seven migration hashes, exactly 50 RLS app tables, restricted role and private storage setup scripts are reviewed and verified locally; agent makes no production connection/change.
- [x] Private staged 10 MB processing/idempotency/expiry, protected streaming and narrow cleanup are verified with owned local fixtures; cloud cleanup defaults off.
- [x] Catalog production profile keeps accounts/shopping/checkout/providers off and preserves local legacy features/tests.
- [x] Owner-only target/env/migration/bootstrap/2FA/Netlify/Git/publish/rollback and first-real-product instructions are exact and complete.
- [x] Production target template remains explicitly unconfigured; production preflight rejects blanks/mismatches. No invented resource ID, secret or live URL.
- [x] Encrypted local fixture backup/restore proof and scheduling dry-run/instructions supplied; no OS task registered or hosted operation executed.
- [x] Source/public artifacts contain no configured private values; approved themes/mobile/keyboard/motion remain.
- [x] Report gives actual test/build results, prepared commit/branch, local review steps and all owner-only pending live/Linux checks; never claims deployed/host-verified.
- [ ] Owner ACCEPTS preparation once; no hosted deployment or full-roadmap acceptance inferred.


**Local completion, 2026-12-09:** All local tests/builds and handoff items above are complete. The offline-packaging checkbox remains open: Windows native symlink creation fails with EPERM; Linux packaging is prepared but unrun, explicitly deferred to the owner under sections 10/13. No packaging pass is claimed. Owner ACCEPTED is pending. See the final report for actual results and retained failures.

## 12. Rollback

Use reviewed revert commits for bounded source changes. Preserve original workspace, test/restore history, media and additive intent records; no down migration, reset, stash, branch/file deletion or force push. Keep the original owner preview available. Include owner-only instructions for retaining last known-good deployment/migration identities, disabling new flows safely and restoring a reviewed deployment after manual publication. Agent does not alter/unpublish a site, restore production, reset credentials or unregister/register tasks. Local cleanup tests remove only explicitly approved new quarantine fixture files.

## 13. Open questions and assumptions

- Owner confirmed Netlify account and separate Supabase setup, then explicitly took responsibility for manual deployment. No hosted credentials or additional production approval is needed by the agent, because all hosted operations are excluded.
- Actual Free team/site/project/pooler IDs and canonical URL are unknown until the owner creates them. Deliver validated templates and commands; this does not block coding/local verification. Owner fills real values before production build and reruns strict preflight.
- Initial release is catalog-only; customer registration, shopping, checkout and real providers remain later work under the owner's stated priority.
- Real products/photos/public shop facts are entered by the owner after manual deployment. No invented business values or unrelated shipping/tax/payment prerequisites.
- Linux provider execution, actual hosted limits and live 2FA/upload/publication must be checked by the owner if unavailable in the existing local environment. Preparation completion does not mean these unrun checks passed.
- Backup scheduling is owner-operated; scripts remain dry-run for the agent. Document PC-availability limits and later commerce-grade requirements.
- Native category navigation is a limited choice, not an established framework root cause. If it fails, retain evidence and amend rather than expand source/tests silently.

## 14. Owner decision and local sensitive gates

**Local scope decision:** Owner replied Approved for all four local setup scopes on 2026-12-08. All four local scopes below are approved; do not request them again. The owner subsequently replied Approved to the plan request; both decisions are recorded. Execute the bounded local preparation without requesting these approvals again.

- [x] APPROVED: narrowed manual-deployment preparation plan and its four-checkpoint/one-final-ACCEPTED preparation batch exception.
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

AGENTS sections 1.2-1.4 still require literal APPROVED before code changes. The owner's manual-deployment instruction narrows the draft; it is not recorded as that approval. Approval includes the exact parent Amendment 3 category change without a duplicate request. This does not authorize any agent deployment or hosted setup.

Plan approval and the following local scopes are separate decisions. The owner may give both distinctly in one reply, for example APPROVED for the plan; APPROVED for all four local setup scopes. If only plan approval is given, request only the missing local scope before using it. These are the four explicit local implementation/testing scopes:

1. Exact production-compatible auth/target/boundary/CSP/availability/bootstrap code and tests, preserving 2FA/action/CSRF/security protections. No production bootstrap or account change.
2. Only listed local private release/test/TLS/backup-fixture/offline-CLI artifacts and .env templates/local test inputs. No production secrets, global credential profile or development owner password/factor reset.
3. Three exact planned packages/transitives and documented registry/engine/font/docs downloads for local/offline verification. No Netlify account/API/site operation, Git push/remote CI or deployment.
4. Only new owned local test/bootstrap/restore databases and deletion of newly created expired local quarantine fixture files for the narrow tests. No cloud deletion, existing-project/data mutation or OS task registration.

Complete all authorized preparation, report actual checks and owner manual steps, then ask ACCEPTED once. Do not ask for a final agent publish approval, create hosted resources, read production credentials or deploy. The owner performs every hosted/migration/bootstrap/Git/publish/scheduling operation manually using the delivered guide. All script defaults must be non-destructive/fail closed and production commands require explicit target confirmation when the owner chooses to run them.

## 15. Admin-first content and visual impact

Products/metadata/photos/categories/collections/stock/homepage/menus/footer/pages stay admin-managed, draft/preview/publish. Raw uploads are private quarantine, not public media. Re-encoded ready assets and relations feed existing published snapshots/revalidation. Prepare/finalize/content writes check fresh admin permission plus completed 2FA and audit; guests/customers/staff/revoked sessions cannot write. Prepared scheduled cleanup has narrow machine authority, never generic admin impersonation; the owner explicitly enables it after manual deployment.

Retain charcoal, exact Paper & Pine, Fraunces/DM Sans, centralized tokens and reduced motion. No branding redesign/fake figures. Category cards look the same; upload states use existing accessible controls. No advertised unavailable hosted features.

### Official sources reviewed 2026-12-08

- Netlify commercial Free: https://www.netlify.com/solutions/web-applications/ ; quotas: https://www.netlify.com/pricing/
- Vercel Hobby restriction: https://vercel.com/pricing and https://vercel.com/legal/terms
- Middleware/Next support: https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/
- Payload/streaming/time limits: https://docs.netlify.com/build/functions/configuration/
- Trusted context/chaining: https://docs.netlify.com/build/edge-functions/api/
- Scheduled jobs: https://docs.netlify.com/build/functions/scheduled-functions/
- DB poolers: https://supabase.com/docs/guides/database/prisma
- Signed upload/two-hour lifetime: https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl
- Changelog scanned; Kotlin/Swift alpha changes irrelevant to pinned JS: https://supabase.com/changelog.md
- Exact npm registry metadata for the three packages in section 5; connected read-only Free organization/get_cost quote USD 0/month. Recheck before creation; no confirmation/resource operation occurred during planning.

## Amendment 1: Patch vulnerable build-tool dependencies (APPROVED 2026-12-08)

The approved install completed. npm audit reports 13 affected package names: 11 moderate, one high and one critical. cross-spawn 7.0.6 is used by existing ESLint/Prisma and the new Netlify tools. Netlify also brings tar 7.5.24, glob 13.0.7 and minimatch 10.2.6; existing tooling includes minimatch 11.0.9. Full audit/dependency paths are retained in ignored .local/catalog-npm-audit.json and .local/catalog-package-tree.json. No Netlify CLI invocation, automatic fix, downgrade or weakened check has occurred.

Proposed exact scoped npm overrides: cross-spawn@^7 -> 7.1.2; tar@^7 -> 8.0.5; glob@^13 -> 14.0.8; minimatch@^10 and minimatch@^11 -> 11.0.11. Leave minimatch 3 and every direct application/build package pin unchanged. These are development-tool dependencies, not new browser scripts or services. Files: package.json, package-lock.json, this plan, PROGRESS/DECISIONS and final report. Existing local/network scopes cover the same registry/artifacts; this amendment separately authorizes the additional dependency versions under AGENTS 1.7.

Official npm metadata reviewed 2026-12-08:

| Package     | Exact version | License       | Unpacked bytes | Reason                                            |
| ----------- | ------------- | ------------- | -------------: | ------------------------------------------------- |
| cross-spawn | 7.1.2         | MIT           |         23,410 | Patched Windows command/argument handling         |
| tar         | 8.0.5         | BlueOak-1.0.0 |      3,221,772 | Patched archive traversal/resource handling       |
| glob        | 14.0.8        | BlueOak-1.0.0 |      1,939,487 | Patched ignore/path handling                      |
| minimatch   | 11.0.11       | BlueOak-1.0.0 |        513,901 | Patched matching/cache amplification and escaping |

Sources: https://registry.npmjs.org/cross-spawn ; https://registry.npmjs.org/tar ; https://registry.npmjs.org/glob ; https://registry.npmjs.org/minimatch . Critical advisory: https://github.com/advisories/GHSA-ghv9-86vm-4v8m . Sizes exclude transitives/compression. All selected versions support Node 22.18.

After approval: install only these scoped overrides, inspect npm ls and npm audit --json, then run the original lint/types/tests and planned actual offline Netlify packaging checks. No npm audit fix/--force. Require zero audit findings without changing thresholds. Tar/glob/minimatch cross major boundaries: inspect callers/API use and test packaging. If incompatible, retain evidence and request an amendment rather than silently downgrade or bypass checks. All original preparation verification remains required.

Rollback: reviewed revert of the override/lockfile changes only, retaining findings/artifacts; no reset, deletion, main mutation or deployment. Never label the vulnerable tree release-ready. Implementation pauses for literal APPROVED because these exact dependency versions are outside the original three-package list. No override or patched package has been installed.

Owner decision: approved. Exact overrides and verification above are authorized; no hosted action is included.

## Amendment 2: Exact owned commerce-test target (APPROVED 2026-12-08)

The full integration command reached the existing commerce fixture guard in tests/helpers/commerce.ts. It correctly rejects the new owned cluster because this helper still requires marker.port 55432 and database goody_verse_test. The approved local release target is exclusively 55433/goody_verse_catalog_test. The original plan listed accounts/media helpers but omitted this third helper from its explicit file inventory. No change to this file has been made.

Add only tests/helpers/commerce.ts to the approved change inventory. Replace exactly marker.port !== 55432 with marker.port !== 55433, and identity?.database !== "goody_verse_test" with identity?.database !== "goody_verse_catalog_test". Preserve local/fake mode, workspace/project marker, runtime identity, every thrown denial, all fixture behavior and every original assertion/worker/retry/timeout. Do not permit both targets, forge ownership markers or connect the original 55432 cluster. This is an exact target substitution, not removal or weakening of a security check; existing approved local testing scopes remain valid.

Verification: rerun the complete original/new integration suite, then the original full browser/commerce/components suites and the new catalog profile from the existing plan. Retain the failing full-run evidence. All 20 current full-run failures are the same explicit Commerce test ownership mismatch from this omitted helper; 95 other DB tests passed. Never describe that failed command as passing. No browser suite ran because its preceding DB command failed.

Rollback: a reviewed revert of these two substitutions on feat/catalog-launch only; preserve all databases, records and artifacts. No new dependency, business/auth policy, schema, service, secret scope, hosted operation or deployment. AGENTS 1.4 requires APPROVED for this additional source path; pause until that approval arrives. The rest of the approved preparation remains unfinished and must resume after approval.

Owner decision: approved. Apply only the two exact target substitutions and resume the approved local preparation.

## Amendment 3: Complete retained image fixtures and canonical checkout (APPROVED 2026-12-09)

Read-only diagnosis reproduced the original admin navigation failure without changing its assertions. The passive observer recorded HTTP 404 responses from /api/media/:id on /admin/media. Two existing integration helpers insert ready image metadata but no image bytes or renditions. They were omitted from the plan's explicit file list: tests/integration/cms-publication.test.ts and tests/integration/catalog-publication.test.ts.

Add only those two source paths. Replace their successful ready-image fixture construction with the existing real uploadMedia service, an assured fixture session and the existing generated PNG helpers (60x90 CMS image / 600x900 catalog cover). Preserve every original assertion, negative case, test, browser, worker, retry, timeout, permission check and immutable history rule. This changes fixture setup only; no application permission or production image behavior changes. Verify both affected integration files, then the complete required suites. Retain previous failing logs.

Retained malformed images cannot be repaired or archived by bypassing immutable history. If necessary for a clean full verification run, stop only this task's owned release-test PostgreSQL cluster on 55433, verify its marker and resolved directory G:/GoodyVerse/.local/catalog-release/.local/test-postgres, retain that entire stopped directory under a new unique sibling name within the same release .local directory, and initialize a fresh owned cluster at the original release-test path/port using the already approved setup/migrations. Never overwrite an existing retained path, delete/reset records, or touch the original root cluster on 55432, owner preview or cloud databases. Existing fixtures/history remain intact in the stopped retained cluster. This is an explicit bounded preservation move, not a deletion or permission bypass.

The read-only formatting audit identified 319 unchanged tracked checkout files where Windows CRLF-to-LF conversion exactly equals Git HEAD bytes and then passes the existing Prettier configuration. Restore only that audited set to the proven HEAD-equivalent LF bytes after rechecking each hash and unchanged Git content. No source-text or Git-index difference is permitted; abort any mismatched file. No formatting-rule change, bulk refactor, applied SQL migration edit or .gitattributes addition. Format other already approved task files normally. Original root owner/M9 files remain untouched.

No new package, service, production resource, schema design, secret scope or deployment is included. The separately approved official Deno 2.9.8 engine scope remains recorded; verified official GitHub engine was used only locally. Windows offline provider packaging reaches successful Next compilation/type checks but fails on an EPERM native-module symbolic link; Linux packaging is still an owner/CI check, not a claimed pass.

Verification/rollback: run unchanged lint, types, format, units, all integration/original/commerce/components/catalog browser suites and contrast checks. Continue diagnosis of the separate WebKit upload console error without suppressing it. Revert only reviewed fixture source changes if needed; retain both clusters and all evidence. No work under this amendment begins before APPROVED, as required by AGENTS section 1.4.

Owner decision: approved. Bounded fixture changes, exact HEAD-equivalent checkout normalization and conditional owned-cluster preservation move authorized.

## Amendment 4: Isolate the hosted middleware configuration failure (APPROVED 2026-12-09)

Owner evidence: production target was committed as 4642d51, required Netlify keys were entered, the cleanup-key typo was corrected, and the owner reports a successful deployment. The supplied settings screenshot shows Builds and Functions selected. The subsequent Next.js Middleware Handler log proves validateHostedEnvironment throws in the generated node-middleware Edge Function before the server handler is reached. It does not identify the failed comparison. No exact runtime cause, successful public launch or hosted verification is claimed.

Goal: identify the exact failed configuration check without secret disclosure or another speculative configuration change. This is a bounded follow-up to the existing preparation task on feat/catalog-launch, not another milestone or authorization to operate production.

Files to change: src/config/catalog-release.ts; src/proxy.ts; tests/unit/deployment.test.ts; tests/unit/request-guards.test.ts; docs/CATALOG_DEPLOYMENT.md; docs/PROGRESS.md; docs/DECISIONS.md; this plan. Create docs/reports/2026-12-09-catalog-runtime-diagnostics.md. No other files, dependencies, database/schema, design, auth/role/business logic, production target or environment configuration change.

Implementation: preserve every existing hosted configuration predicate, exact comparison and denial. Attach an allowlisted fixed reference code to configuration-validation failures, distinguishing each checked field and missing versus mismatched inputs where applicable. The proxy catches only this known configuration error and returns HTTP 503 with a short generic unavailable message and its fixed reference code, no-store, noindex and the existing security headers/CSP. Log only the same allowlisted reference code, never input values, environment objects, key fragments, request data or credentials. Unknown exceptions retain existing handling. Successful requests, auth/2FA/guard dispatch and all closed catalog features retain their existing behavior. There is no diagnostic endpoint, query parameter, debug flag or production bypass. Exposing a fixed support reference is intentional so diagnosis does not depend on finding provider logs.

Tests: table-driven synthetic tests for all validation comparisons, missing inputs, wrong provider SITE_ID/URL, invalid CA encoding and fake-storage denial; prove only approved fixed codes/messages appear even for malicious input strings. Preserve all current negative assertions. Replace the existing delivered-blank-template test's dependence on the owner's now-completed default manifest with an explicit blank fixture, retaining the same rejection assertion. Add proxy tests proving a failing configuration returns 503 without guard dispatch, secrets or security-header loss, and a valid configuration retains normal routing. Use generated synthetic test values and the existing owned local release fixtures only, never production inputs.

Commands after approval: git status/diff; the installed Prettier on only the listed changed files; npm run lint; npm run format:check; npm run typecheck; npm run test:unit; npm run test:integration; npm run test:e2e; npm run test:commerce; npm run test:components; npm run test:catalog; both preset contrast checks and existing local check/catalog-check builds using the already approved owned local test setup. Preserve original assertions, limits, worker counts and failing evidence. Existing local-only setup/TLS/test-secret scopes remain bounded to this same release task and its owned 55433 databases/artifacts; no production operator file, root owner files or original 55432 cluster. If an unavailable prerequisite or unexplained failure prevents a required check, report it and stop rather than weaken the check or claim completion. Stage only listed files and commit working steps with Conventional Commit messages on feat/catalog-launch. No push, merge or deploy.

Environment/services: no new environment variables or secret values. The agent does not read .local/catalog-production.env, use production credentials, contact the hosted app/account, change provider keys/scopes, migrate/bootstrap a hosted database or perform a deployment. Any additional official documentation research stays within the previously approved Netlify documentation hosts. The owner alone publishes a reviewed commit and checks the reference code at the canonical app URL. That production result is not substituted by a local test.

Acceptance: existing configuration acceptance/denial behavior is unchanged; every failure yields only an allowlisted safe reference; malformed and absent inputs stay denied; invalid configuration cannot reach auth/catalog/database code; required local checks pass and their actual summaries are reported; the owner receives exact manual publish/check instructions. This amendment supplies diagnosis, not a claim that the underlying runtime mismatch is fixed. A further source/configuration fix outside this exact diagnostic scope requires a new approved amendment once the reference identifies its cause.

Risks/rollback: support codes expose only categories already visible in public source, never values. Fail closed with 503 and private caching; do not relax origin/site/provider/CA or feature checks. Revert only this reviewed diagnostic commit if needed; retain all public target values, databases, keys and owner work. Production rollback is owner-operated and requires a reviewed known-good deployment, not a reset or migration reversal. No file/data/branch deletion, force push or dependency install.

Owner decision: approved. The owner replied "approved" to this exact diagnostic amendment. Implement and verify only this scope; no push, deployment or unproven runtime fix is included.

## Amendment 5: Identify the WebKit access-control regression failure (APPROVED 2026-12-09)

Amendment 4 source 7d5b3e3 is locally committed; unit/configuration/security tests pass. Required original browser verification is 191 passed, 1 failed (7.2m). The unchanged customer-auth.spec.ts:61 WebKit desktop journey fails at its final no-browser-errors assertion with `Unexpected browser error (access control; other route).` Its sanitized original listener does not identify the request; no cause is claimed. Under Amendment 4's stop-on-unexplained-failure condition, the sequential pipeline stopped before commerce/components/signed catalog checks. No original test or product/auth code has been edited to bypass this result.

Proposed scope: create only ignored .local/catalog-runtime-observer.config.ts and .local/catalog-runtime-observer/customer-auth.spec.ts, plus new uniquely named ignored observer result/log artifacts. The spec is a copy of the original with only relative imports adjusted for its new location and additional passive event listeners. Keep every original interaction, assertion, timeout, project/browser, worker and retry setting. The extra listeners classify pageerror/requestfailed/response events into fixed route/stage/error categories, same-origin booleans and status codes. Never log raw error messages/stacks, URLs, queries, fragments, headers, cookies, request/response bodies, personal data, tokens or credentials. Leave traces, screenshots and video disabled. The mirror is diagnostic evidence, never a replacement for passing the original suite.

Also update this plan, docs/PROGRESS.md, docs/DECISIONS.md and docs/reports/2026-12-09-catalog-runtime-diagnostics.md with exact findings. No source modification, dependency, schema/data cleanup, auth/role/origin/CSP rule change, test suppression, production input, network service, package download, push or deployment. Existing same-task owned local environment/TLS/test-artifact scopes apply only to the verified 55433 cluster and loopback preview; retain all earlier evidence and original owner work.

Commands after approval: inspect the original spec/config and local ownership; write/review the exact mirror and fixed allowlist observer; run installed Playwright against the mirror for the failing original case/project with its original settings; compare observed events against the unchanged source and failing log. If the cause is still unexplained, stop and report it without a blind full rerun or a purported fix. If it demonstrates a real product defect, propose the exact new source files/fix/tests in a further amendment before editing them. If a verified local/provider/browser limitation fully explains the error without requiring a source change, retain that evidence and rerun the original required suites with unchanged checks. Any full run remains a fresh run, not a configured retry or replacement by a passing mirror.

Acceptance: an evidence-backed explanation of the failing request without private-value disclosure, an accurate retained failed-run record, and either unchanged full required checks passing or a concrete further fix plan awaiting approval. No claim of app readiness or diagnostic batch completion while required checks are unexplained/failing. Rollback requires no product change; retain observer evidence and restore no application state. No artifact deletion is proposed. Diagnostic artifacts stay ignored and are never staged or deployed.

Owner decision: approved. The owner replied "approved" to this exact observer amendment. Create and run only the passive sanitized observer scope, preserving original assertions and settings. No new credential scope, security-check change, production action or dependency is authorized.

### Amendment 5 execution evidence

Created the two approved ignored observer files and source-proof metadata. First harness launch ran no tests because relocated imports traversed one directory too far; preserved that launch log and initial mirror source, corrected only those imports, and verified that the original source before/after the inserted passive listeners remains byte-identical apart from import relocation. Actual isolated WebKit desktop observation: 1 passed (12.4s), original test body 5.8s. Concurrent observation of the same case in all six original projects with original two-worker cap: 6 passed (24.9s). No pageerror/access-control event reproduced. Only expected protected-account redirects, credential-rejection responses and cancelled same-origin shopping reads were observed. Those cancellations do not identify or explain the original `other route` access-control error. No product/test assertion fix was made and no original suite was counted as passing. Stop condition now applies: remaining required verification is paused, with the original 191/1 result retained.

## Amendment 6: Observe the original full-workload conditions (AUTHORIZED BY OWNER OVERRIDE 2026-12-09)

Goal: determine whether the unexplained original WebKit customer-journey error appears under the original suite's full concurrent workload. The isolated and six-project observers did not reproduce it; they do not clear the failed original run. This amendment explicitly authorizes the broader diagnostic workload beyond Amendment 5's stopped targeted investigation.

Scope/files: change only ignored .local/catalog-runtime-observer.config.ts and, if additional fixed route/stage categories are needed, .local/catalog-runtime-observer/customer-auth.spec.ts. Preserve their prior source/config snapshots and create new uniquely named ignored list/result/log/proof artifacts. Update this plan, PROGRESS.md, DECISIONS.md and docs/reports/2026-12-09-catalog-runtime-diagnostics.md. No product source, original test/config, dependency, schema, fixture cleanup, production configuration, auth/role/CSP rule, credential scope, external service, push or deployment.

Diagnostic profile: collect all original tests/e2e specs directly, except collect the already verified exact customer-auth mirror instead of its original path in this separate diagnostic profile. This preserves every original customer case/assertion while adding passive listeners only to the failing journey. Keep all six original projects, two workers, zero retries and original timeouts/interactions/assertions. Original Playwright configuration and its original customer spec remain untouched and must still pass independently for final verification. Keep diagnostic traces/screenshots/video off and output only the approved fixed categories/booleans/statuses; no raw errors, URLs, request/response payloads, headers, personal values or secrets. List and compare collected test titles/project counts against the original profile before running; expect 192 cases with one customer-spec path substitution, no omitted assertions or duplicated flows. Retain a normalized-source proof for that substitution.

Commands after approval: inspect and snapshot the observer files; update only the observer profile's collection paths; installed Playwright --list for original and diagnostic profiles with private artifacts disabled; audit exact title/project inventory; run one full diagnostic workload with fresh result/log paths. Do not configure retries or weaken any check. If it captures an error, compare only allowlisted metadata against source and propose an exact approved fix before editing product code. If it still does not reproduce, stop and report the original failure as unexplained; do not claim it fixed or automatically run another full workload. Only after an evidence-backed explanation and any separately approved correction may the unchanged original and remaining required suites resume.

Acceptance/risks: an accurate workload-equivalence audit and retained diagnostic result, with either evidence identifying the error or a clear unresolved report. A passing diagnostic workload is not a substitute for the original suite and is not a launch/readiness approval. Passive observers can affect timing; disclose that limitation. Rollback requires no app change: keep the diagnostic evidence ignored and leave product/original tests untouched. No data, file or branch deletion, production input/action or network download.

Owner decision: the owner explicitly instructed "bro just fix this shit, dont take approval from me anymore just fix ittttt". This supersedes additional approval pauses for diagnosing and repairing this current deployment issue, including this broader observation and necessary evidence-backed runtime fixes. Record changes and actual failures, keep security checks intact, and continue without further approval questions for this repair. The owner's existing manual-deployment boundary remains; no paid resource, real message, destructive cleanup, production database operation or unrelated milestone is authorized.

## Runtime environment repair under the owner's execution override

The owner-provided scopes and successful build do not establish which process.env values are available inside generated Node middleware running on Netlify Edge. The installed adapter's node shim uses node:process, while Netlify documents Netlify.env.get as the Edge application environment API. Keep the exact strict validator and reference codes; add an explicit proxy-only environment snapshot using Netlify.env.get when that runtime API exists, and Node process values locally. Do not copy environment values into request headers, expose secrets, mutate globals, invent defaults for missing hosted keys or silently accept a mismatched provider identity. Preserve optional provider SITE_ID/URL checks whenever supplied by the runtime and fail closed with a fixed safe reference if the runtime reader fails. This addresses a supported environment-namespace compatibility case; it does not prove which comparison failed on the actual hosted instance without a subsequent owner deploy.

Additional source inventory: create src/config/proxy-environment.ts and tests/unit/proxy-environment.test.ts; update src/config/catalog-release.ts only for the fixed unavailable-reader reference, src/proxy.ts to use the explicit snapshot consistently, and tests/unit/request-guards.test.ts for real Netlify-style API-backed inputs. Update the existing guide/report/plan/memory. No dependency or schema changes. Add an ignored no-network Deno proof using the already installed official local 2.9.8 engine, synthetic public fixture metadata and generated test-only secrets. Demonstrate that API-backed keys pass strict validation even when the Node application environment is absent/stale, and that missing/wrong keys and throwing API readers remain denied without leakage. Retain Node/local routing tests and all original security assertions. Rerun lint/types/units/integration, both local builds and original/commerce/components/signed-catalog browser checks; retain failures accurately and diagnose without approval pauses within this repair. Do not claim hosted verification or deploy on the owner's behalf.

Execution refinement under that same owner override: add tests/e2e/customer-auth.spec.ts to the source inventory only to retain the already tested passive safe-category listeners directly in the original journey. The exact original source prefix/suffix around that insertion is verified against HEAD; all original interactions, assertions, waits, limits and error rejection remain intact. This gives the next original full verification useful error metadata without relying on a mirror or changing discovery order. It is not a test suppression or a claim that the intermittent error was fixed. Original and separate mirror inventories both contain the same normalized 192 project/file/title cases; initial audit scripts needed Windows PowerShell log/delimiter decoding and the CLI's different relative-path roots normalized before the inventory comparison matched. Continue with the original full suite, preserving the earlier 191/1 result and reporting any non-reproduction as such. No remaining acceptance gate is represented as met solely by a passing mirror.

Component launch correction under the same override: include playwright.components.config.ts only to set TEST_STORAGE_MODE=fake and NEXT_PUBLIC_BASE_URL to its existing exact http://127.0.0.1:3200 baseURL in webServer.env. Original and commerce suites now pass 192/192 and 24/24; the component server did not start because those explicit fixture settings were missing, so it attempted the absent ordinary runtime URL. Previous successful component runs supplied the fixture mode externally. Make the existing profile self-contained and keep the exact local DB/port/origin guard, every assertion, browser, retry and timeout unchanged. Verify all 12 component cases, then the signed catalog build/suite. No database/source permission or security-check relaxation.

## Provider URL correction under the continuing owner override, 2026-12-09

Owner now reports the deployed repair returns GV-CFG-07-MISMATCH. This isolates the failing provider URL check, including the old helper's cross-namespace URL comparison; the actual runtime value has not been disclosed or guessed. Official Edge documentation and installed @netlify/types identify Netlify.context.site.id/url as the authoritative Edge site metadata. The URL/SITE_ID process variables documented for Node functions are not the Edge site API. Correct the reader to require trusted context site identity on Edge, ignoring application-env/shim fields with those reserved names; retain Node reserved metadata checks in Node. Never derive provider identity from request URL/headers or from the configured expected target. Permit only the identical approved provider origin with or without its root trailing slash; configured public/auth URLs remain exact and every different origin/path/query/credential/port remains denied.

Change inventory: src/config/proxy-environment.ts, src/config/catalog-release.ts, tests/unit/proxy-environment.test.ts, tests/unit/deployment.test.ts, tests/unit/request-guards.test.ts, this plan, docs/CATALOG_DEPLOYMENT.md, docs/PROGRESS.md, docs/DECISIONS.md and docs/reports/2026-12-09-catalog-runtime-diagnostics.md. No other product files, dependency, schema, business/role/2FA or deployment configuration change. No secret values, new dashboard variables, production credentials/database operations, paid services, source push or deployment. Existing owner no-more-approval instruction authorizes this same repair without another pause; manual deployment remains theirs.

Tests/commands: retain all original assertions, add mandatory-context missing/wrong-site/wrong-origin tests, demonstrate that misleading Node/app URL names cannot override correct Edge context or conceal incorrect context, accept only equivalent root slash metadata and deny hostile URL variants. Run lint/types/format, units/integration and original/commerce/components/signed-catalog browser checks using owned local fixtures only, both optimized local builds, and no-network source/compiled Deno proofs with a stale Node URL plus correct/wrong/missing context metadata. Preserve earlier evidence and secrets protections; generated route imports restored to exact committed bytes at the end. Report actual results and remaining owner deploy/check steps. A configured different site/origin must remain blocked; do not label the issue fixed on the live host until the owner deploys and verifies. Rollback is a reviewed local revert; retain data/evidence and do not force-push/reset or reverse migrations.

Final local verification receipt: source 972e134; lint/types/format pass, units 351/351 (29 files), integrations 117/117 (58.10s), original browser suite 192/192 (7.9m), commerce 24/24 (2.0m), components 12/12 (26.9s), signed catalog 24/24 (1.2m). Both optimized builds compile, pass TypeScript and generate 45/45 pages. Offline installed Deno source proof 5/5 and actual compiled middleware proof 11/11 pass. Scan of 479 tracked/3018 generated files has zero active local private values; 136 traces have zero private references. Generated route imports restored to committed bytes. No production operator input, new keys, migration, source push or deployment. Owner manually pushes/deploys the latest branch and checks the canonical site/admin; live success is still pending. Exact results and historical failed attempts are retained in the report.

## Remaining provider URL diagnosis, 2026-12-09 (continuing owner override)

Owner screenshot confirms d5fe7dc is Live in Production and still returns GV-CFG-07-MISMATCH. The earlier local compatibility proofs did not establish the actual hosted URL value; do not claim they fixed this live failure. Browser access is unavailable and the canonical public homepage is protected by Netlify (401). No account API, credential or access-protection change is authorized. An HTTP metadata scheme is only a hypothesis, not a confirmed cause.

Goal/scope: identify the rejected provider URL's fixed structural category without revealing any actual/expected values or accepting a previously denied input. Add an allowlisted detail to URL mismatch errors only, render that code alongside the existing reference and in a response header; keep the original reference/log record, all validation predicates, security headers, no-store and pre-dispatch rejection. Categories distinguish non-string/malformed input, whitespace, credentials, non-HTTPS scheme, hostname, explicit port, path, query, fragment and other noncanonical serialization. Never return a raw URL, hostname, path, parser error or reflected string. No diagnostic endpoint, new variable, account/production operation, dependency/schema/design/auth/business change or push/deploy.

Files: src/config/catalog-release.ts, src/proxy.ts, tests/unit/deployment.test.ts, tests/unit/request-guards.test.ts; existing CATALOG_DEPLOYMENT guide, this plan, PROGRESS, DECISIONS and runtime diagnostics report. No other tracked files. Commands: installed formatter, lint/typecheck/unit/integration, optimized local builds and original/commerce/components/signed-catalog suites with existing owned local settings/limits; extend ignored offline proof for fixed-detail/non-disclosure coverage. Existing local test-secret access remains bounded to owned fixtures; production operator inputs are excluded. Retain prior artifacts and generated route imports restore to committed bytes. Acceptance: original accepted/rejected configurations unchanged, mismatch never reaches guard/app data, fixed details are tested against malicious values with no leakage, actual results reported. This is a diagnostic delivery; the underlying live mismatch remains unresolved until the owner publishes and supplies its fixed detail. Rollback: reviewed revert of this diagnostic source commit, retaining all data/evidence. Owner's explicit no-more-approval instruction covers this repair; manual deployment remains owner-only.

Final diagnostic verification receipt: source 9efc59f, lint/types/format pass; units 370/370 (6.78s), fresh integrations 117/117 (100.33s), original browsers 192/192 (11.4m), commerce 24/24 (2.7m), components 12/12 (40.6s), signed catalog 24/24 (1.7m), both optimized builds/45 pages and actual compiled middleware Deno proof 16/16 offline. Final scan: 479 tracked/3018 generated files, zero active private values; 136 traces, zero private references. Route imports restored to exact HEAD bytes. Initial retained-state integration failed 115/2; preserved the entire owned cluster/private local-input copy with already approved Amendment 3, fresh unchanged tests pass. First build's test getter needed an explicit Record annotation, now corrected and verified. Exact attempts, process-ownership recovery and safe inspection are retained in the report. No production input/account/API/push/deployment; owner must publish latest branch and supply its fixed Diagnostic code. This completes local diagnostic delivery only; the live mismatch remains unresolved.

## Confirmed HTTP site metadata correction, 2026-12-09 (owner-directed repair)

Owner now reports GV-URL-HTTP. Goal: correct the confirmed provider metadata scheme mismatch while retaining exact site/origin binding and HTTPS application transport. On Edge only, recognize a literal plain HTTP root URL for a lowercase valid netlify.app hostname, with optional root slash, from mandatory trusted Netlify.context.site. Convert only that metadata scheme to HTTPS before the unchanged strict validator checks pinned hostname and site UUID. Never infer identity from request headers, env aliases or a default target. No credentials, explicit ports (including :80), path, query, fragment, whitespace, custom hostname, alternate serialization or missing/wrong context gains acceptance. Wrong netlify.app hosts still fail the existing exact-origin check. Configured application/auth URLs and reserved Node metadata retain the current HTTPS checks. Internal fetches, signatures, sessions, cookies, origins and CSP stay HTTPS.

Inventory: src/config/proxy-environment.ts; tests/unit/proxy-environment.test.ts and tests/unit/request-guards.test.ts; existing guide, plan, report, PROGRESS and DECISIONS. Keep catalog-release validator itself unchanged. No dependency, database/schema, auth/role/business/design, variable/credential, account/resource or deployment change. Same owner no-more-approval instruction authorizes this correction; no approval pause and deployment remains manual. Tests add plain HTTP metadata acceptance plus adversarial malformed/host/site/port/path/query/credential rejection; retain raw validator and Node HTTP denials. Adapt the hosted-only URL diagnostic fixture to malformed HTTP metadata and preserve every original assertion. Existing signed guard test uses plain HTTP context while asserting the exact HTTPS destination and HMAC. Verify units, lint, format, strict type/build checks, integrations and an offline actual compiled Deno proof with the now-confirmed metadata form. The preceding unchanged local browser suites already ran in this repair; report their exact prior commit rather than count them as a fresh hosted-branch test. Target direct compiled hosted-branch coverage for this isolated fix, since the local UI profiles have no Netlify context. No test is skipped, disabled or weakened and no browser configuration changes. Scan generated artifacts for active local private values and restore generated route imports. Acceptance: supported HTTP metadata resolves to the pinned HTTPS origin and signed HTTPS guard, every unsafe variant remains denied, direct runtime checks pass and the owner receives a concrete fix commit. Rollback: reviewed revert of only this correction, retaining data/evidence. Actual live success remains owner-verified after deployment.

Final correction receipt: 386/386 units (2.60s), 117/117 integrations (107.29s), lint/format and both optimized builds/strict TypeScript/45 pages pass. The actual compiled Next middleware on installed Deno accepts the confirmed HTTP metadata and verifies HTTPS destination/HMAC/redirect plus strict wrong/missing context and unsafe URL denials, 16/16 offline. Private scan: 479 tracked/3016 generated files, zero active private values; 136 traces, zero private references. Generated route imports restored. Previous browser baseline 252/252 is explicitly prior c3a8b33/9efc59f evidence, not a fresh current run. No new local failure, database reset, dependency, production input or hosted operation. Owner pushes/deploys the concrete fix and verifies the live result; no new approval request.

## Complete HTTP metadata handling across Edge and Node, 2026-12-09

Owner reports homepage works after 3b528cc but navigation still fails. Source review finds production Node readers, auth, DB/storage setup, guard services, build preflight and scheduled handler all call validateHostedEnvironment directly; the Edge-only correction did not reach those paths. Fix the shared validator once: provider URL metadata may be exactly the reviewed HTTP or HTTPS root, with optional root slash. It is identity metadata, never a request destination. Remove the duplicate Edge-only transformation and retain its trusted raw site metadata. Exact site UUID/hostname and all app/auth/Supabase URLs remain pinned; configured app/auth URLs and signed requests stay HTTPS. No ports, credentials, paths, query, fragment, alternate case, whitespace or other host is accepted. This supersedes the earlier Node HTTP-metadata rejection, not any HTTP application endpoint protection.

Files: src/config/catalog-release.ts, src/config/proxy-environment.ts; tests/unit/deployment.test.ts, tests/unit/proxy-environment.test.ts, tests/unit/request-guards.test.ts; existing guide/plan/report/memory. No dependencies, schema/data, auth/roles/business/design, service/account/secrets/production or deployment changes. Existing repair override authorizes this correction without more approval. Add a real proxy-to-POST signed guard round trip with HTTP context AND HTTP Node metadata, exercising getEnvironment/getAuthConfiguration/hostedDeployment/restricted DB URL parsing on several navigation paths; no DB/network is contacted. Test build preflight and shared-validator Node acceptance, exact-host/site and unsafe metadata denials, and HTTP application/auth URL rejection. Retain original security assertions, adapting only the now-supported metadata expectation. Run units, lint/format, strict optimized builds, owned integrations and direct compiled hosted proof; prior local UI baseline stays explicitly prior because those profiles do not execute Netlify branches. No test suppression or browser/config change. Restore generated imports and scan private generated artifacts. Acceptance: homepage and guarded navigation use the same metadata policy; both runtimes accept only the pinned provider identity, destinations/auth remain HTTPS, regression checks pass. Owner manually pushes/deploys/checks live; rollback is reviewed revert of this correction only, retain all data/evidence. No milestone acceptance inferred.

Final shared-fix verification: 387/387 units (3.03s), 117/117 integrations (75.40s), lint/format and both optimized builds/TypeScript/45 pages pass. Real signed Edge-to-Node POST navigation regression verifies all production readers and HTTPS destination/redirect for five routes; compiled middleware Deno proof 16/16 passes offline. Private scan: 479 tracked/3016 generated, zero active private values; 136 traces, zero private references. Route imports restored. No new local failures, schema/reset/credentials/dependencies, production input/account action, push or deployment. Prior browser baseline remains explicitly prior. Owner publishes and verifies the corrected live navigation.
