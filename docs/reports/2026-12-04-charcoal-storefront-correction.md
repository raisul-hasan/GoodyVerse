# Report: Reference-led charcoal storefront correction

**Plan:** docs/plans/2026-12-04-charcoal-storefront-correction.md
**Branch:** feat/charcoal-storefront-correction
**Date:** 2026-12-05 (Asia/Dhaka)
**Status:** ACCEPTED by the owner on 2026-12-05.

## 1. What was done

- Switched the default to the approved charcoal palette, near-black header/footer and gray buttons. Retained the exact Paper & Pine alternate. A typed selector in `src/config/themes.ts` controls the root preset. Fraunces/DM Sans stay in the existing single font module.
- Rebuilt compact navigation, active links, expandable keyboard search, mobile menu, grouped footer, desktop sidebar/three-column results, mobile bottom-sheet filters, nine-result pages and numbered pagination. Shop/Sale have the reference-style dark heading band.
- Reworked Home hero/actions, section View-all alignment and four-column curated grids; Product gallery/right-hand information/native radio options/specifications/related published items; grouped Books/Stationery categories; featured split-panel collections and smaller cards. Real published data supplies counts, images, copy, menus and contact details.
- Added optional CMS eyebrow and secondary-action fields with legacy defaults, guarded draft/preview/publication and immutable revision tests. Incomplete secondary actions cannot publish.
- Added genuine Sale reads from published active compare-at reductions through the existing sole pricing function. Matching edition filters, stock, sort and displayed Sale from-price remain consistent.
- Recorded all 11 screenshots in `docs/storefront-feature-map.md`. Cart/favorites/customer accounts/checkout/orders/payments/reviews/newsletter/bestsellers remain unfinished. No dead utility controls, fake counts, testimonials or campaign timers were added.

## 2. Files changed

- Central theme config and two new preset files; shared tokens/styles; root shell and existing public pages/components; new Sale route.
- Existing catalog schemas/read service and CMS schema/publication/editor/private preview; no database migration or security-policy changes.
- Contrast script, unit/integration/browser tests and isolated form-authored layout fixtures. The functional step is saved as `2346aae`; the verified theme/layout correction is saved as `6285a01`.
- Active design/architecture/roadmap/admin guide/instruction documents, feature map, approved plan, PROGRESS and DECISIONS. Historical delivery records remain historical.

## 3. Deviations from the plan

None. The owner approved the plan on 2026-12-04 and separately replied **APPROVED for the theme changes** on 2026-12-05. No extra packages, production records, schema changes, private environment-file inspection, paid resources, deployment or push.

Apply design skills within the approved existing repository/runtime/file scope. Technical layout covers are labeled fixtures uploaded through guarded forms into the isolated test database/storage. No generated production artwork or new template. The approved report contains visual QA instead of an unlisted root report file.

## 4. Test results

Current verified output:

```text
Build: Compiled successfully; TypeScript completed; all 25 build pages generated.
Lint: exit 0, max-warnings=0.
Type-check: Types generated successfully; tsc --noEmit exit 0.
Format: All matched files use Prettier code style!
Unit: Test Files 10 passed (10); Tests 161 passed (161).
Integration: Test Files 7 passed (7); Tests 59 passed (59).
Contrast: charcoal 37/37; paper-pine 37/37 contrast pairs passed.
Component workshop: 12 passed (39.6s).
Final focused Chromium-desktop / Firefox-mobile layout run: 4 passed (1.1m).
First full production browser run: 131 passed, 1 failed (8.3m).
Failure: new Firefox fixture raced an editor refresh with a full-page goto.
Focused correction verification: 4 passed (1.1m).
Final full regression after correction: 132 passed (8.1m).
```

No assertion, lint rule, permission check, CSP, TLS/database guard or test is disabled. Every engine retains functional/security assertions. Optional screenshots use Chromium because the installed Firefox/WebKit screenshot preparation injects an unnonced stylesheet blocked by CSP. The existing approved Windows WebKit native SameSite inspection exception remains unchanged.

