# Report: Working development app

**Plan:** docs/plans/2026-11-28-working-app.md (including its four approved amendments)

**Branch:** feat/working-app

**Date:** 2026-12-04 (Asia/Dhaka)

**Status:** Implemented and verified; awaiting owner manual review and ACCEPTED.

## 1. What was done

The approved batch now connects the frontend, server services, development PostgreSQL and private image storage. It delivers a usable admin-to-public catalog/CMS workflow. It cannot accept orders.

- Paper & Pine, centralized Fraunces/DM Sans, accessible controls, real loading/empty/error feedback and responsive layouts.
- Restricted database runtime with verified TLS, three immutable forward migrations and private normalized image storage. Integer-poisha catalog pricing has one server entry point; inventory is transactional, idempotent and audited.
- Private development owner bootstrap, password sign-in, mandatory session-bound authenticator/recovery flow, current-role/exact-action guards, shared rate limits, CSRF/origin/body protections, nonces and immutable audit records.
- Guarded book/stationery, author/category/tag, edition/color/size, image, opening-stock and collection forms with saved previews and draft/publish/archive. Private edits cannot change the selected live revision.
- Home, Shop, Search, Category, Collection, Product and editorial pages read published records. Search covers title, author, ISBN and publisher/brand; filters cover type/taxonomy/options/price/stock with stable sort, counts and pagination. Server-provided prices and actual availability are shown.
- Protected hero/announcement/banner/selected section/page/menu/contact controls drive the public homepage/header/mobile menu/footer. Publishing updates public reads without a build/deployment. No real merchandise/contact/policy facts have been invented.
- CMS and collection inputs wait for hydration; first-save CMS actions stay disabled until navigation finishes. Long public names/contact details wrap on mobile; single-column grids and breadcrumbs cannot force their container wider than the viewport. Public links load on demand rather than starting background database prefetches. Category images use frozen published details; stationery uses the existing square ratio.

## 2. Files changed

The exact complete batch inventory is in the approved plan; earlier checkpoint commits preserve the foundation/auth/catalog work. The final storefront step includes:

- `src/app/{page,layout}.tsx`, Shop/Search/Category/Collections routes and existing Product detail: published pages, shell and metadata.
- `src/components/shop/{header,mobile-menu,footer,product-card,catalog-filters,product-gallery,variant-selector,content-blocks}.tsx`: responsive browsing, menus and media.
- `src/components/ui/{search-input,breadcrumbs,pagination,image-with-fallback}.tsx` and `src/styles/components.css`: reusable presentation with existing tokens.
- `src/components/admin/{content-editor,collection-editor}.tsx`: hydration/navigation-safe controls and canonical action updates without redundant refresh streams. `src/proxy.ts`: real early HTTP 404 for unpublished/unknown editorial/catalog URLs while preserving admin guards/CSP.
- Browser CMS/catalog/scaffold/publishing tests, fixture helpers and the local HTTPS wrapper: complete UI coverage and isolated fixture ownership/history.
- Architecture, operating guide, project memory, decisions and this report. Generated `next-env.d.ts`, private `.env.local`, keys, TLS, fixture images and artifacts are excluded from task commits.

## 3. Deviations from the plan

Only the previously approved amendments apply: the scoped Effect override, owned local PostgreSQL helper, exact strict declaration pins/mapping, and narrow Windows WebKit native SameSite inspection exception. No new dependency, schema, theme, permissions policy, paid resource, live message or deployment was introduced by this storefront step.

Old DB-only image fixtures were marked ready without bytes. The database correctly rejected an attempted byte backfill. The final preflight archives only unusable **published @test.invalid fixtures** through real guarded/audited services in the verified isolated database. It preserves all records, snapshots, assets and history; valid browser uploads remain untouched. Tiny technical files appended before that rejected update remain ignored locally. No delete, reset, trigger bypass or cleanup was performed.

Diagnostic screenshots use Chromium because the installed Firefox/WebKit screenshot preparation injects an unnonced style. All functional tests and console-error assertions run on all three engines. The site's CSP is unchanged. Image checks scroll lazy images into view before checking real decoded bytes; new-save checks verify the incremented saved version/current editor URL rather than a transient message.

## 4. Test results

Actual latest checks:

```text
npm run build: exit 0; compiled, strict TypeScript and route generation succeeded
npm run typecheck: exit 0; Types generated successfully
npm run lint: exit 0; --max-warnings=0
npm run format:check: All matched files use Prettier code style!

Test Files  9 passed (9)
     Tests  156 passed (156)

Test Files  7 passed (7)
     Tests  56 passed (56)

Component workshop: 12 passed (33.3s)
Production browser regression: 120 passed (4.6m)
```

