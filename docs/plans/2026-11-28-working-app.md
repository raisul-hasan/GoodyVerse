# Plan: First working admin-to-storefront app

**Date:** 2026-11-28 (Asia/Dhaka)
**Milestone:** Combined working-app batch: selected M2–M9 foundations and core M14 pages; remaining roadmap requirements stay open
**Branch:** feat/working-app
**Base:** f1e7f29 on feat/m1-local-scaffold; preserve the existing unstaged next-env.d.ts preview change
**Status:** APPROVED 2026-11-28; all four setup permissions and Plan Amendments 1–4 approved; implementation in progress

## 1. Goal

Deliver a real, locally previewable app: the owner signs in with an authenticator, creates a book or stationery product, uploads a photo, records opening stock, saves a private draft, previews it, publishes it and finds it in the database-backed shop. The owner can also publish the homepage, navigation, contact information and editorial pages through admin forms.

This is a usable catalog and publishing app, not a completed checkout or a production launch.

## 2. Scope

**Workflow change proposed for approval:** The owner requested building the frontend, backend and database together rather than completing isolated foundation milestones. Approval of this plan authorizes one feature branch, the four checkpoints below and one final report/acceptance for this batch. It creates a narrowly scoped exception to the one-milestone-at-a-time and intermediate acceptance requirements in AGENTS.md §§1.4–1.5. All other approval, security and test rules remain. Do not mark an entire original milestone Accepted merely because a subset shipped. Record the exception in AGENTS.md, the roadmap and memory only after approval.

**In scope, in dependency order:**

| Checkpoint | Working result | Verification before continuing |
|---|---|---|
| 1. App and persistence | Paper & Pine shell, central fonts, database schema, private media adapter and honest empty states | Strict checks, contrast, responsive shell, migrations and denied public DB/storage access |
| 2. Secure admin | Owner-only development bootstrap, password login, authenticator enrollment, recovery codes, protected admin shell | Real database tests for hashing, sessions, second-factor assurance, CSRF, rate limits and guest/customer/staff denials |
| 3. Create and publish | Product/taxonomy/collection forms, variants, upload/media picker, stock ledger, private preview, deliberate publish/archive and audit history | Browser creation workflow; transactional stock, draft isolation, edit conflicts, upload and permission tests |
| 4. Read and manage the shop | Home, shop, category, collection, search and product pages; CMS, navigation and public store information | New records and republished changes appear across public routes without deployment; full regression suite and owner review |

- Keep the installed Next.js 16.4.6, React 19.3.1, strict TypeScript, Tailwind, Zod, Vitest and Playwright toolchain. Use typed server services and Server Actions; no separate Express service is needed.
- Use Prisma **7.10.1**, PostgreSQL and Better Auth **1.7.28**. The current Prisma CLI `latest` tag is **8.0.0-rc.36**, while Better Auth's documented adapter supports Prisma 7. Pin CLI/client/driver adapter together; do not install the release candidate.
- Owner selected a **separate Supabase development project in Singapore**, with **no paid resources**. Use its PostgreSQL and private Storage. Never reuse the unrelated project found in the connected account.
- A dedicated local PostgreSQL test database uses the already running service; GitHub workflow preparation uses an isolated PostgreSQL service. No Docker installation on the owner's machine.
- Implement the exact existing Paper & Pine palette in `src/styles/tokens.css`, all typography/spacing/radius/motion constants centrally, Fraunces and DM Sans once in `src/config/fonts.ts`, and semantic Tailwind styles. No palette redesign, Motion package or theme editor.
- Build the reusable UI actually used by this batch: Button, IconButton, labeled input/textarea/select/checkbox/radio/switch controls, FormField, SearchInput, Badge, Price, ProductCard, Breadcrumbs, Pagination, Tabs, Accordion, Dialog/Drawer/BottomSheet, Toast, Skeleton, EmptyState, ErrorState, Spinner, ImageWithFallback, Header/MobileMenu/Footer, ContentSection, AdminDataTable and FileUpload/MediaPicker. Test their applicable loading/error/disabled/focus states in a development-only showcase. Unused M2 widgets remain an explicitly tracked follow-up.
- Proposed layouts: light-paper header with real navigation/search; editorial home hero and selected published products; filter/list/product cover layouts adapted from the previously reviewed references. Admin uses a compact sidebar, searchable tables and a tabbed product editor (details, images, variants, inventory, publication). Stack forms and navigation at 360px; no hover-only actions.
- Catalog fields: book/stationery type, title, unique slug/SKU, author, categories, tags, collections, summary, structured description, ISBN/language/specifications, SEO, edition/format or size/color variants, price/compare-at, weight, image order/primary/alt/focal point. Categories, authors and tags are created in admin, including inline creation in the product editor.
- Parse entered Tk decimal text on the server into bounded integer poisha. The sole `src/server/pricing` entry returns catalog display prices and compare-at badges; components only format supplied amounts. No campaign, coupon, cart or order calculations in this batch.
- Products, taxonomy/collections and CMS have explicit draft/preview/publish controls. Publication snapshots preserve the current live title, copy, relations, images and prices while an admin edits a new draft. Version checks reject conflicting saves. Publishing validates and atomically changes the live snapshot; archive/unpublish removes public visibility. Scheduled publication is deferred and is not exposed as a working control.
- Inventory is an explicit live operation, separate from draft publication: opening stock and later adjustments require a reason, movement row, atomic guarded stock update and actor audit in one transaction. Stock starts at zero; it is never directly overwritten by product saves. The UI warns that posting a movement changes availability immediately. Test duplicate submissions and concurrent adjustments.
- CMS includes an editable hero, announcement, ordered featured-product/category/collection sections, structured editorial pages, header/mobile/footer menus, and business identity/contact/social settings. Published values drive public pages. Unconfirmed shipping/VAT/policy facts are left empty rather than guessed.
- Use schema-validated text blocks, lists and safe links, rendered as React elements. Do not accept raw HTML, executable rich text or arbitrary CSS. Public counts, filters, prices and stock come from saved records.
- Initial public reads are dynamic and visibility-checked. Revalidate affected paths after committed writes; do not add stale public caches that can reveal an unpublished revision. Draft preview and media responses are private/no-store. Security comes before image/CDN caching optimizations.

**Original roadmap coverage:** M2 = used theme/components; M3 = catalog/CMS/auth/media persistence, not the complete future order schema; M4 = shared admin credential/session foundation, not customer onboarding; M5 = first-admin/2FA/action guards, not staff invitations; M6/M7 = manual catalog/CMS publishing, not scheduling/import/orphan deletion; M8 = published queries/filter/search, not final relevance/performance work; M9 = catalog price display only; M14 = core browsing pages, not all ecommerce screens. Preserve outstanding requirements explicitly.

**Out of scope (will NOT be done):**

- Cart, favorites, checkout, order creation, payment gateways, reservations, gift/coupon/campaign engines, invoices, delivery calculations, courier operations and real notifications.
- Customer signup/reset/verification/social login, staff invitations/role editor, reviews/newsletter/contact submission forms, sales dashboards, analytics or tracking.
- Scheduled/background publishing, optional CSV import, arbitrary media deletion/cleanup, production admin bootstrap, production/staging migrations, deployment, main push/merge or automatic feature push.
- Paid projects/branches/resources, plan upgrades, free-trial conversions or changes to existing unrelated databases/accounts. No production sample catalog or fake social proof.

## 3. Files

Explicit source-file inventory follows. Grouped paths name every intended authored file; no wildcard permission for unrelated changes. Generated artifacts are separately identified. A new source path or dependency outside this inventory requires an amendment.

**Create — configuration, styles and shared helpers:**

```text
prisma7.config.ts
prisma/schema.prisma
prisma/migrations/migration_lock.toml
src/config/brand.ts
src/config/fonts.ts
src/styles/tokens.css
src/styles/components.css
src/lib/money.ts
src/lib/links.ts
src/lib/dates.ts
src/lib/content-blocks.ts
src/lib/contrast.ts
src/proxy.ts
scripts/check-contrast.ts
scripts/bootstrap-admin.ts
scripts/setup-test-db.ps1
scripts/check-db.ts
scripts/serve-preview.ts
scripts/create-local-tls.ps1
```

**Create — reusable frontend:**