Browser review reproduced and fixed a Firefox 418-424px minimum grid track inside a 360px collection page, using `minmax(0, 1fr)` and wrapping child content. Search Escape now closes the dialog and restores the trigger even when a nonempty native search field would consume Escape. The image-picker test uses click plus a closed-dialog assertion because a single selection immediately unmounts its checkbox. The ten-book fixture now checks publication completion and follows the real Products / Add product navigation rather than racing an immediate full-document goto against a scheduled refresh. Visual review also corrected a secondary hero heading specificity conflict, with an explicit 32-44px title-size assertion.

## 5. How the owner can check it

1. Open **https://127.0.0.1:3000/**, then `/shop`, `/category`, `/collections`, `/sale` and `/search`. This is the real development project. It remains empty until actual merchant content is entered through admin.
2. Compare the charcoal header, background, buttons and footer to the supplied references. Home/Shop/Categories/Sale/Collections are real links; the active route is underlined.
3. Open the header search, enter a title/author/ISBN, submit, then reopen and use Escape. At 360px open Menu and Filter and sort; Escape returns focus to the trigger. Desktop filters remain alongside the results.
4. Sign in privately at **https://127.0.0.1:3000/sign-in/admin**. Complete authenticator enrollment if still pending. Add actual books, photos, categories, variants and stock through the existing forms; Save Draft, Preview and Publish. Do not paste private login or recovery values into chat.
5. In Content / Homepage, enter an eyebrow, primary action and optional paired secondary action. Publish and reload Home. Selected product/category/collection sections use the primary action as their View-all link.
6. Open a published product, use Tab and arrow keys on its option cards, and check price, stock, SKU and images. Product records with genuine compare-at reductions also appear in Sale.
7. Review the isolated populated captures listed below separately from the empty development shop. They demonstrate layout with technical fixtures and are not production catalog content.
8. For a later approved client request, change the single `siteTheme` selector in `src/config/themes.ts` to `paper-pine`; keep all color edits in the chosen preset and fonts in `src/config/fonts.ts`. No page rewrites or content/data changes are required. Rebuild/check both presets before accepting a branding revision.

Read-only actual development preview checks: Home/Shop/Category/Collections/Sale all returned HTTP 200, root theme charcoal, no horizontal overflow at 1280px and no public page/console errors.

## 6. Known issues and shortcuts

- The correction is browsing/admin/CMS presentation, not a complete commerce app. The feature map lists every missing reference feature and its roadmap dependencies.
- Real development catalog/homepage content is not seeded. Merchant photos/copy/menu/contact/policy entries remain owner-managed. Unconfirmed policies and contacts stay absent. The footer therefore has fewer populated columns before those records exist.
- Technical covers and identifier-bearing copy demonstrate image loading, grid density and responsive behavior; they are not a substitute for the client's actual photography/content. Book images intentionally retain the approved 2:3 ratio even where historical gray placeholders differ.
- The isolated database retains old test revisions and valid technical records. Captures of a named Home section avoid conflating retained independent test sections with a single merchant homepage. No records, assets or history were deleted.
- Customer/cart/payment/review promises and low-contrast screenshot details are deliberately absent until their actual approved implementation/data exists. Owner visual acceptance remains required.

## 7. Proposed next step

Owner reviews the corrected appearance and admin/public workflows, requests fixes or replies ACCEPTED. Preserve the original milestone statuses. Only after acceptance and a confirmed next task should another plan begin.

## 8. Docs updated

PROGRESS, DECISIONS, design-system/motion instructions, architecture/page/roadmap/testing/admin guide, OWNER_INPUTS, known issues, reference README, active prompts and feature map now record the dated charcoal override, retained alternate and unfinished scope. Approval/security protocol remains unchanged.

## Admin/publishing/branding verification

