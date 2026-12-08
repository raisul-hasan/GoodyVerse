# 11. ADMIN-FIRST CONTENT, CATALOG, IMAGES AND PUBLISHING (critical architecture)

**Prepared catalog upload contract, 2026-12-08:** Production prepares one private random quarantine key, uploads through a two-hour write capability, then rechecks current admin/session/2FA before claiming and processing a 15-minute intent. Three outstanding intents/admin and the existing upload rate ceiling apply. Server validation/re-encoding and immutable processed objects remain; ready media can publish only through existing guarded content workflows. Stable asset identity, versioned claims, idempotent completion, audited state changes and safe unknown outcomes prevent duplicate/overwritten processed assets. Image reads retain current publication/preview authorization and private cache headers and return a bounded stream. Cleanup is off until the owner verifies the provider-only schedule, then removes only expired DB-owned raw keys after the expiry grace, retaining tombstones/audit. Metadata stays in PostgreSQL; raw/processed images are private objects. See [manual deployment](CATALOG_DEPLOYMENT.md).

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

**Owner decision, 2026-11-23:** the live website must be manageable from the **protected admin panel**. The database is created and connected once; after that the owner enters and manages all actual product and site information through forms in `/admin`. An administrator should never need to manually write SQL, edit seed fixtures, deploy code or fill a CSV to add a book, image, category, price, collection, banner or page. CSV is an **optional** admin-only bulk convenience, never the required content pipeline. Every page queries persisted records instead of hard-coded objects.

## 1. Core principle

`Authenticated admin → validated admin form → server-side permission + validation → PostgreSQL record(s) + media object in storage → draft preview → explicit publish → cache invalidation → public page reads published data`

No public create/edit/publish endpoints. No client-side DB credentials. No image binaries in PostgreSQL. Storage (chosen default **Supabase Storage**, Singapore-aligned with Supabase Postgres, subject to owner approval at M0) holds original/processed media; PostgreSQL holds metadata, storage paths, alt text, links, position and lifecycle. Use a provider interface so R2 remains a supported later alternative. Admin upload controls should make storage transparent to the owner.

## 2. Admin-only privileges

| Role                                                         | Product, taxonomy, inventory, media, site content **create/edit/publish** | Order fulfilment                                         | Staff/settings/security            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| **Admin (owner or explicitly invited admin)**                | YES, server-authorized per action                                         | YES                                                      | YES, with high-impact confirmation |
| Staff (optional and disabled by default until owner assigns) | **NO**                                                                    | Only specific delegated view/confirm/pack/ship functions | NO                                 |
| Customer/guest                                               | **NO**                                                                    | Own cart/checkout/orders only                            | NO                                 |

Delegated staff order transitions may **indirectly** create required audited inventory movements (for example cancel/refund/return), but they never get a direct/manual stock adjustment form. For every admin page, server action and upload-signing endpoint: check authenticated session, active role, 2FA completed, permission for the exact resource/action, then Zod-validate payload, mutate transactionally and write an append-only audit entry. **Hiding a button in the UI is not authorization.** Customers may submit reviews/questions; those go into a pending moderation queue, and only an admin can publish/approve them. A staff member may perform fulfillment actions only if explicitly enabled; never assign content-edit rights merely from `staff` role. Admin registration must never be publicly available: bootstrap first admin with a one-time approved privileged script or verified identity process, and require 2FA before production access. No default admin passwords.

## 3. Admin modules required for independent store management

| Area                                          | Admin creates/edits                                                                                                                                                     | Public reads                                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Products `/admin/products`                    | type book/stationery, title, slug, ISBN, author, publisher/brand where applicable, language, summary, rich description, page count, specs, tags, SEO, variant relations | `/shop`, `/product/[slug]`, search, related items, product cards    |
| Variants                                      | SKU, edition, format, color/size, price, compare-at, sale eligibility, availability, low-stock warning, weight, inventory                                               | selectors, availability and server pricing                          |
| Media library `/admin/media`                  | uploads, alt text, focal point, captions, crop choice, usage, ordering, archive                                                                                         | product gallery, cover, collection/category tiles, hero and banners |
| Taxonomy `/admin/catalog`                     | book genres, stationery kinds, nested categories, authors, tags; slugs, sort order, thumbnails                                                                          | menus, category pages, filters/counts                               |
| Collections `/admin/collections`              | name, story, cover image, products, order, featured state                                                                                                               | collections listing/detail, home sections                           |
| Inventory `/admin/inventory`                  | stock receipts/adjustments with required reason and optional receipt reference                                                                                          | stock warning and sellability; only server ledger adjusts stock     |
| Homepage `/admin/content/homepage`            | hero text/images/CTA, announcement, section order, visibility and schedule, featured products/categories, newsletter copy                                               | `/` as published and scheduled                                      |
| Pages `/admin/content/pages`                  | About, Contact, FAQ, delivery, returns, terms, privacy; SEO and published status                                                                                        | corresponding public routes                                         |
| Navigation/footer `/admin/content/navigation` | ordered menu links, footer columns, social links, header announcement; safe internal/approved external URLs                                                             | shared header/footer                                                |
| Marketing `/admin/marketing`                  | sale campaigns, coupon codes, gift rules, featured badges; start/end, qualification, activation                                                                         | sale, promo, cart, checkout — server computed                       |
| Store settings `/admin/settings`              | business name, address, contact, hours, delivery zones, policies, display preferences                                                                                   | appropriate site and checkout content                               |
| Reviews/questions `/admin/moderation`         | approve/reject/respond and manage visibility                                                                                                                            | published reviews and answers only                                  |
| Operations `/admin/orders`                    | fulfillment, manual orders, returns/refunds with restrictions                                                                                                           | personal order states; no public mutation                           |
| Brand preset                                  | central app token configuration (owner-approved changes); optional future admin theme preview tool only if separately approved                                          | consistent site branding                                            |

