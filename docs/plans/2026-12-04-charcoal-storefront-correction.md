# Plan: Reference-led charcoal storefront correction

**Date:** 2026-12-04 (Asia/Dhaka)

**Milestone:** Correction of the unaccepted working-app batch, focused on M2 and core M14 presentation; no original milestone is marked Accepted.

**Branch:** feat/charcoal-storefront-correction (create from 944c262 after approval)

**Status:** PLAN APPROVED on 2026-12-04; separate AGENTS section 1.7 theme approval explicitly granted on 2026-12-05: APPROVED for the theme changes. Implementation and verification complete; owner ACCEPTED on 2026-12-05.

## 1. Goal

Reconstruct the existing storefront using the owner's screenshot layouts and charcoal colors. Preserve working catalog/admin/database functionality, and make future client-requested theme changes possible through centralized presets instead of page rewrites.

The owner explicitly selected the screenshot charcoal direction on 2026-12-04 and requested later client changeability. This supersedes the previous light-theme direction; it is not acceptance of the previous delivery. Implementation still follows the approval protocol.

## 2. Scope

**In scope:**

- Use all 11 screenshots as the structural reference. Correct the existing Home, Shop, Category, Collections, Product, Search and editorial views. Document the remaining screenshot features in a route-by-route feature map.
- Default to a new `charcoal` preset. Retain the exact previous `paper-pine` colors as a selectable alternate. One typed central selector controls the root theme attribute. A later client request changes the selector/preset/font module, without editing individual pages. No environment variable, database setting, public theme toggle or arbitrary CSS input is needed.
- Keep Fraunces + DM Sans in the existing centralized font module. This request switches color direction; it does not authorize an invented replacement font. Correct storefront heading sizes, weight, line lengths and spacing to match the references' proportions; keep all dimensions centralized.
- Reference measurements: dominant JPEG colors are #0D0D0D, #222222 and #444444. Desktop screenshot inner content is approximately three-quarters of the viewport. Use a dedicated storefront container and compact headings rather than the current oversized generic page composition. Admin keeps its usable form/table widths while adopting the shared theme.
- Header: compact wordmark, visible Home/Shop/Categories/Sale/Collections navigation, active-page indication, compact expandable search and mobile drawer. Show published CMS links safely. Favorites/customer/cart utilities remain explicitly missing until their actual flows are built; do not link them to admin sign-in, fabricate counters or present dead buttons as working features.
- Footer: restore the multi-column brand/customer-care/shop/social composition and bottom rule. Render published menu groups and confirmed contact details; do not invent policy copy, business claims or contacts. Keep usable empty-store presentation.
- Home: balanced two-column hero, bounded photographic area, eyebrow, primary/secondary actions, separate announcement treatment, four-column collection/product/category arrangements, section-heading/View-all alignment and editorial content composition. Everything merchandising-related remains admin-managed and published-only. Do not hard-code sample product titles or create production merchant records to fill the layout.
- Add optional homepage `eyebrow`, `secondaryCtaLabel` and `secondaryCtaHref` fields with backward-compatible defaults to existing JSON revisions and guarded editor/preview/public rendering. Existing primary CTA fields serve section View-all actions outside hero sections. No relational schema migration or unsafe revision rewrite. Validate paired labels/destinations; preserve older snapshots/drafts.
- Shop/search/category/collection results: persistent desktop filter sidebar, three product columns within the reference-sized content area, compact sort/results row, mobile filter bottom sheet, readable cards, breadcrumbs and numbered pagination. Support nine-result public listing pages while retaining existing 12/24/48 server options for prior callers and tests. Existing server price/stock/filter URL validation stays authoritative.
- Product: left gallery; right edition/title/author/price/stock/options, followed by aligned specifications and structured description. Use selectable option cards/native controls with keyboard support and correct live price/stock/images. Related products may use existing published category/type relations, without claiming a sales-based recommendation. No purchase, rating, delivery promise or review control is fabricated.
- Category: distinct Books and Stationery groups, published images, names and actual published-product counts. Collections: featured split-panel treatment plus smaller collection cards using the existing featured flag and real counts. No fake bestsellers or popularity numbers.
- Add a functional `/sale` catalog view using only existing published active variants with a genuine compare-at reduction, priced by the existing sole pricing entry. No campaigns, coupons, countdown, new discount calculation, fabricated percentage or new monetary policy. Add the real route to the proxy's application entrypoints. Clearly distinguish this limited sale listing from the future campaign engine.
- Preserve current auth, admin 2FA, exact permissions, audit records, private media, integer money and draft/publication boundaries. Do not change their logic.
- Build a feature map for all 11 references: implemented, corrected here, still missing, and required roadmap dependencies. Missing cart/favorites/customer account/checkout/payment/reviews/newsletter/bestseller functions remain plainly recorded, rather than implied complete by navigation or test totals.
- Create representative visual evidence in the isolated browser test environment through guarded admin forms and technical fixtures. Capture reference-matched desktop/mobile/tablet views and review them alongside the supplied images. Real development merchant content is neither seeded nor overwritten. Empty-store review is separate from populated-layout review.
- Update current design instructions to record the owner's charcoal override and the retained alternate preset. Historical plans/reports retain their original decisions and are clearly superseded by the dated correction.