- Admin form flows cover product with author/category, upload, variants, opening inventory, private preview, publish and collection; CMS hero/two actions/curated sections and navigation/contact publication.
- Public queries consume current published snapshots, never saved private edits or historical membership tables for counts. Database tests cover draft isolation, republication, archive, concurrency, integer prices and exact permission denials.
- Guest/customer/staff negatives, mandatory current-session 2FA, audited writes, private media and CSRF checks remain enabled.
- No merchant data required SQL/CSV. Local test identity setup is isolated scaffolding; all visual catalog and CMS content is entered through the guarded browser forms.

## Visual comparison evidence

Reference sources: all 11 original files in `design/reference/`; Home, Shop, Product, Category and Collections are the active reconstructed pages. Missing screens stay in the feature map.

| Dimension | Observed implementation | Difference or limit |
|---|---|---|
| Color | Page #222222, section/header/footer #0D0D0D, gray buttons #444444; both palettes pass 37 contrast pairs | Muted text/control boundaries are deliberately more readable than JPEG gray text |
| Typography | Central Fraunces/DM Sans; compact storefront title and section/card roles | Approved fonts retained; no invented substitute font download |
| Layout | Compact header; roughly three-quarter-width desktop inner content; 13rem sidebar + three result columns; nine cards/page; four home cards; split hero/product/featured collection | Original gray cover placeholders replaced only in isolated evidence; no fake purchase controls |
| Responsive interaction | Native GET filters/sort, numbered links, bottom sheet, native radio options, Escape/focus restoration | 360/768/1280 captures; all engines run native desktop/mobile functional checks |
| Content | Published metadata/media and genuine option reductions/counts | Client photography, copy, business contacts/policies and commerce flows still required |

Final visual evidence explicitly waits for streamed content, loaded fonts and decoded images. Earlier timing diagnostics are retained separately; they are not the review evidence. These 24 decoded captures use the final build and isolated form-authored content:

| View | Desktop | Phone |
|---|---|---|
| Charcoal Shop | [1280px](../../.local/visual/proof-shop-charcoal-1280-1796422500553.png) | [360px](../../.local/visual/proof-shop-charcoal-360-1796422500553.png) |
| Alternate Paper & Pine | [1280px](../../.local/visual/proof-shop-paper-pine-1280-1796422500553.png) | [360px](../../.local/visual/proof-shop-paper-pine-360-1796422500553.png) |
| Hero | [1280px](../../.local/visual/proof-hero-1280-1796422500553.png) | [360px](../../.local/visual/proof-hero-360-1796422500553.png) |
| Home products | [1280px](../../.local/visual/proof-home-products-1280-1796422500553.png) | [360px](../../.local/visual/proof-home-products-360-1796422500553.png) |
| Product | [1280px](../../.local/visual/proof-product-1280-1796422500553.png) | [360px](../../.local/visual/proof-product-360-1796422500553.png) |
| Featured collection | [1280px](../../.local/visual/proof-collection-1280-1796422500553.png) | [360px](../../.local/visual/proof-collection-360-1796422500553.png) |
| Books category image | [1280px](../../.local/visual/proof-category-0-1280-2e6263c6.png) | [360px](../../.local/visual/proof-category-0-360-2e6263c6.png) |
| Stationery category image | [1280px](../../.local/visual/proof-category-1-1280-2e6263c6.png) | [360px](../../.local/visual/proof-category-1-360-2e6263c6.png) |

Matching 768px files are retained beside these captures. Category photo evidence was created and published through the same guarded inline editor/upload form. Both groups display truthful zero product counts; the ten-book category/collection tests separately prove populated counts. No merchant record was changed. Local artifacts are intentionally ignored by Git and remain on this workspace.

Observed desktop geometry: compact header about 69px tall; storefront shell about 79% of the 1280px viewport including padding, with about 74% inner content, close to the references' three-quarter-width composition. Hero is balanced in two columns with a 32-44px title role; Product places cover left and information/options right; category imagery is square and books remain 2:3. Section actions align to the right of headings; the Home product section contains four columns. Mobile stacks feature/product panels and retains usable controls with no sideways scrolling.

**Owner sign-off:** `Accepted` on 2026-12-05. This report is closed; wait for a confirmed next task.