```text
src/components/ui/button.tsx
src/components/ui/icon-button.tsx
src/components/ui/icons.tsx
src/components/ui/form-controls.tsx
src/components/ui/form-field.tsx
src/components/ui/search-input.tsx
src/components/ui/badge.tsx
src/components/ui/breadcrumbs.tsx
src/components/ui/pagination.tsx
src/components/ui/tabs.tsx
src/components/ui/accordion.tsx
src/components/ui/dialog.tsx
src/components/ui/drawer.tsx
src/components/ui/toast.tsx
src/components/ui/feedback.tsx
src/components/ui/image-with-fallback.tsx
src/components/ui/content-section.tsx
src/components/shop/header.tsx
src/components/shop/mobile-menu.tsx
src/components/shop/footer.tsx
src/components/shop/price.tsx
src/components/shop/product-card.tsx
src/components/shop/product-gallery.tsx
src/components/shop/variant-selector.tsx
src/components/shop/catalog-filters.tsx
src/components/shop/content-blocks.tsx
src/components/admin/admin-shell.tsx
src/components/admin/admin-data-table.tsx
src/components/admin/product-editor.tsx
src/components/admin/variant-editor.tsx
src/components/admin/taxonomy-editor.tsx
src/components/admin/collection-editor.tsx
src/components/admin/file-upload.tsx
src/components/admin/media-picker.tsx
src/components/admin/media-editor.tsx
src/components/admin/inventory-form.tsx
src/components/admin/publication-controls.tsx
src/components/admin/content-editor.tsx
src/components/admin/navigation-editor.tsx
src/components/admin/settings-editor.tsx
src/components/admin/sign-in-form.tsx
src/components/admin/two-factor-form.tsx
src/components/dev/components-showcase.tsx
```

`form-controls.tsx` exports the named native form controls; `feedback.tsx` groups Skeleton/EmptyState/ErrorState/Spinner; `drawer.tsx` supplies Drawer and BottomSheet using the same accessible dialog primitive. Native controls and `<dialog>` keep dependency count low. Inline icons are authored interface symbols, not copied product art.

**Create — backend services:**

```text
src/server/db/client.ts
src/server/db/test-client.ts
src/server/auth/auth.ts
src/server/auth/client.ts
src/server/auth/password.ts
src/server/auth/permissions.ts
src/server/auth/admin-session.ts
src/server/auth/two-factor.ts
src/server/auth/recovery-codes.ts
src/server/auth/schemas.ts
src/server/security/origin.ts
src/server/security/rate-limit.ts
src/server/security/crypto.ts
src/server/audit/service.ts
src/server/catalog/schemas.ts
src/server/catalog/admin.ts
src/server/catalog/public.ts
src/server/catalog/publication.ts
src/server/catalog/taxonomy.ts
src/server/catalog/collections.ts
src/server/inventory/service.ts
src/server/inventory/schemas.ts
src/server/pricing/index.ts
src/server/media/schemas.ts
src/server/media/service.ts
src/server/media/image-processing.ts
src/server/media/providers/storage-provider.ts
src/server/media/providers/supabase-storage.ts
src/server/media/providers/local-test-storage.ts
src/server/cms/schemas.ts
src/server/cms/admin.ts
src/server/cms/public.ts
src/server/cms/publication.ts
src/server/publishing/revalidate.ts
src/server/admin/actions.ts
```

`auth/client.ts` is the narrowly scoped browser client; it cannot import privileged server configuration. Other privileged modules use `server-only`. The test client/storage adapter fail closed outside explicit local/test configuration.

**Create — routes:**

```text
src/app/shop/page.tsx
src/app/product/[slug]/page.tsx
src/app/category/page.tsx
src/app/category/[slug]/page.tsx
src/app/collections/page.tsx
src/app/collections/[slug]/page.tsx
src/app/search/page.tsx
src/app/[pageSlug]/page.tsx
src/app/sign-in/admin/page.tsx
src/app/sign-in/admin/two-factor/page.tsx
src/app/sign-in/admin/enroll/page.tsx
src/app/admin/layout.tsx
src/app/admin/page.tsx
src/app/admin/loading.tsx
src/app/admin/error.tsx
src/app/admin/products/page.tsx
src/app/admin/products/new/page.tsx
src/app/admin/products/[id]/page.tsx
src/app/admin/products/[id]/preview/page.tsx
src/app/admin/catalog/page.tsx
src/app/admin/collections/page.tsx
src/app/admin/collections/[id]/page.tsx
src/app/admin/media/page.tsx
src/app/admin/inventory/page.tsx
src/app/admin/content/homepage/page.tsx
src/app/admin/content/pages/page.tsx
src/app/admin/content/pages/[id]/page.tsx
src/app/admin/content/navigation/page.tsx
src/app/admin/content/preview/[type]/[id]/page.tsx
src/app/admin/settings/page.tsx
src/app/admin/audit/page.tsx
src/app/api/auth/[...all]/route.ts
src/app/api/admin-auth/[action]/route.ts
src/app/api/admin/media/route.ts
src/app/api/media/[id]/route.ts
src/app/dev/components/page.tsx
```

The single CMS `[pageSlug]` route returns only a validated published editorial slug; it never substitutes for a reserved commerce/admin route. Authentication entry/enrollment lives outside `/admin`, so every actual `/admin` page can require completed 2FA. The admin overview shows real catalog/draft/inventory work, not fake revenue/orders.

**Create — tests and operational documentation:**

```text
vitest.integration.config.ts
playwright.components.config.ts
tests/unit/money.test.ts
tests/unit/contrast.test.ts
tests/unit/content-validation.test.ts
tests/unit/permissions.test.ts
tests/unit/password.test.ts
tests/unit/two-factor.test.ts
tests/unit/catalog-price.test.ts
tests/unit/media-validation.test.ts
tests/integration/setup.ts
tests/integration/auth.test.ts
tests/integration/permissions.test.ts
tests/integration/catalog-publication.test.ts
tests/integration/inventory.test.ts
tests/integration/media.test.ts
tests/integration/cms-publication.test.ts
tests/integration/audit.test.ts
tests/e2e/admin-auth.spec.ts
tests/e2e/admin-publishing.spec.ts
tests/e2e/admin-cms.spec.ts
tests/e2e/public-catalog.spec.ts
tests/e2e/media-security.spec.ts
tests/components/ui.spec.ts
tests/helpers/accounts.ts
tests/helpers/catalog.ts
tests/helpers/media.ts
docs/LOCAL_SETUP.md
docs/reports/2026-11-28-working-app.md
design/brand/licenses/fraunces-ofl.txt
design/brand/licenses/dm-sans-ofl.txt
```

**Change:**

```text
AGENTS.md                         # Only the approved batch workflow exception
package.json                      # Exact dependencies and setup/check scripts
package-lock.json
.gitignore                        # Generated client, isolated build dirs, local TLS/test files
.prettierignore                    # Generated output only; no source-check exclusions
next.config.ts                    # Preserve agentRules:false; secure headers/body/build-dir settings
tsconfig.json                     # Generated-client/build-directory paths; retain strict library checks
vitest.config.ts                   # New meaningful unit coverage
playwright.config.ts              # HTTPS, working routes and real isolated test database
.github/workflows/ci.yml           # PostgreSQL service, migrations and required full checks
src/server/config/env-schema.ts
src/server/config/env.ts
src/styles/globals.css
src/app/layout.tsx
src/app/page.tsx
src/app/loading.tsx
src/app/not-found.tsx
src/app/error.tsx
src/app/global-error.tsx
tests/unit/env-schema.test.ts
tests/e2e/scaffold.spec.ts         # Update only assertions intentionally superseded by approved routes
docs/03-architecture.md
docs/04-data-model.md
docs/05-design-system.md
docs/07-integrations.md
docs/09-roadmap.md
docs/11-admin-cms-and-media.md
docs/13-admin-operating-guide.md
docs/OWNER_INPUTS.md               # Record non-secret choices and retain unresolved values
docs/DEPENDENCIES.md
docs/PROGRESS.md
docs/DECISIONS.md
docs/plans/2026-11-28-working-app.md
```

`.env.example` and ignored `.env.local` may be reviewed/updated **only after the separate environment permission**. Preserve existing values; never print them. No other environment files are in scope. The generated `next-env.d.ts` may change with Next; preserve the pre-existing diff and do not claim it as authored work.

