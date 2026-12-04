# KNOWN DESIGN ISSUES (fix these; do not copy them from the screenshots)

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.


The screenshots in `design/reference/` are the visual reference, but they contain the problems below. The owner selected screenshot charcoal on 2026-12-04 and separately approved implementation on 2026-12-05. Retain Paper & Pine as an alternate, with unchanged Fraunces + DM Sans fonts. Category layout should be refreshed. All real imagery/content comes from admin-managed database/storage.

| # | Where | Problem | Required behavior |
|---|---|---|---|
| 1 | Sale page | Badges (-30%, -25%, -40%, -20%) do not match the prices shown (every original price is the sale price x 1.4, about 28.6% off). | Badge is always computed: `round((1 - price / original) * 100)`. Never typed. |
| 2 | Header (all pages) | Cart badge shows 0 even with items in the cart. | Badge shows total **units** in the cart, always correct. |
| 3 | Cart page | "3 items ready to check out" but quantities add up to 4. | Use the same unit count everywhere, or say "N products (M items)". |
| 4 | Shop filters | Category counts add up to 88 but the page says "86 items". | All counts come from the database. |
| 5 | Shop vs Category | Shop filters use Fiction / Classics / Notebooks / Journals / Bookmarks. Category page uses genres plus Greeting Cards. | One taxonomy (docs/02-business-rules.md, section 3). Filters and category pages read the same table. |
| 6 | My account | Recent orders are not in date order (16 Sep, 28 Aug, 12 Sep). | Newest first. |
| 7 | Home | "Loved by 1,400+ readers" and a quote are placeholders. | Real, computed number and a real approved review, or remove. |
| 8 | Bestsellers | Page says "books" but lists notebooks. | Follow the owner's rule in OWNER_INPUTS.md; copy matches the data. |
| 9 | Home banner and Cart | "Free bookmark... this week only" vs cart always adding one. | One promotion rule with dates and gift stock drives both. |
| 10 | Whole site | Small gray text (author names, captions) on dark backgrounds is hard to read. | Every text/background pair must meet 4.5:1 contrast. |
| 11 | Whole site | Every cover is a gray placeholder. | Test with real photos as soon as available. Fixed 2:3 cover ratio. |
| 12 | Whole site | Desktop only. | Mobile-first for every page (docs/05-design-system.md). |
| 13 | Product page | Specs and summary show sample data. | All fields from the database. |
| 14 | Missing pages | Checkout, order confirmation, order detail, search, forgot/reset password, collection detail, category listing, addresses, account details, static pages, 404, emails, invoice, admin. | Specified in docs/06-pages-spec.md. |

## Additional required fixes after the 2026-11-23 revision
15. **Whole visual system:** match the near-black design composition using the approved charcoal preset (Paper & Pine remains an alternate) from `05-design-system.md` and accessible serif/sans pairing.
16. **Content creation:** no data entry by SQL/fixture edits or mandatory CSV. Admin creates catalog, book metadata, images, categories, homepage and pages via protected forms; publishes to DB-backed storefront.
17. **Admin security:** original `staff can manage products` assumption is superseded: only admin may create/edit/publish products, images, public content and stock adjustments; staff gets explicit order-only delegation.
18. **Motion:** remove any perpetual decorative floating, repetitive card reveals, flashing countdowns and unnecessary checkout transitions; apply motion only where meaningful, respecting reduced motion.
19. **Missing admin workflow:** add draft/save/preview/publish, media library, image alt and ordering, live propagation on publication, revision/version conflicts and audit trails.
