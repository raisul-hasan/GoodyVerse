# Report: Manual catalog deployment preparation

**Plan:** docs/plans/2026-12-08-catalog-launch.md
**Branch:** feat/catalog-launch
**Worktree:** G:/GoodyVerse/.local/catalog-release
**Date:** 2026-12-09 (Asia/Dhaka)
**Status:** Local preparation complete; owner ACCEPTED pending. Linux packaging and live hosting checks remain owner-operated prerequisites, not verified results.

## 1. What was done

Prepared the catalog-only app for your manual Netlify + separate Supabase deployment. The Next.js frontend and backend run together; PostgreSQL stores content and private Storage holds images. Admins can manage products, variants, stock, pictures, authors, categories, collections, homepage content, menus, contact settings, banners and pages through the guarded draft/preview/publish workflow. Public visitors see published records and images without redeployment. Shopping, customer accounts, checkout, payments, coupons, gifts and live messaging remain closed for this launch.

The release validates the exact production site/project/origin, restricted database identity, verified TLS, private storage and independent security keys. Middleware delegates native/database guards to a signed Node endpoint; provider IP proofs do not trust incoming forwarding headers. Large images upload directly to private quarantine, then receive fresh admin/2FA validation and server-side re-encoding. Processed reads retain current publication checks. Narrow cleanup is disabled by default.

The manual guide includes owner-only setup, seven canonical migrations, one-time admin bootstrap, production-only variables, first real product entry, encrypted database/image backup, fresh local recovery, scheduler dry run and rollback. No production resources, credentials, migration, bootstrap, Git push, deployment, real message or OS task registration was performed by the agent.

## 2. Files changed

- Hosting/runtime: netlify.toml, deployment manifest, Next/TypeScript/environment/database configuration, portable proxy, Node guard and Netlify request-boundary/scheduled relay files.
- Catalog/media: the additive upload-intent model/migration, private prepare/complete/staging endpoints, upload helper/providers, private media streaming, catalog-mode admin navigation and category card native links. No theme tokens/fonts changed.
- Operator tools: scripts for release preflight/build, explicitly confirmed production setup/migration/bootstrap, canonical migration bundles, encrypted backup/restore and optional owner-run scheduling.
- Verification: strict owned test target/fixture corrections, unit/integration/catalog browser coverage and independent Linux CI profiles. Existing original/commerce/component specs and their browser configurations are unchanged.
- Documentation: CATALOG_DEPLOYMENT.md, LOCAL_SETUP.md, START-HERE.md, architecture/integration/security/CMS/admin/owner-input notes, plan, parent admin plan/report and PROGRESS/DECISIONS.

Code checkpoints: 87552d8 (main preparation), 1be3639 (404 nonce preservation), 3d998b6 (exact component test profile), 6ab07f2 (final guest/public-image coverage). Documentation/verification commits complete the branch; use its latest reviewed HEAD, not the unfinished root workspace.

## 3. Deviations from the plan

- APPROVED Amendment 1: exact patched development-tool overrides; no direct app package upgrades. Final npm audit reports zero vulnerabilities.
- APPROVED Amendment 2: commerce helper's exact owned 55433/catalog-test target substitution, retaining all denials.
- APPROVED Amendment 3: two omitted publication fixture files now create real images through uploadMedia; the already listed media integration fixture also gives its deliberately pending image real bytes. Existing status/history assertions stay intact. Two prior owned release-test clusters and their private inputs were retained intact before fresh verification; no data was deleted. The original root 55432 cluster was untouched.
- Exact HEAD-equivalent LF restoration for 317 unchanged files; the two approved edited fixtures were formatted separately. No source text, formatter rule or Git content change resulted from checkout repair.
- In-scope corrections: preserve the security nonce/policy on rendered 404 rewrites; keep component development at the exact loopback origin on the owned test DB. New negative tests still reject production, remote origins and wrong database identities.
- New catalog tests now use a separate signed-out visitor, preserving every assertion and adding explicit public image loading. Non-asserting screenshots are retained separately: installed Playwright's WebKit screenshot helper injects a nonce-less `body {}` style, correctly rejected by CSP. No CSP relaxation, bypassCSP, ignored console error, retry, timeout increase, skipped test or original assertion change was used.

## 4. Actual verification results

```text
lint=0 types=0 format=0
All matched files use Prettier code style!

Unit:        Test Files 28 passed (28); Tests 304 passed (304)
Integration: Test Files 19 passed (19); Tests 117 passed (117), 65.08s
Original E2E: 192 passed (8.6m)
Commerce E2E: 24 passed (2.1m)
Components:   12 passed (29.3s)
Catalog E2E:  24 passed (1.3m)

charcoal:   37/37 contrast pairs passed.
paper-pine: 37/37 contrast pairs passed.
npm audit: critical 0, high 0, moderate 0, low 0, info 0, total 0
```

Final logs, retained privately under this worktree's .local: catalog-lint-final6.log, catalog-types-final6.log, catalog-format-final6.log, catalog-unit-final4.log, catalog-integration-final2.log, catalog-original-e2e-final3.log, catalog-commerce-final3.log, catalog-components-final4.log, catalog-signed-e2e-final6.log and catalog-contrast-amendment3.log. Source comparison against eb689cd confirms no changes to original browser specs/configurations; only the new catalog spec was added in those test directories.

Both optimized check and signed-catalog builds passed compilation and strict TypeScript. Signed build: compiled successfully in 4.6s, TypeScript 14.2s, 45/45 static pages generated. Prisma validates/generates; seven reviewed migrations and exactly 50 application tables/RLS are verified only on owned local fixtures. The recovery integration applies the canonical bundle, proves first-admin setup happens once without granting completed 2FA, exports a real encrypted dump/image payload and restores it into a new uniquely named local database with matching security/history/password/image fingerprints. Scheduler execution was dry run only: no task registered.