**Generated, not hand-authored:** Prisma emits its client into ignored `src/generated/prisma/`; Next emits ignored isolated build directories. Prisma generates timestamped migration directories with the semantic names `app-foundation`, `catalog-cms`, and `publication-integrity`; review and edit their `migration.sql` to include the planned constraints/indexes/grants. Exact timestamps are assigned by the installed CLI, not invented. Local certificates/keys and test media stay in ignored `.local/` and test output locations. No production seed file.

**Delete:** None. No file/data/branch deletion, migration reset, destructive rollback or orphan cleanup is authorized.

## 4. Database changes

**Environments:** New, dedicated Supabase **development** project only; dedicated local/CI test databases only. Never run against staging, production or the unrelated existing project. Before mutation, verify the selected project ID, environment, database and schema. Prisma owns application migrations; do not maintain a competing Supabase application migration history or run Better Auth's independent migration command.

- Application schema `goody_verse`; test application schema in the isolated test database. No browser-accessible application tables. Separate migration and runtime roles; runtime lacks DDL, role grants and audit UPDATE/DELETE permissions. Enable RLS as defense in depth, with no anon/authenticated grants or permissive policies; a narrowly scoped server runtime policy permits its required operations. Do not enable FORCE RLS without proving migrations/runtime still work. Do not use superuser credentials in the running app.
- People/security: `users`, `auth_accounts`, `sessions`, `verification_tokens` (library mapping), `admin_two_factors`, `admin_session_assurances`, `recovery_codes`, `bootstrap_events`, `rate_limits`, `audit_logs`. UUID keys and timezone-aware timestamps. Map Better Auth credential/session requirements explicitly rather than creating a second authentication system.
- Catalog: `authors`, `categories`, `tags`, `products`, `variants`, `product_categories`, `product_tags`, `product_images`, `collections`, `collection_products`.
- Media: `media_assets`, `media_usages`. Storage object bytes are not stored in DB. Referenced/ready media cannot be destructively removed.
- Inventory: `inventory_movements` with unique submission/idempotency key and actor/reason. Variant stock cache always equals the sum of committed movements. Database transaction checks nonnegative stock and rolls back both stock and movement/audit on failure.
- CMS: `homepage_sections`, `banners`, `pages`, `navigation_menus`, `navigation_items`, `settings`.
- Publishing: `publication_snapshots` and `content_revisions` with validated versioned snapshots, plus `published_snapshot_id` pointers on publishable entities. Snapshots retain the committed public field/price/media values; `media_usages` pins referenced assets. Use real source-entity and media FKs/constraints, not unchecked user-provided polymorphic IDs. Application schemas validate snapshot JSON on both write and read. Inventory remains a live ledger, not a stale snapshot.
- Constraints/indexes: unique normalized email/SKU/slug/storage key, valid publication states, price and stock integer bounds/nonnegativity, movement delta nonzero, valid media dimensions/byte counts, unique active primary-image selection per product, FK integrity, revision/version uniqueness, inventory variant/time, published lookup/slug, category/collection membership and audit actor/time. Bounded server-side filter/search/pagination use Prisma queries; final full-text/relevance tuning is deferred.
- Make audit history append-only at the database runtime permission level, recording safe allowlisted metadata and change summaries. Never copy credential hashes, recovery codes, authentication secrets, raw uploads or tokens into audit JSON.
- New development app catalog/CMS starts empty. Test fixtures are isolated, identified as test data and never inserted into the owner's development catalog by default. Existing unrelated tables/databases are untouched.

## 5. Dependencies

Public registry metadata checked on 2026-11-28 under the owner's explicit read-only research approval. Sizes are **direct package unpacked bytes**, not compressed downloads, transitive trees or browser bundles. Install exact pins only after plan approval. Existing framework/tooling versions remain unchanged.

| Package | Exact version | Why | License | Unpacked bytes |
|---|---|---|---|---:|
| @prisma/client | 7.10.1 | Typed relational persistence | Apache-2.0 | 74,458,622 |
| @prisma/adapter-pg | 7.10.1 | PostgreSQL driver for Prisma 7 | Apache-2.0 | 72,298 |
| pg | 8.23.1 | Node PostgreSQL connections | MIT | 102,632 |
| better-auth | 1.7.28 | Credentials, sessions, CSRF/origin protections | MIT | 2,111,478 |
| @better-auth/prisma-adapter | 1.7.28 | Documented Prisma adapter | MIT | 23,936 |
| @node-rs/argon2 | 2.2.2 | Required Argon2id password hashing | MIT | 44,841 |
| otpauth | 9.6.0 | Standards-based authenticator verification | MIT | 1,021,255 |
| qrcode | 1.5.4 | Local authenticator enrollment QR, no external QR service | MIT | 135,364 |
| @supabase/supabase-js | 2.119.2 | Server-only private Storage adapter and access tests | MIT | 676,866 |
| sharp | 0.35.5 | Image decode/re-encode/metadata stripping; already transitive, now explicit | Apache-2.0 | 962,168 |
| prisma (dev) | 7.10.1 | One reviewed migration/generation authority | Apache-2.0 | 42,043,752 |
| @types/pg (dev) | 8.23.1 | Strict driver types | MIT | 19,802 |
| @types/qrcode (dev) | 1.5.6 | Strict QR types | MIT | 18,453 |
| tsx (dev) | 4.23.15 | Run typed setup/check scripts with app imports | MIT | 396,881 |

- The selected Node 22.18.0 satisfies the declared Prisma 7, Supabase SDK and tool engines; Better Auth peers accept the pinned Next/React/Prisma/Vitest families. Installation must still prove resolution, native loading and full strict type-check compatibility. Do not force peer overrides.
- Argon2 platform packages are additional: Windows x64 610,115 bytes; Linux x64 glibc 728,614 bytes, MIT. Sharp's platform/libvips components retain their own notices, including existing LGPL terms. Review the installed lockfile license inventory and measure total footprint after installation; stop for review if node_modules exceeds 1.5 GiB or an unexpected license/platform downloader appears.
- Fraunces and DM Sans: SIL OFL 1.1, verified from official Google Fonts license files. Preserve their notices. Use variable Latin fonts via next/font/google, self-hosted after build-time download. Measure the resulting WOFF2 transfer; target at most 200 KiB for the initially loaded combined Latin font files. This is a budget, not an observed size. Stop for review if it cannot be met without changing the selected fonts.
- No generic rich-text editor, UI framework, motion library, second ORM, cloud CLI or additional database server installation.

## 6. Commands that will be run

All mutation commands below are **proposals for after approval**, not work already done. Discover installed CLI help before relying on version-sensitive flags; a materially different operation requires an amendment. No command prints secret-bearing environment values or connection URLs.

1. Read-only `git status --short --branch`, `git diff --check`, installed version/help and reviewed source checks. Create `git switch -c feat/working-app` from the saved feature HEAD; preserve the existing unstaged generated file. Stage only task-owned paths and use Conventional Commits after each verified checkpoint. No push/merge is inferred.
2. Exact runtime install:
   `npm install --save-exact @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1 better-auth@1.7.28 @better-auth/prisma-adapter@1.7.28 @node-rs/argon2@2.2.2 otpauth@9.6.0 qrcode@1.5.4 @supabase/supabase-js@2.119.2 sharp@0.35.5`
3. Exact development install:
   `npm install --save-dev --save-exact prisma@7.10.1 @types/pg@8.23.1 @types/qrcode@1.5.6 tsx@4.23.15`