**Out of scope:**

- Cart/favorites persistence, customer registration/recovery/social login, checkout/orders/payments, review/Q&A/newsletter submissions, sales-based bestsellers, promotions/gifts/coupons, schedules, courier/email/SMS or production integrations. These need their own approved implementation plans and business prerequisites.
- An admin theme editor, public light/dark toggle, new font downloads, new dependencies, paid services, image-generation jobs, external search or tracking.
- Database schema changes/migrations, owner credential changes, new bootstrap, cleanup/deletion, resetting fixtures, push/merge/release/deployment, changing permissions/security rules or relaxing existing checks.

## 3. Files

**Create:**

- `docs/plans/2026-12-04-charcoal-storefront-correction.md` (this planning artifact)
- `docs/storefront-feature-map.md`
- `docs/reports/2026-12-04-charcoal-storefront-correction.md`
- `src/config/themes.ts`
- `src/styles/themes/charcoal.css`
- `src/styles/themes/paper-pine.css`
- `src/app/sale/page.tsx`
- `tests/unit/theme-presets.test.ts`
- `tests/e2e/storefront-design.spec.ts`

**Change:**

- `AGENTS.md` - dated owner theme override only; do not alter the approval/security protocol.
- `START-HERE.md`, `README.md`, `design/reference/README.md`
- `docs/01-brief-and-scope.md`, `docs/03-architecture.md`, `docs/05-design-system.md`, `docs/06-pages-spec.md`, `docs/08-security-testing-launch.md`, `docs/09-roadmap.md`, `docs/11-admin-cms-and-media.md`, `docs/12-visual-direction-and-motion.md`, `docs/13-admin-operating-guide.md`, `docs/KNOWN_DESIGN_ISSUES.md`, `docs/OWNER_INPUTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`
- `prompts/00-kickoff.md`, `prompts/06-resume-session.md`, `prompts/09-client-brand-change.md` - align active theme instructions; preserve historical decisions.
- `src/styles/tokens.css`, `src/styles/globals.css`, `src/styles/components.css`
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/shop/page.tsx`, `src/app/search/page.tsx`, `src/app/product/[slug]/page.tsx`, `src/app/category/page.tsx`, `src/app/category/[slug]/page.tsx`, `src/app/collections/page.tsx`, `src/app/collections/[slug]/page.tsx`, `src/app/[pageSlug]/page.tsx`
- `src/components/shop/header.tsx`, `src/components/shop/mobile-menu.tsx`, `src/components/shop/footer.tsx`, `src/components/shop/product-card.tsx`, `src/components/shop/catalog-filters.tsx`, `src/components/shop/product-gallery.tsx`, `src/components/shop/variant-selector.tsx`, `src/components/shop/content-blocks.tsx`, `src/components/shop/price.tsx`
- `src/components/ui/search-input.tsx`, `src/components/ui/breadcrumbs.tsx`, `src/components/ui/pagination.tsx`, `src/components/ui/image-with-fallback.tsx`, `src/components/ui/content-section.tsx`, `src/components/ui/drawer.tsx`, `src/components/dev/components-showcase.tsx`
- `src/components/admin/content-editor.tsx`, `src/app/admin/content/preview/[type]/[id]/page.tsx`
- `src/server/cms/schemas.ts`, `src/server/cms/admin.ts`, `src/server/cms/publication.ts`, `src/server/cms/public.ts`
- `src/server/catalog/schemas.ts`, `src/server/catalog/public.ts`, `src/proxy.ts`
- `src/lib/contrast.ts`, `scripts/check-contrast.ts`
- `tests/unit/contrast.test.ts`, `tests/unit/content-validation.test.ts`, `tests/integration/catalog-publication.test.ts`, `tests/integration/cms-publication.test.ts`
- `tests/e2e/scaffold.spec.ts`, `tests/e2e/public-catalog.spec.ts`, `tests/e2e/admin-cms.spec.ts`, `tests/e2e/admin-publishing.spec.ts`, `tests/helpers/accounts.ts`, `tests/helpers/media.ts`, `tests/components/ui.spec.ts`

`src/config/fonts.ts` remains the single font control point; no font change is planned. Existing generated `next-env.d.ts` is preserved/excluded from task commits. Ignored test screenshots/results may be appended under `.local/` without destructive cleanup. No original screenshots are edited.

**Delete:** None.

## 4. Database changes

No table/column/index/constraint changes and no migrations in any environment. New optional homepage fields live in the existing validated JSON revision structure. Read old revisions with defaults; save/publish creates new revisions through existing guarded/audited services. Never mutate old snapshots or published content automatically.

Only isolated browser/integration fixtures are written during automated verification. Existing ownership/loopback/database guards remain. Do not change real development catalog/CMS records without owner entry through admin.

## 5. Dependencies

| Package | Why | License | Size |
|---|---|---|---|
| None | Existing Next/React/CSS/Zod/Prisma/Playwright/Sharp tooling suffices | Not applicable | 0 additional package bytes |

Use CSS transitions and existing local fonts. No icon package; simple inline SVG UI symbols use currentColor and accessible names where needed.

## 6. Commands that will be run

- Read-only `git status`, `git diff`, `git log`, `rg`, file reads, image metadata/color measurements and reference/preview inspection.
- After approval: `git switch -c feat/charcoal-storefront-correction` from verified 944c262, preserving the existing generated-file change.
- `npx --no-install prettier --write <listed changed files>`; `npm run format:check`; `git diff --check`.
- `npm run lint`; `npm run typecheck`; `npm run check:contrast`; `npm run test:unit`; `npm run test:integration`; `npm run build`.
- `npm run db:check:test`; if the already-owned helper stopped, the previously approved non-resetting `npm run db:setup:test`.
- `npm run test:e2e` plus focused `--grep`/`--project` runs for changed functionality; `npm run test:components -- --output=.local/component-results`.
- `npm run preview:https -- --port 3000` or `npm run dev:https`; test wrappers use approved 3100/3200 ports. Coordinate preview refresh without losing data/session state.
- Small local Node/Playwright read-only diagnostics, screenshot captures and private-value/path scans; no new hosts or packages. Existing generated local CA verification remains intact.
- Stage only reviewed listed files; Conventional Commits for verified working steps on the task branch. No push/merge/deploy.

## 7. Environment variables and secrets needed

No new variables/secrets. Existing `APP_ENV`, `DATABASE_URL`, `TEST_DATABASE_URL`, `TEST_DIRECT_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BASE_URL` and ignored test/TLS artifacts remain as previously authorized. This correction does not need to inspect or modify `.env*`, bootstrap inputs, credentials or production settings. Existing approved scripts load their configuration privately. No secret is printed or committed.

## 8. External services touched

Existing approved Goody Verse development PostgreSQL/private media reads through the local app only; automated mutation uses the isolated test database/storage. No new resource/account/policy, real message, payment, paid service or production operation. Builds may use existing approved official font hosts/cache. No new external network destination.

## 9. Risks and how they are handled

- Theme request conflicts with earlier light-theme text: record the latest explicit owner choice in active source-of-truth documents, preserving historical evidence. Obtain the separate design-token approval required by AGENTS section 1.7 before implementation.
- JPEG samples are approximate, and old gray text is too faint: match dominant charcoal surfaces/composition; retain or exceed WCAG contrast. Do not copy screenshot count/badge/placeholder defects.
- Palette proposal: background #222222; alternate/header/footer #0D0D0D; surface #292929; raised surface #333333; decorative border #5E5E5E; primary text #F1F1EF; muted text #B8B8B5; link/focus accent #E9E9E9; accent hover #FFFFFF; accent-soft #303030; accent-contrast #0D0D0D; sale #E4BD9D; success #A5D5B3; warning #E5C987; danger #F2A8A8; dark overlay rgba(0,0,0,0.70). Gray buttons use explicit semantic button roles (#444444 background, #555555 hover, #F1F1EF text), distinct from text-link colors. The Paper & Pine preset retains its existing values and green buttons. Final enabled-state combinations must pass the unchanged minima; if these proposed colors fail, stop and present an amendment rather than waive contrast checks.
- Read-only proposal precheck: all 35 existing contrast pairs pass for the proposed charcoal values; gray button text is 8.61:1 and hover text 6.59:1. This is palette planning evidence only, not a claim that the unimplemented theme/layout passes browser review.
- Multiple presets can invalidate the current flat CSS-token scan: each preset owns one separate file; validate both individually and reject missing/duplicate required roles. Extend checks for new button roles without lowering current thresholds or removing existing pairs.
- Empty database cannot demonstrate populated design: use isolated admin-authored test fixtures for the visual evidence and test the genuine empty store separately. Never seed real merchant claims or expose fixtures in the owner's real shop.
- CMS defaults can change old content: old fields remain valid, new fields default empty and do not rewrite existing revisions; automated round-trip/publication tests cover both revisions.
- Layout changes can break controls/focus: check desktop/sidebar and mobile/bottom-sheet controls, URL persistence, focus restoration, 360px overflow and image aspect ratios. Preserve hydration guards and on-demand navigation.
- Nine-item paging/sale filtering/counts must remain consistent: count/page/facet reads are published-only, stable and server-validated; compare-at filtering cannot leak saved draft values or compute a second price.
- Temptation to fill missing screenshot features with fake controls/data: feature map and explicit unfinished roadmap rows; no invented counts, reviews, promises, sale deadlines or cart/account behavior.

## 10. Test plan

- Unit: both complete presets/selector validation, unchanged contrast minima plus button/input/focus roles, no unknown theme injection, old/new homepage parsing and paired CTA validation. Retain pricing tests unchanged.
- Integration: old CMS snapshots parse safely; new hero fields save/preview/publish privately and audit correctly; invalid paired CTAs fail; guest/customer/staff exact permission negatives remain. Sale/count/pagination/related/category counts use published revisions, source price projection and active variants, with saved-draft/republish/archive/concurrency coverage. No migration or auth-policy change.
- End-to-end: admin-authored hero with two actions and eyebrow, section View-all links, published menu/footer grouping, three-column desktop results/sidebar; mobile bottom sheet and keyboard escape/focus; URL filters/sort/numbered pagination; edition/option keyboard cards and correct image/price/stock; real sale reductions and empty sale state; old drafts remain private. Run full existing auth/CSRF/role/media/audit flows rather than suppress failures.
- Visual: representative desktop 1280px plus reference-proportion checks, 768px tablet, 360px phone; ordinary and reduced motion. Use isolated real form uploads, screenshots and explicit checks of header height, container proportion, hero balance, cover ratios, title scale, sidebar/grid alignment and footer columns. Chromium diagnostic screenshots stay separate from functional checks because installed Firefox/WebKit screenshot tooling injects a style blocked by CSP; all three engines keep all functional/security/console assertions.
- Manual owner review: compare Home, Shop, Product, Category and Collections with corresponding supplied screenshots in the charcoal preset; exercise navigation/search/mobile filters; check alternate Paper & Pine preset via the central selector in the local review workflow; publish a changed hero through admin and confirm appearance updates without deployment. Full handoff includes working URLs, click steps and an honest feature map.

## 11. Acceptance criteria

- [x] The default preview clearly follows the charcoal reference surfaces, compact header, typography proportions and page composition rather than the previous generic layout.
- [x] Both `charcoal` and `paper-pine` are complete centralized presets; one documented selector switches the theme, and future branding changes need no page-by-page edits. No arbitrary browser/admin CSS editor.
- [x] Existing browsing pages, responsive sidebar/sheet, Product option layout, grouped categories/featured collections and multi-column footer have explicit reference comparison evidence.
- [x] Hero eyebrow/two actions and section actions are admin-managed, backward compatible, permission-tested and publication-safe.
- [x] Sale is a real published compare-at listing, with no invented promotion/bestseller/order functionality.
- [x] No broken utility/menu links or fake cart/account counters are presented as completed features; all 11 reference screens have an accurate implementation/dependency map.
- [x] Both presets pass required contrast, keyboard, 360/768/1280px, loading/empty/error and reduced-motion checks; build/types/lint/format/unit/integration/browser/component checks pass with actual output.
- [x] No secret, new package, real merchant write, schema change, data deletion, security relaxation, paid operation, push or deployment.
- [x] Docs/memory/report reflect the rejected prior visual delivery and the new direction; the owner approved the corrected appearance and replied Accepted on 2026-12-05. No automatic next milestone.


## 12. Rollback

Keep 944c262 and historical task branches intact. A visual fallback is a single central selection of the retained Paper & Pine preset. If code rollback is needed, propose targeted revert commits, not reset/force-push/deletion. No database cleanup is necessary; preserve every revision and fixture. No stored content is automatically republished to roll back a theme.

## 13. Open questions and assumptions

- Direction resolved: the owner's 2026-12-04 reply says to switch to screenshot charcoal and retain future client changeability.
- Interpret changeability as centralized developer-controlled presets/font modules, consistent with the earlier client-branding requirement. A public toggle or admin theme editor is not requested by this plan.
- Existing fonts remain Fraunces/DM Sans; screenshot serif/sans hierarchy is followed through composition/scale, not an unapproved font substitution.
- Missing commerce/customer/marketing features are not implicitly authorized by a color change. Their exact gaps/dependencies will be visible in the feature map and handoff; this task cannot be called a complete e-commerce app.
- Real hero/product photography and business/policy copy remain owner inputs. They are not prerequisites to correcting the populated test layout, but real shop content must come through admin.
- If a required file/service/business rule is missing from this inventory, stop for an amendment; no unrelated refactor.

## 14. Owner decision

**Final sign-off:** Owner replied `Accepted` on 2026-12-05. This correction is closed; no next milestone is authorized.

- [x] APPROVED - owner replied `approved` on 2026-12-04.
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED
- [x] Separate AGENTS section 1.7 approval (2026-12-05, owner: APPROVED for the theme changes): implement the specified default charcoal palette/new semantic layout/button tokens, retained Paper & Pine preset, centralized selector and unchanged centralized fonts. This is separate from approving the plan; no other sensitive action is authorized.

## 15. Admin-first content and visual impact

The presentation connects existing guarded admin catalog/media and CMS services to Home/Shop/Product/Category/Collection/Search/Sale/editorial routes. New optional hero fields use the same save/private-preview/publish/audit workflow. Exact CMS/catalog/media permissions and current-session 2FA checks remain unchanged and are tested negatively. Media keeps existing object-storage references, normalization, draft privacy and append-only history; no cleanup occurs. Theme/layout tokens change only under the separate recorded approval. The owner continues all actual catalog/copy/image/menu/contact edits through admin with no SQL, CSV or deployment.