A real Chromium 404 check found 3 inline scripts, all 3 with the matching nonce, and zero policy violations. Twelve technical screenshots cover both palettes in all six browser/viewport projects; charcoal at 360px and Paper & Pine on desktop were visually reviewed. These are isolated technical fixtures, never production merchandise.

Earlier failures remain retained: original browser 190/2 and 191/1 runs; the intentionally interrupted rebuild attempt; initial component startup timeout; new catalog 16/8 navigation/screenshot failures and 20/4 screenshot-CSP failures; passive diagnostic logs, including one invalid UTF-8-copy attempt. They are not counted as passing. The final complete commands above pass. An earlier intermittent WebKit upload transport error did not recur in the final original run; no claim of a general browser/framework fix is made.

**Provider packaging remains unverified:** the account-free offline Windows Netlify adapter build passed Next compilation/types but failed native-addon symbolic-link creation with EPERM. No Windows setting or packaging/security check was bypassed. Linux is unavailable in this environment; all required Linux CI jobs are prepared but unrun. Require those jobs to pass before your deployment. This limitation is explicitly allowed by the plan's local-preparation/owner-operated verification boundary.

Final integrity counts (477 maintained files, 1499 server artifacts, 68 trace manifests) are retained in .local/catalog-final-integrity.json: all 17 protected original-workspace hashes match; maintained source and current generated server artifacts contain no configured private values; current catalog trace manifests exclude local, environment and test artifacts. The final scan reports counts only, never private values.

## 5. How you can check it by hand

1. Open PowerShell in G:/GoodyVerse/.local/catalog-release. Confirm `git branch --show-current` is feat/catalog-launch. Use docs/CATALOG_DEPLOYMENT.md in order. Do not deploy/stage the original G:/GoodyVerse workspace with unfinished M9 changes.
2. Create your own Free Netlify target and separate Singapore Supabase production project. Enter their real public identifiers in deploy/catalog-target.json; its blank template deliberately fails production preflight. Generate/fill the private operator file locally, without sharing it or uploading it wholesale.
3. Run the guide's explicitly confirmed setup, migration and one-time admin bootstrap commands yourself. Configure Production-only Netlify variables; keep development/test/operator/backup credentials out of hosting and previews. Push the reviewed release branch yourself and require the Linux checks to pass before deployment.
4. After your deployment, open its exact manifest origin with paths /, /shop, /search, /category and /collections. Visit /admin, complete password and authenticator enrollment, then enter real categories/authors/products/prices/stock/photos through admin forms. Check a real image above 4.5 MB and at most 10 MB.
5. Save/preview/publish a product. A separate guest must see its real image and metadata at /product/<your-published-slug>. Save a private revision: public content stays unchanged until republished. Check 360px, desktop, keyboard and reduced motion, then enter real homepage/menu/contact/page content.
6. Perform the guide's host security/cold-start checks, encrypted backup/recovery drill and private-storage checks before customer launch. Keep cleanup off until provider-only invocation is verified. Customer/cart/checkout/operations routes must remain closed.

For an optional local technical preview, use the matching signed-catalog commands in docs/LOCAL_SETUP.md, then npm run preview:https and https://127.0.0.1:3100/shop. It displays technical fixtures. It does not reuse/reset the owner's existing development sign-in. The original owner preview remains https://127.0.0.1:3000.

## 6. Known issues and shortcuts

- No hosted/Linux result is inferred from Windows tests. Real host trusted-IP/guard routing, canonical origin, private Storage, 2FA, streamed/large-image uploads, cold flows and publication must pass before sharing the shop. Free hosting/database quotas and region latency remain owner checks; no paid resource was enabled.
- Current production target values are intentionally unconfigured. Real products/business facts belong in admin after your setup; no technical catalog is seeded into production.
- Backup exports are bounded to 256 MiB encoded payload. The optional daily PC task requires that PC/current-user session to be available; it is not a managed continuous backup service. Preserve the independent backup key and six app keys separately from the export.
- Initial noindex remains. SEO, customer commerce and live providers are later work. No production password reset, role bypass or weakened security check was used.
- Screenshot-tool CSP artifacts are separate from functional assertions; the application policy correctly blocks unnonced inline styles. All final catalog feature checks retain zero console/page-error assertions for both admin and guest pages.

## 7. Proposed next step

Owner reviews and replies ACCEPTED for this preparation only, then follows CATALOG_DEPLOYMENT.md to perform deployment manually. The agent does not deploy, push or start another milestone. Linux CI must pass before deployment; the documented real-host smoke checks happen after that first deployment and before customer launch.

## 8. Docs updated

PROGRESS.md, DECISIONS.md, CATALOG_DEPLOYMENT.md, START-HERE.md, LOCAL_SETUP.md, architecture/integration/security/CMS/admin/owner-input notes and the parent admin plan/report. Original root memory points to this isolated release; protected unfinished work is preserved.

## Admin/publishing/branding verification

- Real guarded browser path: Create category/product/variant, upload exact 10 MB image, Save, private Preview, Publish, guest image/price read, private Edit, Republish and Archive in both palettes across all six projects.
- Negative guest/incomplete-factor/invalid-MIME/over-limit/forged-origin checks pass; integration coverage also verifies stale/revoked sessions, ownership, replay, partial outcomes, cleanup and immutable audit/history.
- Public reads use published database records and private re-encoded image objects, with immediate visibility changes and no redeployment. No mandatory SQL/CSV merchant entry.
- Charcoal remains default; exact Paper & Pine alternate, centralized fonts/tokens and reduced motion are retained. No design-token changes.

**Reply `ACCEPTED` to mark this done, or tell me what to fix.**