4. `npm ls --depth=0`, `npm audit --audit-level=high`; inspect lockfile licenses/footprint and run a native Argon2/Sharp smoke. No automatic audit fixes, pruning or dependency upgrades.
5. Through the Supabase connector: inspect organization/free-project eligibility, request the exact creation cost, and create **goody-verse-dev** in `ap-southeast-1` only if the quote is zero and no paid organization/compute/branch is involved. Then verify project health/version/access settings and create a private `goody-verse-media` bucket with MIME/size limits. These are real development resources and require the resource gate in §14 first. A paid quote or missing free capacity stops provisioning.
6. Manually author the planned Prisma config/schema without running `prisma init` (which may create environment files). Use `npx --no-install prisma --help`, `prisma validate`, `prisma format`, `prisma generate`, reviewed `prisma migrate diff`/`migrate dev --create-only --name <planned-name>`, then `prisma migrate deploy` against the verified dedicated development/test target. If the CLI needs a shadow database, use a separately identified empty **local test** database; never grant cloud runtime create-database privileges or accept a reset prompt.
7. The reviewed setup script creates only named dedicated local test roles/databases on the existing PostgreSQL service, with owner-supplied private setup credentials. Execute `npm run db:check` before migrations/tests. An existing nonempty database without the task's verified ownership marker is a stop, not permission to overwrite it; later runs may append isolated fixtures to a verified task-owned test database. Use forward migrations; no `db push`, `migrate reset`, DROP/TRUNCATE or fixture teardown on shared databases.
8. After secret permission, generate ignored local TLS certificate/key using the existing Git OpenSSL executable via `scripts/create-local-tls.ps1`; no trust-store modification or global browser security change. `npm run dev:https` runs a loopback HTTPS preview. `npm run preview:https` wraps the built app for local HTTPS browser tests. A self-signed certificate is a local testing limitation; the browser test exception does not weaken app Secure cookies or production TLS validation.
9. After owner-only bootstrap permission and private identity input: `npm run admin:bootstrap`. It accepts credentials privately, never as visible command-line arguments; aborts outside the approved development project/local environment or if an administrator already exists. No printed/default password and no production bootstrap.
10. Proposed script commands: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration`, `npm run check:contrast`, `npm run build`, `npm run test:e2e`, `npm run test:components`, `npm run db:check`. Run integration/browser suites serially where shared test state requires it. Existing tests stay enabled; update only expectations replaced by deliberately implemented routes.
11. Prepare the GitHub workflow for PostgreSQL services, generation/migrations and all checks without cloud secrets. Remote execution/feature push needs a later concrete push request/approval; report local and remote results separately. Test fixtures use generated run-specific IDs; preserve rows or rely on disposable CI service lifetime rather than destructive cleanup.

Use isolated Next build directories for the owner preview, production checks and component showcase; `APP_BUILD_TARGET` is an allowlisted target, not an arbitrary filesystem path. Do not run competing servers against the same generated cache. If the old preview must be restarted, restore the approved preview URL and report the change.

## 7. Environment variables and secrets needed

**Names only:** existing `APP_ENV`, `NODE_ENV`, `NEXT_PUBLIC_BASE_URL`, sandbox mode variables; new `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, `TEST_DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_2FA_ENCRYPTION_KEY`, `RECOVERY_CODE_PEPPER`, `RATE_LIMIT_PEPPER`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `APP_BUILD_TARGET`, `TEST_STORAGE_MODE`, `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` and `BOOTSTRAP_CONFIRM_PROJECT_ID`.

- Runtime DB credentials are separate from migration privileges. Database and Storage keys remain server-only, never NEXT_PUBLIC values. No payment/SMS/email/courier secrets are required.
- Setup credentials/bootstrap secrets are supplied privately by the owner or through an approved secret input; no request to paste them into chat. Environment parsing errors identify names only. Do not log provider/ORM errors that embed a URL/password.
- Better Auth and 2FA secrets have sufficient random entropy and separate purposes. Local certificate keys live only in ignored storage, never the repository. Tests generate isolated ephemeral credentials; no fixed production password.
- After the environment gate, safely update the existing example and create/update only ignored `.env.local` as needed. Existing unrelated values remain intact. No other `.env*` file access is authorized.

## 8. External services touched

- **Supabase:** one new free development project in Singapore, PostgreSQL plus a private media bucket; no real customer/order data, paid compute, production/staging or unrelated project changes. Exact cost/organization/project verification is mandatory before mutation. Account/project ownership stays with the owner.
- **npm:** the exact listed packages, lockfile transitive/platform artifacts and audit endpoint. **Prisma:** documented engine artifacts from `binaries.prisma.sh`, if the pinned CLI requires them. Unexpected redirect/downloader hosts require review.
- **Google Fonts:** `fonts.googleapis.com` and `fonts.gstatic.com` at development/build time only. The browser requests self-hosted files. Official Google Fonts license sources at GitHub/raw.githubusercontent.com.
- **Read-only research already approved:** nextjs.org, prisma.io, better-auth.com, supabase.com, github.com, raw.githubusercontent.com and registry.npmjs.org. Update `docs/07-integrations.md` with the approved implementation destinations before using newly permitted download hosts.
- **Local only:** dedicated test PostgreSQL, HTTPS preview, browser tests and fake object storage. Fake storage is not substituted for the owner's real app upload acceptance.
- No email/SMS/payment/courier calls, real messages, tracking, deployment or remote CI execution in this approval. Disable optional tool/library telemetry where supported.

## 9. Risks and how they are handled

- **A large batch can hide unfinished work:** use four tested commits/checkpoints, preserve the original roadmap coverage matrix and report incomplete requirements honestly. A failing checkpoint stops dependent work. No separate intermediate ACCEPTED is needed only if this scoped workflow exception is approved.
- **Authentication defaults do not satisfy every project rule:** Better Auth's documented default password hash is scrypt; configure explicit Argon2id (64 MiB, three iterations, measured on the target) with constant-behavior invalid-login handling. Its bundled recovery-code storage supports plaintext/encrypted representations rather than this project's one-way hash requirement. Use Better Auth for password/session handling and OTPAuth for TOTP, with a dedicated audited admin assurance/recovery service; do not silently adopt different storage semantics.
- **2FA bypass/replay:** password sign-in alone grants no admin access. Encrypt TOTP secrets with authenticated encryption; use six-digit, 30-second tokens, at most one adjacent step and an atomic last-used-counter check. Store high-entropy recovery code hashes only; consume exactly once in a transaction. Enrollment/confirmation and verification/recovery endpoints are rate-limited and session/origin bound. Every `/admin` page, action, preview and upload rechecks active user, exact permission and a server-recorded current-session assurance. Revoke assurance on logout/session expiry, credential/2FA change or blocking. No client role/2FA flags or trusted-device bypass.
- **Security settings need explicit approval:** proposed login limits are five failed account attempts per 15 minutes and 20 per originating IP per 15 minutes; second-factor/recovery five failed attempts per 15 minutes; upload ten attempts per minute per admin. Account keys/IPs are HMAC-pseudonymized in the shared DB rate store. These are proposed technical security settings, not approved merchant/COD rules. Confirm through the security gate before implementing.
- **Credentials/CSRF/cookies:** exact trusted HTTPS app origins, Secure/httpOnly/SameSite cookies, no wildcard CORS, CSRF/origin validation for auth and custom writes. All sensitive inputs use Zod and friendly non-enumerating errors. Real HTTPS preview avoids making an unapproved insecure-cookie exception for local login. Local certificates are not production certificates.
- **Response protections:** add per-request CSP nonces through `src/proxy.ts`, frame denial, nosniff and referrer controls; no permissive production script policy. Keep any framework-required development-only evaluation allowance isolated from production and prove the built headers. HSTS is restricted to a real HTTPS deployment later, not an excuse to alter the owner's local trust store.
- **Draft edits leaking into live data:** immutable validated publication snapshots and transactional published pointers; public queries never read draft rows/relations. Do not expose unapproved future schedules. Version conflict and archive tests include guessed URLs, search and media paths.
- **Media privilege/privacy:** upload only through a guarded Node route. Owner approved **10 MB = 10,000,000 input bytes** per image; validate declared and decoded JPEG/PNG/WebP, reject active/animated/corrupt content, cap decoded pixels at 40 million, and strip metadata. Use a normalized source plus responsive derivatives with random keys; no unmodified original retained. Keep each processed object at or below 6 MB, resizing/re-encoding or reporting a clear error. Supabase recommends resumable transfer above 6 MB; server processing keeps provider uploads within that threshold while accepting the approved larger input.
- **Private object delivery:** keep the bucket private; no anonymous storage policies or privileged browser key. `/api/media/[id]` resolves only known asset IDs and checks a current published reference or an authorized admin preview. Never return raw draft object paths or reusable draft signed URLs. Use no-store and avoid an image-optimizer cache bypass until visibility-safe caching is separately tested. Object processing/storage failures leave a non-public failed/pending record and safe retry; no cross-service transaction is falsely claimed.
- **Future hosting limits:** this batch runs locally. Review the eventual host's request-body/runtime/memory limits before deployment; accepting 10 MB browser uploads there may require an approved scoped/resumable direct-upload design instead of this local server-mediated route. Do not claim this is production-ready upload infrastructure.
- **Stock corruption or duplicated submission:** movement+conditional stock update+audit share one DB transaction; reject negative outcomes, retries reuse unique submission IDs. Serialize conflicting variant adjustments and reconcile ledger totals. No sale/order stock path exists yet.
- **Free-cloud quota and networking:** check actual free eligibility/limits and direct/session-pooler reachability. Prefer a direct or session pooler for migrations; use a bounded server pool with verified TLS. Never disable certificate validation to make a connection work. Stop if access/cost cannot meet the plan.
- **Theme accessibility:** test actual color pairs; the pale border is decorative, with a stronger existing palette color for input boundaries/focus where needed. Central 44px touch-target, type and spacing tokens; no extra palette invented to patch contrast silently. Remove travel/scale in reduced motion and avoid perpetual loading shimmer.
- **Missing merchant facts:** no shipping/VAT/returns claims, low-stock default of five, quantity cap of ten, preorder promises, fake reviews or made-up store contact data. Low-stock messaging stays off until a confirmed threshold is recorded. Online ordering is clearly unavailable. CMS lets the owner enter verified information when ready.