Core code routes, form schemas, templates and security logic are application code; **merchant content and catalog data** are stored in database. Do not pretend executable business logic or secrets are editable content.

## 4. Product editor: required workflow (no spreadsheet)

1. Owner signs in to `/admin` using password/social as supported **plus admin 2FA**.
2. Click **Products → Add product**; choose **Book** or **Stationery**. Start a **draft** immediately, with auto-save or explicit Save Draft and unsaved-changes warning.
3. Fill: title, slug suggestion and uniqueness, category, author (create new inline), short summary, long description, optional ISBN, language, specs, searchable tags/collections, SEO title/description. Show required-field indicators.
4. Open **Images**; drag/drop or select JPEG/PNG/WebP, upload, crop to cover ratio without distorting original, reorder, mark primary, associate with variants, enter alt text, and preview. Use the managed media library for hero/category/collection as well.
5. Open **Variants**; create one or more SKU rows with edition/format or color/size, price in **Tk shown in form**, compare-at if applicable, availability and shipping weight. Parse **decimal text** to integer poisha safely on server. Price and stock are never derived from client-provided calculations.
6. Open **Inventory**; record initial quantity as an **opening inventory movement** (not direct stock override). Later adjustments have required reason; maintain invariant `stock = SUM(inventory_movements.delta)` per variant.
7. Choose categories/collections, featured position and publication timing; preview the public product and connected cards in draft mode, authorized to admin only.
8. Click **Publish** (separate deliberate action): validate required fields, image readiness, alt text, one valid sellable variant, product state, category, and publishing permission. Commit publish state and invalidate affected public catalog/search/collections/home tags or paths using the **version-correct** Next.js APIs.
9. Public visitors immediately see the published book in Shop, its category, search and applicable sections, with live images, correct price, stock and relevant SEO; unpublished/archived products stay hidden.
10. Editing follows **Save Draft/Update → Preview → Publish**; never accidentally change live price before the intended save/publish. Preview access is signed/authorized and private. Archive rather than delete products with order history; order snapshots remain unchanged.

**Editorial/product data is not seeded into production.** Production category and site settings may be initialized as explicitly approved defaults, but owners can edit them in admin. Allow zero products and render a graceful empty state instead of fake books.

## 5. Media pipeline and security

- Admin requests an authorized upload; server validates role, file type, size, destination, quotas and intended use. Use short-lived scoped upload URLs or server-mediated uploads based on provider docs; do not disclose the Supabase service-role key to browsers.
- Restrict MIME using content sniffing; decode/re-encode images where necessary; strip metadata (including location), reject SVG/active content unless safely handled by a separate controlled process; generate non-guessable storage keys; protect against decompression bombs.
- Default product image policy: JPEG/PNG/WebP up to an **owner-approved** limit (suggest 10 MB), minimum useful dimensions and cover 2:3 recommended. Store original when allowed and optimized derivatives/thumbs; let image rendering adapt to viewport. Do not block admin uploads just because the ratio isn't 2:3; allow controlled crop.
- `media_assets` DB row stores `storage_provider`, `bucket`, `object_key`, `content_type`, `bytes`, `width`, `height`, `alt`, `caption`, `status`, `uploaded_by`, timestamps. Reference media by ID from product/category/collection/banner/page records; preserve relational integrity.
- After a successful verified upload, finalize the media record; prevent public references to `pending` or unscanned files. Clean orphaned pending uploads in a secured scheduled job. Deleting/archiving must not break existing referenced assets or historic order images.
- Public catalog images may be served from an approved public delivery bucket/optimized CDN; unpublished/private drafts must not be publicly listed. Private previews require authorization. Never allow arbitrary user-supplied URLs or uncontrolled external image domains.
- Verify storage policies, database access and ownership; deny anonymous **writes**; explicitly test that a forged admin upload request and an arbitrary file path are rejected.