Contrast checks pass for every documented text/control pair. Unit/integration tests cover pricing, concurrent/idempotent inventory, publication projections/immutable revisions, media privacy/normalization, audit/RLS/grants, current permissions, session/factor/CSRF/rate/replay behavior. Browser flows create real technical book/stationery images through forms and verify Shop/author-search/category/collection/chosen-homepage visibility without SQL/CSV. Homepage images/copy, announcements, three menus, contact settings and editorial copy/SEO are tested through publication, private edits, republication and archive.

Browser projects are Chromium/Firefox/WebKit at 360px and 1280px, with 768px normal-motion checks and keyboard/reduced-motion coverage. The sole existing Windows WebKit native SameSite comparison annotation remains: real cookie-header Lax/Secure/HttpOnly/no-Domain checks, other native flags and native cross-origin 403/no-session-mutation checks stay enabled. Linux CI and Safari enforcement are not claimed. No whole test, retry/security rule or console assertion is disabled.

Cloud verification: exact Singapore development project healthy; restricted runtime/TLS pass; security advisor has no findings. Exactly one active Argon2id development administrator, one bootstrap event and one audit were verified without printing identity/credentials. Merchant product/homepage counts remain zero. Real private Storage upload/download hash, overwrite denial and anonymous read/write denial passed earlier; one 70-byte technical smoke object/evidence is retained.

Anonymous HTTPS preview smoke: `/`, `/shop`, `/search?q=nonexistent`, `/category`, `/collections`, `/sign-in/admin` return 200 with CSP; `/admin` returns 307 to sign-in. TLS certificate/hostname verification was enabled for this smoke. Final source/compiled-client private-value scan passes: 38 reviewed files, 32 public JS/CSS assets, zero private-value matches and zero paths outside the approved inventory.

## 5. How to check it by hand

1. Open **https://127.0.0.1:3000/sign-in/admin**. Use the credentials you configured privately. Scan the QR with your authenticator, enter its six-digit code and store recovery codes privately. Owner enrollment remains your first-login action; no QR/factor/code is shared in chat.
2. Follow the current step-by-step section of `docs/13-admin-operating-guide.md`: Add book/stationery ? variants ? image/alt ? opening movement ? Save ? private Preview ? Publish.
3. In a private window check **/shop**, **/search**, **/category/<slug>**, **/product/<slug>**, **/collections/<slug>**. Test type, price and stock filters. The real cloud catalog starts empty until you enter actual shop content.
4. In **/admin/content/homepage**, publish a hero and selected product/category/collection sections. Check **/**. In **/admin/content/navigation**, publish header/mobile/footer links; at 360px open **Menu** with the keyboard and close with Escape.
5. Publish confirmed public information in **/admin/settings** and About/FAQ copy in **/admin/content/pages**. Check the footer and **/<page-slug>**. Save private edits and confirm the public copy stays unchanged until publication. Archive and confirm it disappears; check **/admin/audit**.
6. Restart the compiled preview later with `npm run preview:https -- --port 3000` from `G:\GoodyVerse`. No OS trust-store modification has been made for the generated local certificate. Do not run first-admin bootstrap again.

## 6. Known issues and remaining roadmap

| Milestone | Scoped delivery | Still outside this batch |
|---|---|---|
| M2 | Used Paper & Pine UI, responsive/focus/motion states | Unused commerce widgets and further polish |
| M3 | Development DB/storage, migrations, restricted runtime/test fixtures | Production backup/restore/hosting operations |
| M5 | Admin credentials/2FA/recovery/exact permissions/audit | Owner must complete private enrollment; future account management |
| M6 | Catalog/media/variants/inventory/collections core | Optional import and full later catalog scope |
| M7 | Core homepage/page/banner/menu/contact publishing | Scheduled publication and broader marketing controls |
| M8 | Published substring search/filters/sort/page/counts | Typo tolerance, dedicated indexing/caching and schedules |
| M9 | One integer-poisha catalog pricing entry | Promotions, gifts, shipping and checkout pricing |
| M14 | Core published storefront/editorial pages | Commerce/account/policy-content completion |

Original milestones remain partial, not Accepted. Customer registration, cart/favorites, checkout/orders, payments, SMS/email/couriers, real content entry and production deployment are not implemented by this batch. Unknown merchant facts remain unknown. No fake reviews/counts or production placeholder merchandise was seeded. Uploading 10 MB is verified locally; eventual hosting limits require review before production. Search/facet queries read current published records; there is no external search service or production cache-performance claim.

The real administrator's private enrollment and your manual sign-off are still required. The app remains local/development-only and excluded from indexing. Remote CI, paid/production resources, pushing/merging to main and deployment have not been performed.

## 7. Proposed next step

Complete the manual review and reply ACCEPTED, or report fixes. Then confirm which task you want next. A new plan/approval is required before new roadmap work; no later milestone starts automatically.

## 8. Docs updated

- Architecture and admin operating guide.
- PROGRESS and DECISIONS, preserving the earlier M0/M1 history and original milestone boundaries.
- This batch report and its actual verification/limitations.

**Reply `ACCEPTED` to mark this done, or tell me what to fix.**