## 10. Test plan

**Unit:** integer text-to-poisha parsing/formatting and overflow; catalog compare-at display through the sole pricing function; input schemas/safe links/structured content; contrast helper known ratios and actual token matrix; Argon2 hash/verify and wrong password; TOTP valid/wrong/expired/replayed counters; recovery hashing and invalid inputs; exact-action permission matrix; media type/dimension/size/pixel rules. Never weaken strict typing or assertions to resolve a failure.

**Integration (real isolated PostgreSQL):** fresh forward migrations/constraints; runtime cannot mutate schema/audit history; credential/session/2FA assurance and expiry; CSRF/rate limits; guest/customer/staff/inactive/unverified-factor denials for every admin action; audit+write atomicity; product/CMS snapshots and conflicting saves; invalid publication rejected; private draft/scheduled/archived queries; media reference integrity; stock ledger reconciliation, concurrent adjustments and idempotency. Use dedicated test schema/rows and never seed the owner catalog.

**Storage integration:** adapter tests with isolated fake storage plus a scoped real development-project smoke after resource/credential approval: allowed admin upload/download, denied anonymous upload/read, corrupt/oversized/active input, guessed IDs, missing alt/association, provider failure and safe pending state. No test deletes storage objects or references; keep test object IDs recorded for a separately approved cleanup if desired.

**End-to-end:** retain Chromium/Firefox/WebKit at 360px and 1280px and add a tablet layout check. Through the browser: owner enrollment/login/2FA, create an author/category, create a new book with two variants and cover/alt, record opening stock, save draft, prove guest cannot discover it, privately preview, publish, and see exact data in Shop/Search/Category/Product/Collection/chosen Home section. Edit copy/image/price, verify live data remains unchanged on Save Draft, then republish and verify propagation; explicitly post stock movement and verify its immediate availability effect. Archive and verify removal. Repeat a stationery variant case. Publish hero/navigation/contact/About changes through admin; logout/session expiry deny further actions. Direct forged requests fail for guests/customers/staff even if UI is bypassed.

**UI/system:** keyboard order/labels/focus restoration/Escape, 44px targets, reduced-motion and normal-motion cases, zoom/long text, loading/empty/error/disabled feedback, image alt/geometry, no horizontal overflow/console errors, readable zero-product state. Production build returns 404 for `/dev/components`. Auth cookies stay Secure over HTTPS. Inspect browser bundles/network for no privileged credentials, client DB calls or runtime Google font requests. Run all lint/format/type/unit/integration/build/browser checks before reporting; report actual counts/output and any infrastructure blocker.

**Owner manual checks:** open `https://127.0.0.1:3000/sign-in/admin` (local self-signed certificate notice), enroll/sign in with the privately established admin identity, then `/admin/products` → Add product → Details/Images/Variants/Inventory → Save Draft → Preview → Publish. Open `/shop`, search and the chosen category/collection/home section in a private browser. Use `/admin/content/homepage`, `/admin/content/navigation`, `/admin/content/pages` and `/admin/settings` to change and publish content, then reload the public page. Never paste password/2FA/recovery codes into chat.

## 11. Acceptance criteria

- [ ] Scoped combined workflow and separate permissions recorded; work matches this plan or an approved amendment.
- [ ] The app uses real development PostgreSQL and private Storage; no unrelated/project/production changes or charges.
- [ ] Owner can complete authenticator enrollment and sign in; no public admin registration/default password or password-only admin access.
- [ ] All admin surfaces/actions/preview/uploads enforce current active administrator, exact permission and completed current-session 2FA; negative-role/CSRF/rate/replay tests pass.
- [ ] Browser-only Create → Upload → Opening movement → Save Draft → Private Preview → Publish works for a two-variant book and stationery; no merchant SQL/CSV/seed edits.
- [ ] Public records/images/price/counts appear across relevant pages, and republishing updates them without deployment.
- [ ] Draft edits to a published item leave live content/price/images unchanged; unpublish/archive prevents public reads; no draft media path leak.
- [ ] Every manual stock change is a transactional, idempotent audited movement; totals reconcile and concurrent adjustments cannot make stock negative.
- [ ] Owner can publish hero, sections, menu/footer, store contact and editorial pages from admin; invalid/unconfirmed content is not fabricated.
- [ ] Exact centralized Paper & Pine/Fraunces/DM Sans, actual contrast validation, 360px/tablet/desktop, keyboard and reduced-motion checks pass.
- [ ] Lint, format, strict type-check, unit, real-DB integration, production build and all browser suites pass; development showcase is inaccessible in the production build.
- [ ] Instructions, dependency/license inventory, coverage matrix, report and project memory updated with actual verification and remaining roadmap work.
- [ ] Owner receives working URLs/manual steps and replies ACCEPTED. App remains development-only and cannot accept real orders.

## 12. Rollback

- Keep the existing M1 branch/commit intact. Changes live on `feat/working-app` in reviewed checkpoint commits; no force push/reset/main merge.
- If code rollback is needed, propose a revert of specific task commits and preserve unrelated work. Package manifest/lockfile are restored together only under the approved correction. Do not remove packages/files or stop the owner's preview without the necessary explicit permission.
- New cloud resources contain development data only and remain private. Do not drop/reset/delete schemas, databases, storage files, users, projects or branches as an automatic rollback. Stop, record exact resource IDs/state and request a separate destructive-action approval if cleanup is wanted.
- Failed migrations require diagnosis and a reviewed forward fix; never use a reset to conceal failure. Existing unrelated databases and merchant records remain untouched.
- A publish failure retains the previous live pointer. A provider upload failure remains private/pending; no public broken image or false successful publication. Preserve audit evidence.

## 13. Open questions and assumptions

**Confirmed in this conversation:** combined working-app direction selected; read-only official documentation/registry research approved; separate Singapore Supabase development project with no paid resources selected; 10 MB per-image input limit approved. M1 remains Accepted.

**Required before affected execution, not a reason to block writing this plan:**

1. Completed 2026-11-28: owner selected the connected organization with `USE CONNECTED ORG`; rechecked zero monthly cost, created `goody-verse-dev` (`nsbxedrbzdqikjowbusp`) in Singapore and verified ACTIVE_HEALTHY/PostgreSQL 17.12. No paid fallback or unrelated project use.
2. Owner privately supplies/sets the first admin identity and the approved environment credentials. Do not infer an administrator from the Git author identity or existing unrelated accounts. No secrets in docs/chat.
3. Completed: the separate token/font, auth/permission/bootstrap, environment/secret, implementation-download and free-resource permissions in §14 were explicitly approved. Preserve their exact boundaries; no broader authorization is inferred.

**Explicit initial limitations:** no real order-taking; preorder ordering not enabled; no low-stock marketing message until its threshold is confirmed; no schedule/import/customer/fulfillment features; no merchant contact/policy text invented. Unknown fees, VAT, gift/COD/return rules and provider accounts are requested when the later purchasing batch needs them. The selected brand name/tagline are planning-approved labels; runtime merchant details are populated/published through admin settings.

**Evidence checked:** M0's documented review of all 11 screenshots and source-priority corrections; current AGENTS/progress/decisions and relevant architecture/business/catalog/CMS/security/roadmap docs; installed Node/tooling; public package metadata. No packages, app code, database schema, credentials or cloud resources changed during this planning task.

**Primary implementation references (checked 2026-11-28):**