## 6. Database schema requirements (extend `docs/04-data-model.md`)

- Product lifecycle: `status` (`draft|scheduled|published|archived`), `published_at`, `scheduled_for`, `created_by`, `updated_by`, `version` (optimistic lock). Keep legacy `is_active` only if needed for migration; avoid competing truth flags.
- Admin-managed catalog: `products`, `variants`, `authors`, `categories`, `product_categories`, `tags`, `product_tags`, `collections`, `collection_products`, `product_images`; product media references by `media_asset_id` rather than only free-text URL.
- CMS: `homepage_sections`, `banners`, `pages`, `navigation_menus`, `navigation_items`, `faqs` (or structured page blocks), `site_content_versions` or equivalent revision history, `settings`. Explicit statuses, ordering, scheduling and revisions; use schema-validated JSON where sections are intentionally flexible.
- `media_assets`, `media_usages` (optional), `publish_events` or audit logs; no irreversible hard-delete for referenced media.
- Order/inventory/payment tables stay transactional and independent of CMS edits. `inventory_movements` plus `variants.stock` consistency checks. Permission schema may start with enum+action checks and grow by explicit approved plan; avoid overbuilding a generic ACL without need.
- DB constraints: unique normalized SKU and slug, nonnegative price/stock, valid dates, image and category FKs, role guard in server. Migrations are reviewed and environment-specific.

## 7. Public query contract

- `getPublishedProducts(filters, sort, page)`, `getPublishedProductBySlug(slug)`, `getPublishedCategories()`, `getPublishedCollection(slug)`, `getPublishedHomepage()`, `getPublishedPage(slug)` and related typed functions live in `src/server/` and enforce status/dates. Do not ship full draft data and filter it in the browser.
- All public counts, bestsellers, recommendations, price badges and stock indicators are computed from saved records/verified transactions — not typed into mock cards.
- Admin edits trigger relevant targeted cache invalidation. Test that published changes appear without redeployment; measure expected freshness including changes scheduled to start or expire.
- Public page data must be safe and sanitized; never return internal cost, audit logs, unpublished copy or sensitive data.
- Site must support both **zero products** and a fully stocked catalog safely. Any local demo seed is visibly dev/test-only and forbidden in production.

## 8. High-value automated acceptance tests

1. Admin creates **a brand-new book via admin UI** with author/category, images+alt, two editions/variants, opening stock, preview and publish. No SQL, scripts or CSV used.
2. The new book appears in `/shop`, its category, search, its product detail and a selected homepage section. The correct image and 2 prices appear; counts are updated after revalidation.
3. Admin edits the cover, description, price and stock through admin. Every change is reflected correctly; stock ledger reconciles and existing order snapshots stay unchanged.
4. A draft, scheduled or archived product is not exposed in public search, listings, sitemap, recommendations or directly guessed URLs; authorized draft preview works.
5. A customer/guest/staff role **cannot** POST, PATCH, DELETE, publish, upload or sign an image upload on admin content endpoints, even by calling the API directly.
6. Unsigned/corrupt/oversized/disallowed media uploads are rejected; alt text and valid image association are enforced; orphan cleanup never deletes referenced files.
7. Admin can create an empty category and later attach a product, change homepage hero and edit About/FAQ/contact/delivery info **without code changes or redeployment**.
8. Refresh and cache scenarios pass: immediate publishes, scheduled activation, unpublishing, low-stock after order, sale expiration.
9. Audit entries show who changed what, without passwords, tokens or large binary data; concurrent editor version conflicts are handled.
10. Admin logout/session expiry revokes access; 2FA required for production admin access; no public admin registration path.

## 9. Milestone ordering

Build admin permissions **before** exposing admin write operations. Build **admin catalog + media + inventory** before public product pages (M6); build **admin CMS** early (M7). Build the public read side and storefront on top of actual database records (M8/M14). Real owner content is then entered **through the admin panel** in M22. The importer is optional and cannot be the only way to get real data into the website.

## 10. Owner decisions still required (do not guess)

The owner must approve actual operating rules: delivery fees/zones, VAT, returns/refunds, gift promotion, COD fraud thresholds, live payment/courier/SMS account details, public contact and business info. The **starter design and admin-first model are already selected for the agent kit**; do not reopen them as blank initial questions. Changes requested later require a plan and approval.

# Admin usability implementation note (2026-12-07)

The approved presentation correction retains the existing admin-first database/storage contract. Grouped navigation, product sections, visual media cards and the homepage list/editor workspace make the current manual-entry actions easier to find. Save/preview/publish/archive and current server permission/2FA/audit checks remain distinct and authoritative. A client-side section selector or hidden public header is never an authorization check. No upload limit, storage policy, schema, business rule, merchant content or theme token is changed. Posted inventory movements remain immediate; draft content still needs deliberate publication.
