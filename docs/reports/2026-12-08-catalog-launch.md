# Report: Manual catalog deployment preparation (verification in progress)

**Plan:** docs/plans/2026-12-08-catalog-launch.md
**Branch:** feat/catalog-launch, isolated G:/GoodyVerse/.local/catalog-release
**Date:** 2026-12-09 (Asia/Dhaka)

## 1. What was done

Prepared a catalog-only Next.js app for owner-operated Netlify hosting with a separate Supabase production database and private image storage. The app and backend run together. Admins retain guarded product/media/catalog/CMS draft, preview and publication flows; public visitors browse published records. Customer accounts, carts, checkout, payments and messaging remain closed for this launch.

The owner has not deployed this release. Production target fields are deliberately blank, no production credentials were read, and no hosted setup, migration, bootstrap, Git push or OS task registration was performed. Local preparation is not yet complete while the checks below remain pending.

## 2. Files changed

- Runtime/configuration: Netlify build and request boundary, portable proxy with signed Node guard, strict production target/TLS/database validation and closed-feature configuration. Local secrets/test/recovery files are excluded from server tracing.
- Private media: additive upload-intent migration, admin prepare/complete endpoints, direct signed quarantine upload, bounded image validation/re-encoding, private processed-image streaming and disabled-by-default narrow scheduled cleanup.
- Admin/catalog: catalog-mode menu availability and native category card navigation with existing content and styling. No theme tokens or fonts changed.
- Owner tools: explicit-target production setup/migrations/one-time admin bootstrap, canonical migration bundle, encrypted DB/image backup, non-overwriting fresh-local restore and scheduler dry run.
- Verification/docs: owned database guards and complete image fixtures, security/recovery/catalog tests, independent Linux CI jobs, public blank environment/target templates and docs/CATALOG_DEPLOYMENT.md.

Prepared plan commit: 8085dab. Main locally verified code checkpoint: 87552d8. A later in-scope 404 nonce preservation correction is undergoing verification. No push.

## 3. Deviations from the plan

Approved Amendment 1 pins patched development-tool transitives; direct app package versions are unchanged. Approved Amendment 2 changes only the commerce helper's exact owned test target. Approved Amendment 3 adds two omitted integration fixture files, complete real-image setup, non-destructive retention of the owned release-test cluster and exact HEAD-equivalent LF checkout normalization. The existing approved media integration file also now gives its deliberately pending image actual re-encoded bytes before its original status-transition assertion.

All old logs and fixture history are preserved. The original root workspace/owner preview/55432 database are separate. No assertion, timeout, retry, browser project, lint rule, permission or security check was disabled or weakened.

## 4. Test results (not final)

- Lint and strict type-check: pass (catalog-lint-amendment3.log / catalog-types-amendment3.log).
- Formatting: All matched files use Prettier code style! (catalog-format-amendment3-pass2.log).
- Unit: Tests 303 passed (303), 28 files (catalog-unit-final3.log).
- Integration after all image fixture corrections: Test Files 19 passed (19); Tests 117 passed (117), 65.08s (catalog-integration-final2.log).
- Both palettes: charcoal 37/37 and paper-pine 37/37 contrast pairs passed (catalog-contrast-amendment3.log).
- Next check-profile optimized build: compiled successfully; strict TypeScript completed; 45 pages generated (catalog-original-build-amendment3.log).
- Prior original browser run: 191 passed / 1 failed (8.8m), from the retained byte-less pending image. That cluster is preserved intact. On the next fresh cluster all 117 DB tests passed; browser verification was deliberately interrupted to rebuild after a diagnosed 404 nonce-forwarding defect. Added a regression test and preserved the security policy/nonce on the rendered rewrite. The interrupted run is not counted as a complete pass; all original suites will run again against the corrected build.
- Commerce/components/full catalog profile: pending. Earlier new catalog Chromium profile 4/4 passed, including exact 10 MB image publication in both themes; that does not replace the full profile.
- Privacy/integrity: 17/17 original protected hashes unchanged; 476 maintained files scanned, zero configured private values; 68 current build trace manifests include zero local/env/test artifacts.
- Windows offline Netlify build: Next compilation and strict types succeed, then native-module symbolic-link creation fails with EPERM. No platform setting or packaging check was bypassed. Linux packaging is prepared in CI and has not run locally; owner must require it before publication.
- Earlier failing browser/diagnostic runs remain retained and are not reported as passing. The separate WebKit upload transport console error is not claimed resolved.

## 5. How the owner checks it by hand

Follow docs/CATALOG_DEPLOYMENT.md in order from the release worktree. It contains exact commands for creating the production target manifest/private operator file, verified database setup, seven migrations, one-time admin bootstrap and production-only Netlify variables. Do not deploy the unfinished original G:/GoodyVerse workspace.

After your own deployment, use the canonical origin you entered in deploy/catalog-target.json. Check /, /shop, /search, /category and /collections. Visit /admin, complete password and authenticator enrollment, then add real categories/authors/products/images and priced variants through the admin forms. Save and preview before publishing; verify a guest sees only published content, including updates without redeploy. Check real uploads above 4.5 MB and within 10 MB, 360px/desktop/keyboard/reduced motion, private media, denied guest/admin actions and closed shopping routes. Do not publish technical fixtures.

Check the Linux CI jobs and Netlify build before sharing the URL. Keep quarantine cleanup disabled until the documented provider-only invocation/security checks pass. Run your manual encrypted backup/recovery drill before registering any backup schedule.

## 6. Known issues and shortcuts

Preparation remains unfinished while verification is pending. Windows packaging cannot prove Linux native/provider compatibility. Actual free-plan availability, host limits, trusted-IP/guard behavior, private Storage permissions, cold starts and real-host upload/2FA/publication are owner checks; no live-host success is inferred from local tests. The database/image backup is bounded to 256 MiB encoded payload and an optional PC-based daily schedule requires that PC/current-user session to be available. Initial noindex remains; SEO and commerce are separate later work.

## 7. Proposed next step

Finish the existing local verification and commits, update this report with actual final results, then request ACCEPTED for preparation only. Owner then follows the manual guide; no agent deployment or full-roadmap acceptance is implied.

## 8. Docs updated

PROGRESS.md, DECISIONS.md, CATALOG_DEPLOYMENT.md, START-HERE.md, architecture/integrations/security/CMS/admin/local setup/owner input notes and the parent admin plan/report. Production blanks and remaining Linux/host checks stay explicit.

## Admin/publishing/branding verification

New Chromium catalog checks exercised real guarded Create/Upload/Save/Preview/Publish/Republish/Archive in both themes. Full six-project catalog verification remains pending. Unit/DB tests cover negative permissions, current 2FA/session ownership, image intent replay/expiry/reconciliation, private processed reads, bounded cleanup and audit/history retention. Public records update through admin publication, never mandatory SQL/CSV. No theme token, font or merchant content was changed.