- [Better Auth Prisma compatibility](https://better-auth.com/docs/adapters/prisma), [password hash configuration](https://better-auth.com/docs/authentication/email-password), [pinned recovery-code source](https://github.com/better-auth/better-auth/blob/v1.7.28/packages/better-auth/src/plugins/two-factor/backup-codes/index.ts).
- [Prisma 7 client](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction), [Supabase Prisma guide](https://supabase.com/docs/guides/database/prisma), [connection choices](https://supabase.com/docs/guides/database/connecting-to-postgres).
- [Supabase private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), [standard upload guidance](https://supabase.com/docs/guides/storage/uploads/standard-uploads), [changelog](https://supabase.com/changelog.md), [pricing](https://supabase.com/pricing). Actual organization-specific cost is still unverified.
- [OTPAuth](https://github.com/hectorm/otpauth), [QR generator](https://github.com/soldair/node-qrcode), [Next font module](https://nextjs.org/docs/app/api-reference/components/font), [Next updateTag scope](https://nextjs.org/docs/app/api-reference/functions/updateTag).
- [Fraunces OFL](https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/OFL.txt), [DM Sans OFL](https://raw.githubusercontent.com/google/fonts/main/ofl/dmsans/OFL.txt). Registry sizes/versions were retrieved directly from registry.npmjs.org without downloading packages.

## 14. Owner decision

- [x] APPROVED   - [ ] APPROVED WITH CHANGES: ____   - [ ] REJECTED

Owner replied `APPROVED` on 2026-11-28 after the plan summary, then separately `APPROVED for all four scoped actions` to the setup prompt. They subsequently selected the connected organization with `USE CONNECTED ORG`. Zero monthly cost was rechecked; `goody-verse-dev` (`nsbxedrbzdqikjowbusp`) was created in Singapore and verified healthy on PostgreSQL 17.12, with empty public tables/no initial security lints. Private `.env.local` and app-only secrets are prepared without printing values. Provider connection/key and first-admin input remain prerequisites; no app schema migration or bucket creation has occurred yet.

Plan approval includes the narrowly scoped combined-checkpoint workflow exception in §2, the exact dependency list, development schema changes and the functional scope. It is **not** a blanket exception to AGENTS.md §1.7.

Separate, explicit permissions required before their respective operations:

- [x] Implement the exact already selected Paper & Pine tokens/fonts and the authentication, 2FA, action-permission, rate-limit and non-production owner-only bootstrap design described here.
- [x] Privately read/update only `.env.example` and `.env.local`, and generate/use ignored local test/TLS/bootstrap secrets without printing values or reading other environment files.
- [x] Fetch the exact planned npm/transitive/native packages, Prisma engine artifacts at binaries.prisma.sh and Fraunces/DM Sans build-time files at fonts.googleapis.com/fonts.gstatic.com; update the integration allowlist accordingly. No unreviewed downloader destinations.
- [x] Verify zero cost and create/connect only the proposed free Singapore development project/private bucket and dedicated local/CI test databases; no paid resources, production/staging migration, unrelated data access or deployment.

Record the owner's actual words/date when received. If any permission is withheld, stop the dependent work and obtain a revised plan; do not substitute fake persistence or weaker security while calling the app complete.

## 15. Admin-first content and visual impact (required for relevant tasks)

- **Creation/draft/preview/publish:** `/admin/products`, catalog/collection/media/inventory and CMS forms use typed validated services, real PostgreSQL records and private Storage. Guarded previews show drafts only to an assured admin. Published snapshots drive Home/Shop/Search/Product/Category/Collection/editorial/navigation/footer. A public visitor receives no draft JSON or media references.
- **Authorization/audit:** exact action set covers catalog read/create/update/preview/publish/archive, taxonomy/collection writes, inventory read/adjust, media read/upload/update/archive, CMS read/write/preview/publish, settings read/write/publish and audit read. Admin-only; customer/staff/guest get none. The owner bootstrap is development-only and one-time. Enrollment/verification outside `/admin` cannot mutate merchant content; every actual admin write is audited. Negative tests cover revoked sessions, blocked users, missing/replayed second factor, forged role fields, direct endpoints and cross-origin requests.
- **Media consistency:** bytes in private object storage, typed metadata/references/usage in DB; decoded/re-encoded/metadata-stripped images only. Pending/failed/archived assets cannot publish. Private preview and public-reference checks guard delivery. Archive is denied for referenced media; destructive cleanup stays excluded.
- **Visual changes:** yes—implement the selected centralized tokens/fonts only after separate explicit approval. Test actual foreground/background/focus pairs, restrained motion, 360px/tablet/desktop, keyboard and all feedback states. Historical dark styling and sample covers/claims are not shipped.
- **Owner independence:** after one-time approved infrastructure/admin setup, every real product, picture, stock entry, homepage section, menu and editorial/contact change in this batch is entered and published through admin. No SQL, CSV, source edit or deployment is required to add the next product or update its public content.

### Plan Amendment 1 — Patch vulnerable Prisma tooling dependency (2026-11-28)

**Status: APPROVED 2026-11-28.** Owner replied `Approved` after reviewing the amendment summary. The initial plan and four setup permissions remain approved; execute this exact scoped override and verify it before continuing.

**Finding:** Exact approved runtime installation succeeded (`added 181 packages`, audit initially clean). Exact approved development installation succeeded (`added 146 packages`, `audited 725 packages`) but npm audit now exits 1 with **three high-severity entries**: `effect`, its parent `@prisma/config`, and `prisma`. These are one advisory propagated through the toolchain, not three independent flaws. Installed `@prisma/config@7.10.1` pins `effect@3.20.0`. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) identifies a regular-expression denial-of-service issue in Effect's schema template-literal handling; affected versions are <=3.22.0 and the patched 3.x version is **3.22.1**. This finding is in the CLI/config dependency path; it must be fixed before declaring the batch checks green. No exploit or incident is asserted.

**Proposed exact change:** Add only this scoped npm override to package.json, then regenerate the lockfile with `npm install`:

```json
{
  "overrides": {
    "@prisma/config@7.10.1": {
      "effect": "3.22.1"
    }
  }
}
```

Keep Prisma CLI/client/adapter **7.10.1**, Better Auth **1.7.28**, all other approved direct pins, strict checking and the original scope. Do not use `npm audit fix --force` (which proposes Prisma 6.12.0), install Effect 4 (current latest is 4.1.7), suppress the advisory or weaken the audit gate. If the scoped 3.x override is incompatible, stop and propose a different reviewed amendment.

**Dependency:** Effect 3.22.1, transitive development/config dependency; purpose: patched schema implementation. MIT; registry unpacked size **27,163,807 bytes**, excluding its transitive dependencies. Metadata verified read-only; this patched version has not been installed. Existing approved registry download permission covers its source once the new override is explicitly approved.

**Files:** package.json, package-lock.json, this plan, docs/DEPENDENCIES.md, docs/PROGRESS.md and docs/DECISIONS.md only for this amendment. No DB/environment/service changes. No added source paths or test exclusions.

**Commands/tests after approval:** `npm install` respecting the unchanged direct pins and scoped override; `npm ls effect @prisma/config prisma`; `npm audit --audit-level=high`; a Node import/defineConfig smoke for `prisma/config`; `npx --no-install prisma --version`; then existing lint/format/type/unit checks. Continue the already approved schema work and require `prisma validate`, generation, real migrations and the full planned tests to prove CLI/client compatibility before checkpoint acceptance. Any unexpected new dependency resolution/peer/audit issue is reviewed rather than forced.

**Risk/rollback:** The override replaces an exact upstream internal pin with a later minor release in the same major. Compatibility is unproven until the stated checks pass. Keep the current source and lockfile history; no automatic reset/removal or destructive database rollback. A failed candidate stops work for a reviewed correction. No deployment/paid action is authorized.

**State when this amendment was proposed:** Shared money/content/link/Dhaka-time helpers and initial token/font/shell/UI source were written. **76 unit tests passed; lint and strict type-check exited 0.** Production build, contrast/browser/database/native compatibility checks and the full app were not complete. The separate Supabase organization-choice question was still pending; no development project/bucket, database connection, migration or secret/environment-file handling had occurred.

**Owner decision:** [x] APPROVED — [ ] APPROVED WITH CHANGES — [ ] REJECTED.

**Verified after approval:** The scoped override installed with one package changed; npm audit reports 0 vulnerabilities; Prisma configuration/CLI and native Argon2id/Sharp smoke pass. The foundation now passes 117 unit tests, 35 contrast pairs, strict lint/format/type/build checks, 24 production browser tests and 12 component browser tests (actual fonts, keyboard/focus, no external browser requests). These are partial batch results; persistence and the full admin-to-public workflow remain unfinished pending organization selection and private setup. See the interim report and memory for the current state.

### Plan Amendment 2 — Isolated local PostgreSQL test instance (2026-11-29)

**Status: APPROVED 2026-11-29.** Owner replied `Approved` after the amendment summary. This changes only the local test infrastructure specified in sections 2 and 6. The remaining approved app, schema, dependency and service boundaries stay in force.

**Finding:** The owner configured the Supabase session-pooler URI and secret key privately. Read-only authenticated checks succeeded. The separately approved public CA was downloaded and validated; PostgreSQL now connects with certificate and hostname verification enabled. The approved private image bucket exists with public access disabled and the planned normalized-object limits. The draft Prisma schema formats, validates and generates successfully; no application migration has run. Local `TEST_DIRECT_URL` and first-admin identity are not configured. PostgreSQL 18.0 binaries are installed, but credentials for the existing service have not been supplied. No password guessing or access to other credential files is permitted.

**Proposed change:** Instead of using the existing Windows PostgreSQL service, initialize one task-owned local test instance under ignored `.local/test-postgres/`, using the already installed `C:/Program Files/PostgreSQL/18/bin` tools. Bind only to `127.0.0.1:55432`; recheck the port before starting and stop if occupied. Do not install software, register a service, change the existing service, modify trust stores or access existing databases. Launch any background helper with its window hidden.

**Database and secret boundaries:** Create only the named `goody_verse_test` and `goody_verse_shadow` databases and task-specific setup/runtime roles inside this new instance. Require SCRAM password authentication from initialization. Generate strong setup/runtime credentials privately, pass them through environment/private input rather than visible arguments, and persist needed connection values only in ignored `.env.local` using the existing `TEST_DIRECT_URL` and `TEST_DATABASE_URL` names. Any initialization secret artifact stays ignored under the already approved local-secret handling scope. The application runtime retains restricted privileges. Verify cluster path, loopback endpoint and a task ownership marker before later setup/migration/test use. Do not repurpose an existing nonempty directory or database, weaken authentication, accept a reset prompt, or run automatic cleanup/destructive commands. Supabase remains the development database, with its separately restricted runtime role; it is not the automated test target.

**Files:** Implement the already planned `scripts/setup-test-db.ps1` and `scripts/check-db.ts`; adjust the already listed `prisma7.config.ts`, package scripts, environment validation, test configuration, `.env.example`, ignored `.env.local`, `.gitignore`, `docs/LOCAL_SETUP.md`, this plan, `docs/PROGRESS.md` and `docs/DECISIONS.md` where needed. Only paths already listed in this plan will be authored. Generated cluster files/logs are ignored artifacts, not source. No new dependency or authored source path is proposed.

**Commands after approval:** Recheck installed tool versions and the loopback port; run the reviewed setup script invoking `initdb` with SCRAM, `pg_ctl` with the verified local data directory/port, and the installed PostgreSQL role/database tools as required. Verify identity/ownership and restricted runtime permissions with `db:check`; use Prisma's reviewed diff/create-only/deploy workflow against the identified local test/shadow and approved cloud development targets. Never accept a database reset or grant cloud runtime database-creation rights. All original lint, format, strict type, unit, real-database integration, build and browser checks remain required.

**Risks and verification:** This instance consumes local disk/memory and requires an explicit setup/start step after reboot. Document its path/port/lifecycle. Local PostgreSQL 18 differs from the verified Supabase PostgreSQL 17; keep CI's isolated service on PostgreSQL 17 and perform the planned development migration/storage smoke without claiming unrun remote results. Test wrong credentials, loopback-only listening, ownership guards, migrations, schema/audit restrictions, stock concurrency and all planned auth/publication invariants. A port, initialization, TLS, ownership or migration failure stops the dependent operation rather than triggering a fallback or reset.

**Cost/services:** No downloads, paid resources, new cloud service or deployment. Existing separate environment/secret approval remains scoped to the approved files/artifacts. No changes to app roles, business rules, fonts or tokens beyond the existing approved implementation.

**Rollback:** If setup fails, preserve the ignored files and diagnostics without exposing secrets. Do not delete/reset the cluster, databases, files or roles automatically. A running task-owned helper may be stopped through its verified local control command; removing artifacts requires separate approval. Existing Windows services and Supabase data remain untouched by this amendment.

**Acceptance:** The owner need not know or reset the existing PostgreSQL service password; the isolated test instance is loopback-only, password-protected and ownership-verified; real integration tests run with restricted application credentials. No batch completion or milestone acceptance is implied.

**Owner decision:** [x] APPROVED — [ ] APPROVED WITH CHANGES — [ ] REJECTED. Owner replied `Approved` on 2026-11-29.

**Separate operational permission, 2026-11-29:** Owner subsequently replied `approved` to Prisma clearing/recreating only `goody_verse` inside the verified disposable local `goody_verse_shadow` database on `127.0.0.1:55432` for migration generation. This is the sole exception to the plan's reset/deletion exclusion. Never reset development, `goody_verse_test`, other schemas/databases, files or services. Verify task marker, local server identity and exact shadow target before the operation.

### Plan Amendment 3 — Official declarations for Better Auth's optional Bun database type (2026-11-29)

**Status: APPROVED 2026-11-29.** Owner replied `approved` after reviewing the amendment summary. Apply only this type-only dependency/resolution correction and verify it before continuing checkpoint 2.

**Finding:** Checkpoint 1 is verified and committed as `a1247d6`: three transactional migrations applied to local test/shadow and the exact Supabase development project; 21 DB tests and 143 unit tests pass; development has 31 RLS app tables, restricted runtime/public-role denials, no merchant/admin records and no security-advisor lints. Initial checkpoint 2 source was then authored within the approved file inventory. Importing the pinned Better Auth factory now exposes an unconditional declaration import at `node_modules/@better-auth/core/dist/types/init-options.d.mts:17`: `Database` from `bun:sqlite`. Strict type-check fails with **TS2307: Cannot find module 'bun:sqlite' or its corresponding type declarations**. This is a declaration needed for the library's optional database union; our runtime remains Node/PostgreSQL. Neither `bun-types` nor `@types/bun` is installed. Lint passes; the new auth source is not yet type/build/integration verified and no auth route or owner bootstrap has been exposed/run.

**Proposed exact dependency:** Add only **`bun-types@1.4.5` as an exact development dependency**. Official npm metadata: MIT; **5,829,987 unpacked bytes**, excluding dependencies. It contains declarations/documentation, not the Bun runtime. Its dependencies are `@types/node: *` and `undici-types: *`. Both are already installed as **22.20.7** and **6.21.0** respectively. Keep those versions through this narrowly scoped override in the existing overrides object:

```json
{
  "bun-types@1.4.5": {
    "@types/node": "$@types/node",
    "undici-types": "6.21.0"
  }
}
```

Keep the existing Effect override and every other direct pin. Do not install the additional `@types/bun` wrapper, Bun runtime, SQLite runtime/adapter or a different authentication version. Do not permit wildcard type dependencies to upgrade Node's declaration family.

**Compiler resolution:** Add only `"bun:sqlite": ["./node_modules/bun-types/sqlite.d.ts"]` alongside the existing `@/*` path mapping in tsconfig.json. This resolves the missing import to the full official SQLite declaration file without opting the application into all Bun globals. It is not an authored stub, empty module, `any` cast or suppression. Retain `strict`, `isolatedModules` and `skipLibCheck=false`; do not add source exclusions or change the Node runtime. Exact installed declaration compatibility must still pass the full checks; stop if it requires an unplanned workaround.

**Files:** package.json, package-lock.json, tsconfig.json, this plan, docs/DEPENDENCIES.md, docs/PROGRESS.md and docs/DECISIONS.md for this correction. Existing uncommitted checkpoint 2 source remains within the original plan's inventory; continue it only after the dependency correction is approved and verified. No applied migration file may be changed.

**Commands after approval:** Add the scoped override and run `npm install --save-dev --save-exact bun-types@1.4.5`; inspect the exact lockfile delta and `npm ls bun-types @types/node undici-types`; run `npm audit --audit-level=high`, lint, format, strict type-check, all 143+ units, 21+ real DB tests and production build. Verify that only the official SQLite declarations are resolved and no runtime Bun import is bundled. Then continue the already approved admin/sign-in work and its required negative-role, CSRF, rate, cookie, 2FA, bootstrap and browser tests. No audit force-fix, downgrade, new override family or weakened check is authorized if this candidate fails.

**Services/cost/secrets/database:** Existing approved npm registry download only after approval. No new destination, runtime, service, paid resource, database/schema/role change, secret-file read/write, message, push or deployment is added by this amendment. Existing scoped setup permissions remain unchanged. The separate owner bootstrap name/email/password question is still pending; do not invent identity or print values.

**Risks/acceptance/rollback:** Official cross-runtime declarations could expose additional TypeScript 6/Node 22 incompatibilities. Restrict resolution to SQLite and prove compatibility without suppressions; an unexpected declaration conflict, dependency resolution, license, audit or footprint problem stops for review. The added footprint remains subject to the original 1.5 GiB budget. No automatic package removal, reset, database cleanup or applied-migration rewrite. Preserve the verified checkpoint commit and current draft source if this candidate fails. Acceptance for this correction requires the exact package/type versions, strict compilation and stated checks to pass; it does not complete the batch or accept a milestone.

**Evidence:** Installed pinned Better Auth declaration; official npm package metadata read without downloading packages; official [Bun SQLite declarations](https://github.com/oven-sh/bun/blob/main/packages/bun-types/sqlite.d.ts) and [type package source](https://github.com/oven-sh/bun/tree/main/packages/bun-types). No package install or local declaration stub was attempted during this diagnosis.

**Owner decision:** [x] APPROVED — [ ] APPROVED WITH CHANGES — [ ] REJECTED. Owner replied `approved` on 2026-11-29.

**Amendment 3 verification, 2026-11-29:** Installed exactly bun-types 1.4.5; the lockfile adds only the root development-dependency entry and that package record (12 lines). Existing Node 22.20.7 and Undici 6.21.0 declarations are retained; only the official SQLite declaration resolves. Audit reports 0 vulnerabilities and installed dependencies total 847,282,414 bytes, below the 1.5 GiB budget. Strict lint/format/type-check, production build, 148 unit tests and 34 real database tests pass with the new auth source. No runtime Bun/SQLite was introduced and no check was suppressed. Checkpoint 2 remains incomplete: its full Windows browser run is 46 passed / 2 failed at WebKit's native SameSite reporting; an independent local HTTPS control reproduces the mismatch without app code. Owner bootstrap inputs remain pending. These browser failures do not reverse the verified type correction or complete the batch.

### Plan Amendment 4 — Narrow Windows WebKit cookie-inspection exception (2026-11-29)

**Status: APPROVED 2026-11-29.** Owner replied `approved` after reviewing the exact scoped exception. AGENTS §1.7 explicitly requires approval before disabling, skipping or weakening a test/security check; that separate approval now covers only the native SameSite comparison on Windows WebKit described below. Keep actual cookie headers, every remaining browser flow and native inspection on other platforms required. No application security policy changes are authorized by this amendment.

**Verified after approval:** All **54 browser tests pass (40.9s)** with the complete auth flows, actual browser response cookie attributes, native Secure/HttpOnly/host/path checks and exact platform annotation. Native cross-origin logout returns 403 and preserves session expiry/assurance in all six projects. Lint/format/types, 148 units and 34 DB tests also pass; the current source production build and unchanged 12 workshop checks passed before this test-only adjustment. No whole-test skip, retries, package update or runtime policy change. The Windows WebKit native SameSite coverage gap remains documented; Linux CI/Safari enforcement is not claimed. Checkpoint 2 can be saved as a working commit; owner bootstrap inputs and checkpoints 3–4 remain outstanding.

**Finding and reproducible evidence:** Current strict lint/format/types/production build pass, with 148 units, 34 real DB tests and 12 workshop browser tests passing. The full built-app suite is **46 passed / 2 failed (1.6m)**. Both failures are the first native SameSite inspection in WebKit desktop/mobile on Windows. API Set-Cookie inspection independently confirms SameSite=Lax; native flags remain Secure/HttpOnly. A separate ephemeral loopback HTTPS control on port 3199, using only `probe=nonsecret; Path=/; Secure; HttpOnly; SameSite=Lax` and no application, database or auth library, produced: Chromium Lax, Firefox Lax, WebKit None. This proves the observed mismatch is reproducible outside Goody Verse. It does not prove Safari's actual cookie enforcement or justify weakening application CSRF checks. No upstream fix or browser upgrade has been verified.

**Recommended exact adjustment after approval:**

1. In `tests/e2e/admin-auth.spec.ts`, capture the actual browser sign-in response and require its session Set-Cookie header to include **Secure, HttpOnly, SameSite=Lax, Path=/** and no Domain attribute on every browser/platform. Keep the existing API-response cookie-header assertion as well. Assertion failures must report only safe booleans, never cookie values.
2. Continue inspecting the native cookie jar for existence, Secure, HttpOnly and the expected host on every engine. Retain the native **SameSite=Lax** assertion for Chromium/Firefox on Windows and every engine on Linux/macOS. Exempt **only `process.platform === "win32" && browserName === "webkit"`** from that single native SameSite comparison, with an explicit test annotation describing the coverage limitation. Do not skip/mark expected-failure the whole test, omit a project, retry away a failure, modify browser files or change the real cookie configuration. The remaining enrollment/recovery/admin/logout flow must run on Windows WebKit.
3. Add a native-browser cross-origin POST denial test using an intercepted loopback `https://localhost:3100` control document and the actual `https://127.0.0.1:3100` admin endpoint. Use only fake test identities. Require HTTP 403 and unchanged session expiry/authorization state after a forged logout attempt. This exercises the server's independent Origin/Fetch-Metadata defense even when a browser supplies cookies. No external website is contacted.
4. Keep Linux CI's full native SameSite assertion. Prepare/run only local tests under this amendment; the current feature's remote CI still needs a separately reviewed feature push. Do not claim Safari enforcement or Linux CI verification from Windows results. If another platform fails, stop and diagnose rather than widening the exception.

**Files:** The already listed `tests/e2e/admin-auth.spec.ts`, this plan, `docs/LOCAL_SETUP.md`, `docs/03-architecture.md`, `docs/reports/2026-11-28-working-app.md`, `docs/PROGRESS.md` and `docs/DECISIONS.md` for the scoped adjustment/results. All remaining checkpoint 2 source stays within the original approved inventory. No new authored path, dependency, package/browser version, runtime cookie policy, auth/permission policy, schema or business-rule change is proposed.

**Commands/tests:** Lint/format/strict type-check, 148+ units and 34+ isolated DB tests; production build if source changes require it; full HTTPS production browser suite with all six existing projects plus the new cross-origin case; workshop regression as justified by changes. Require the whole auth flow and wire-header checks on every engine, native inspection outside the exact exception and 403/no-mutation evidence. Then save checkpoint 2 as a working commit only after its verification passes, and continue the already approved catalog/media/CMS checkpoints. This is not approval to mark the original M5 Accepted or the whole batch complete.

**Secrets/services/cost/data:** Existing private local certificate and fake fixture/test-key permissions only. No owner bootstrap until the private chosen inputs are supplied. No new destination, download, installation, paid resource, real message, production/staging operation, push or deployment. No data/file/branch deletion or reset. Existing cloud schema/storage remain untouched by these tests.

**Risk and acceptance:** Windows WebKit's native SameSite reporting/enforcement remains an explicit local testing gap. HTTP-header correctness and CSRF denial are complementary evidence, not a claim that this browser implements SameSite correctly. Keep the gap in the report until strict native inspection passes on an appropriate platform. No checkpoint/batch completion claim while other failures remain. If the proposed tests fail, preserve the evidence and stop; do not add unsafe-eval, weaken Origin checks or change cookies to None.

**Rollback:** Preserve the existing failing assertion and verified commit **44bd1f8**. If the owner rejects this adjustment, leave the tests unchanged and the checkpoint open. Any future alternate browser/toolchain update needs its own concrete approved amendment; no automatic package removal, reset, applied-migration rewrite or destructive cleanup.

**Owner decision:** [x] APPROVED — [ ] APPROVED WITH CHANGES — [ ] REJECTED. Owner replied `approved` on 2026-11-29.
