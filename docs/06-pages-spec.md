# 06. Pages and screens specification

**Commerce-core checkpoint, 2026-12-06:** `/admin/commerce` and `/admin/delivery` now provide guarded saved drafts/previews/publication for checkout policy and delivery geography. `/checkout` provides contact/address, published dependent area choices, COD, final server review and deliberate placement. It has loading, empty, unavailable and retry states, including retry of the same interrupted request. No coupon/online payment or fake confirmation message is shown. `/order-confirmation/[id]` requires current ownership or an independent guest capability before streaming; `/track-order` additionally matches reference and phone only within that authorized scope. Responses are private/no-store/no-referrer. These verified pages supersede their historical spec-only descriptions below. Account/fulfilment additions are still being built in the approved combined batch.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.


How to read this: each page lists its route, who can see it, its data, its sections and behaviors. Screens that exist in `design/reference/` are marked **(designed)**; the rest are **(spec only)** and the agent proposes a layout in its plan (using the design tokens and components) for owner approval before building.

The approved **default is screenshot charcoal with Fraunces + DM Sans**. Paper & Pine remains a central alternate. The recipes below describe the full roadmap, not completed functionality; see `storefront-feature-map.md` for current gaps. All production content and imagery are entered by admin, stored in DB/object storage, and displayed only after publication. See `docs/05-design-system.md` and `docs/11-admin-cms-and-media.md`.

Every page: works at 360px; has loading, empty and error states; has a unique `<title>` and meta description; keyboard accessible; uses only server functions for data. Sample copy visible in the screenshots is **placeholder** and must be approved by the owner; factual claims (for example "recycled paper", "soy-based ink") must be confirmed true by the owner before production.

## A. Route map

| Route | Page | Access |
|---|---|---|
| `/` | Home (designed) | public |
| `/shop` | Shop all (designed) | public |
| `/product/[slug]` | Product (designed) | public |
| `/category` | Browse by category (designed) | public |
| `/category/[slug]` | Category listing (spec only) | public |
| `/sale` | Sale (designed) | public |
| `/collections` | Collections (designed) | public |
| `/collections/[slug]` | Collection detail (spec only) | public |
| `/bestsellers` | Bestsellers (designed) | public |
| `/search` | Search results (spec only) | public |
| `/favorites` | Favorites (designed) | public (guest cookie or user) |
| `/favorites/shared#<capability>` | M10 read-only published favorites; fragment cleared before POST read | public capability |
| `/cart` | Cart (designed) | public |
| `/checkout` | Checkout (spec only) | public |
| `/order/[number]/confirmation` | Order confirmation (spec only) | owner of order or guest token |
| `/track-order` | Guest order lookup (spec only) | public |
| `/sign-in` | Sign in and create account (designed) | public |
| `/forgot-password`, `/reset-password/[token]`, `/verify-email/[token]`, `/verify-phone` | Recovery and verification (spec only) | public |
| `/account` | My account overview (designed) | logged in |
| `/account/orders`, `/account/orders/[number]` | Orders list and detail (spec only) | logged in |
| `/account/addresses`, `/account/details` | Addresses, account details (spec only) | logged in |
| `/about`, `/contact`, `/faq`, `/delivery-information`, `/return-and-refund`, `/privacy-policy`, `/terms-and-conditions` | Static pages (spec only) | public |
| `/404`, error page | (spec only) | public |
| `/admin/*` | Admin panel (spec only) | staff, admin (+2FA) |

## B. Global elements
**Header** (designed): logo, nav, Search (opens a search field with instant suggestions: debounced, keyboard navigable, shows covers, titles, authors), favorites icon, account icon (sign in or My account), cart icon with unit-count badge. Mobile: menu drawer.
**Footer** (designed): per `05-design-system.md`, plus phone, address and chat link from settings.
**Cart drawer:** opens on add to cart; item, quantity controls, subtotal, View cart, Checkout; bottom sheet on mobile.
**Toasts, top progress bar, announcement bar** (the free-gift message, driven by the promotion record).

## C. Storefront pages

### Home `/` (designed)
Sections in order, each editable, reorderable, scheduled, previewed and published **from admin** (`homepage_sections`, `media_assets`): Hero (eyebrow "Autumn collection", headline, text, two buttons "Shop new arrivals" and "Browse collections", stacked-books illustration); announcement bar; Collections ("Curated for you", 4 cards, View all); New arrivals ("Fresh off the shelf", latest 4 products, View all); Quality section ("Why readers stay", heading, paragraph, bullet list, video with play button); Social proof (real review count and a real approved quote, or hidden); Bestselling books ("Reader favourites", 4 from `bestseller_snapshots`, View all, price "From Tk ..."); Bestselling genres ("Find your next read", 4 biggest categories); Newsletter signup (double opt-in).

### Shop `/shop` (designed)
Breadcrumb; title "Shop all"; description; sidebar filters: Category (from taxonomy, counts), Price range slider, Format (Paperback, Hardcover, Stationery), Availability (In stock, Pre-order), Clear all filters. Results header: "Showing 1-9 of N items", Sort (Most popular, Newest, Price low to high, Price high to low, Title A-Z). 3-column grid of ProductCards (cover, heart, title, author, price with sale price and badge, Add to cart; "Sold out" or "Pre-order" replaces Add to cart when relevant). Pagination (9 per page). Filters, sort and page are in the URL. Mobile: Filter button opens a bottom sheet. Empty state: "No books match" with Clear filters.

### Product `/product/[slug]` (designed)
Breadcrumb (Home / Shop / Category / Title). Left: cover with zoom (and gallery for stationery). Right: edition tag, title, author, rating and review count, price (effective, original, badge), stock message ("Only N copies left" at or below threshold), Edition selector (Local Premium, Original Imported; each with its own price and description), Format selector (Paperback, Hardcover), Quantity, Add to cart, Buy now (straight to checkout), Add to wishlist. Delivery strip (Inside Dhaka days, Cash on delivery, 7-day returns; values from settings/zones). Specifications table (Material, Binding, Cover, Edition, Language, Dimensions, Genre, Pages). Summary. Accordions: Delivery & returns; Ask about this book (form). "Our books quality" section with video and four feature cards (Premium paper, Stitched binding, Matte finish, Careful packing). Ratings and reviews (average, count, 5-to-1 distribution bars, review list with verified label, Load more reviews, Write a review for eligible customers). You may also like (4 related). JSON-LD `Product` with price, availability, rating. Mobile: sticky bottom bar. Selecting a variant updates price, stock, SKU and images without reload and updates the URL (`?edition=&format=`).

### Category `/category` (designed structurally; match the approved charcoal reference, owner may rework)
Title "Browse by category"; "Books by genre" cards (letter circle, name, live item count); "Stationery" cards (Notebooks, Journals, Bookmarks, Greeting Cards); "Popular in <genre>" row of 4 products. Build the section as a data-driven component so the layout can change without touching data code. Use admin-uploaded category thumbnails or graceful typographic tiles; do not carry gray letter-circle placeholders into production. Names, order, descriptions and counts come from admin-managed category records.

### Category listing `/category/[slug]` (spec only)
Same as Shop pre-filtered by that category, with its own title, description, breadcrumb and SEO.

### Sale `/sale` (designed)
Title "Sale"; description; campaign banner (eyebrow, "Up to N% off" computed from the highest active discount, description, countdown Days/Hours/Minutes/Seconds to the campaign end from the server); filter chips (All deals, Books, Notebooks, Gift sets, Under Tk 300); 4-column grid with computed badges and struck-through original prices. When no campaign is active: friendly empty state with a link to Shop. When the countdown ends: show "Sale ended" and refresh prices.

### Collections `/collections` (designed) and `/collections/[slug]` (spec only)
Featured collection banner (eyebrow, title, description, "Explore collection" button, stacked-books art) plus collection cards (image, name, description, item count, View collection). Detail page: description and its products with Shop-style sorting.

### Bestsellers `/bestsellers` (designed)
Title "Bestsellers"; description (must match the actual data scope per owner rule); tabs This month, This year, All time; ranks 1-3 as large cards (rank, cover, title, author, stars, price); ranks 4-10 as rows (rank, cover, title, author, stars, price, Add to cart). Data from `bestseller_snapshots`.

### Search `/search?q=` (spec only)
Search box, results count, Shop-style filters, results grid, "Did you mean" suggestion for misspellings, empty state with popular categories. Uses Postgres full-text plus trigram matching on title, author, ISBN and tags.

### Favorites `/favorites` (designed) and shared list (spec only)
Title "Your favorites"; "N saved items"; buttons Share list (copies a read-only link) and Add all to cart (skips sold-out items with a message); grid of ProductCards with remove (x) and Add to cart. Guests use a cookie and merge into the account at login. Shared page is read-only with an "Add to cart" per item and a clear label that it is someone's list.

### Cart `/cart` (designed)
Title "Your cart"; "N items ready to check out" (unit count). Table: product (cover, title, author, edition/format), unit price, quantity stepper, line total, remove (x). Notices when a price changed or an item sold out. Buttons Continue shopping and Update cart. Order summary: Subtotal, Delivery (zone), Discount, Promo code field with Apply, Total, Proceed to checkout, and the free-gift note when the promotion applies. Empty state.

### Checkout `/checkout` (spec only)
Single page with clear steps: (1) Contact: name, phone, email optional; (2) Delivery address: division, district, area, full address, notes, saved addresses for logged-in users; zone fee shown live; (3) Payment: Cash on Delivery or Pay online (bKash, Nagad, Rocket, cards); (4) Review and Place order. Promo code field. Live order summary beside (or above on mobile). Guest allowed; optional "create an account" prompt afterward. Phone OTP for first-time COD. Idempotent Place order button (disabled while submitting). Clear errors (sold out, invalid code, invalid phone). Terms and returns links.

### Order confirmation and tracking (spec only)
Confirmation: thank-you, order number, items, address, payment method and status, expected delivery days, next steps, "Create an account to track this order" for guests. `/track-order`: order number + phone; shows status timeline and courier tracking. Never show order details from the number alone.

### Sign in / Create account `/sign-in` (designed)
**Approved local M4 delivery, 2026-12-05:** Two panels using the current theme. Sign in: email, password, show/hide password, optional seven-day Remember me and Forgot password. Create account: full name, email and password **12-128 characters**, as explicitly adopted by the approved customer plan. No phone field or social button until its real integration exists. Accessible labels, password hints, pending/error/status states and hidden bot trap are implemented. `/sign-in/forgot-password`, `/sign-in/reset-password` and `/sign-in/verify-email` use the guarded local preview inbox; verification/reset never sign the customer in automatically. Phone OTP, Google/Facebook and real email/bot delivery remain M13. This approved policy supersedes the earlier eight-character customer suggestion; the administrator policy is unchanged.

### My account `/account` (designed) and sub-pages

**Current M4 landing:** `/account` requires a current active verified customer session and displays only the actual name, email, verified status and customer logout. Anonymous visitors go to `/sign-in`. The dashboard/sub-pages described below remain M15; no sample order counts, addresses or history are shown.
Sidebar (Overview, Orders, Favorites, Addresses, Account details, Sign out) with name, initial and "Member since". Overview: stat cards (Total orders, Favorites, In your cart), Recent orders **newest first** (order, date, items, total, status badge, View), Delivery address with Edit, Account details with Edit. Orders: list with status filter and search; detail with items, address, payment, status timeline, tracking, invoice PDF, Cancel (when allowed), Reorder, Request return. Addresses: add, edit, delete, default. Account details: name, email (re-verify), phone (OTP re-verify), change password (requires current password), delete account.

### Static pages (spec only)
About, Contact (form + address, phone, hours, map link), FAQ (accordion), Delivery information (zones, fees, days), Return and refund, Privacy policy, Terms and conditions. Content stored in `pages`, editable in admin. Privacy and Terms pages must exist before Google/Facebook login goes live.

### 404 and error pages (spec only)
Friendly message, search box, links to Shop and Home; error page with retry. Never show stack traces.

## D. Admin panel (all spec only; `/admin`; **admin-only content writes**, server guards and 2FA)
General: **first-class Add Product → Upload Images → Save Draft → Preview → Publish** path, plus a shared media library and editable homepage/CMS (see `11-admin-cms-and-media.md`). Sidebar and top bar with search; every table has search, filters, sorting, pagination and bulk actions; destructive actions need confirmation; every change writes an audit log row; usable on tablet and workable on phone.

| Screen | Contents |
|---|---|
| Login and 2FA | email + password, then authenticator code or recovery code |
| Dashboard | today's orders and revenue, orders to confirm, to pack, out for delivery, low stock, recent orders, 30-day sales chart, top products |
| Products | **Add a book/stationery item entirely in admin without CSV**: list/search/status, draft wizard/editor (title, slug, authors inline-create, ISBN, categories, tags, rich description, specifications, SEO, media picker with alt/order, variants/prices/stock), Save Draft, private Preview, Validate, Publish/Schedule/Archive, version conflicts and audit |
| Media library | admin-only upload/signing and gallery; preview/crop/alt text, reorder, assign to products, collections, categories, homepage and pages; reject unsafe files; archive only when not referenced |
| Import/Export (optional) | admin-only CSV bulk workflow with column mapping, preview/errors, update-by-SKU, safe inventory movements and media references; **never needed for manual product entry or launch**; exports where permitted |
| Inventory | adjustments with required reason, movement history per variant, low-stock list, restock form |
| Catalog structure | admin-only create/edit for authors, category tree (image, descriptions, sorting), tags and collections (cover/linked products/status); automatically reflected in storefront filters/navigation |
| Orders | list with filters (status, payment status, method, date, courier, text search); detail (items, customer, address, payment, shipment, notes, timeline, allowed next-step buttons, Mark COD collected, Print invoice, Print packing slip, Create courier shipment, Open return, Record refund); manual order creation; batch printing; "Needs review" queue |
| Customers | list, order history, lifetime total, notes, block/unblock |
| Reviews | moderation queue: approve, reject, reply |
| Questions | inbox with answer box; optional publish |
| Marketing | promo codes, sale campaigns, free-gift promotions, homepage sections and banners (with dates), newsletter subscribers and campaign send |
| Content CMS | homepage hero + sections and order, banners, images/media, nav/footer/social links, About/FAQ/policies/contact pages; Save Draft → Preview → Publish; version/schedule and rich-text sanitization |
| Settings | store info, delivery zones and areas, payment toggles, order number prefix, low-stock default, VAT display, notification recipients, blocklist |
| Staff and roles | invite, assign role, require 2FA |
| Reports | sales by day/product/category, bestsellers, stock valuation, pending COD cash, payment and courier reconciliation; CSV export |
| Audit log | read-only, filterable by user, action and entity |

Permissions: **admin only** can create, change, publish/archive **products, images/media, inventory adjustments, categories, collections, banners, homepage, nav/footer, pages, promotions and public content**. `staff` has **no catalog/content/media write privileges** and may only perform narrowly delegated order-fulfilment/customer-service operations explicitly granted by owner. Customer/guest have zero access to `/admin`. All checks server-side with admin 2FA and audit logs; no public admin registration.

## E. Emails, SMS, invoice
- Emails: welcome, verify email, reset password, order confirmation, payment received, shipped (with tracking), delivered (with review request), cancelled, refund issued, newsletter confirmation, staff new-order alert. Responsive, on-brand, plain-text fallback.
- SMS (short, English): OTP, order confirmed, shipped, delivered. Service messages only.
- Invoice and packing slip: A4 print and PDF with shop name, address, contact, trade/VAT details (as owner confirms), order number, date, items, unit prices, discounts, delivery fee, total, payment status; packing slip without prices and with a checklist and the free gift line.

## F. Cross-page admin-to-public propagation
A newly created and **published** book must appear in Shop, its category, relevant search results, collection and selected homepage section, using its uploaded cover and real variant price/stock. Editing and republishing must update these views after cache invalidation without deployment. Drafts, future scheduled items and archived items must never appear on public pages or sitemap. Homepage/category/footer/FAQ edits follow the same approval-safe publishing logic. Public empty states are acceptable when the admin has not added any real products. Test `docs/11-admin-cms-and-media.md` scenarios before accepting M14.

## Current M10 delivery (supersedes future checkout controls above)

`/cart` implements saved item rows, deliberate quantity updates/removal, current server price changes/availability warnings, actual saved-unit count and an **Available items subtotal** summary. It stacks at 360px and uses a desktop right summary. No delivery/discount/promo/final total/checkout or Buy now control is fabricated. Drawer opens after add, supports Escape/focus return and links to full cart; quantity editing is on the full page.

`/favorites` implements persisted guest/account lists, preferred option updates, removal, Add all with eligible/skipped/needs-option feedback, explicit share replacement/copy/revoke and loading/empty/error states. Shared page shows only current publications; recipients can add to their own cart, never edit the shared owner's list. An unavailable link shows a generic error. Header badges use actual server counts; compact mobile Menu provides Favorites/Cart/Account. Admin previews remain read-only. Checkout-dependent wording/features in the original specification are future scope.
# Admin workspace presentation correction (2026-12-07)

The approved admin-usability correction groups existing routes in a persistent desktop sidebar and a focus-managed mobile drawer, highlights current parent routes, and separates administration from public shop chrome. It adds a useful actual-count overview, clearer list/editor hierarchy, retained-state product sections with visible draft actions, catalog tabs and a visual image library. Homepage saved-record navigation and the active editor share a desktop workspace. This does not add operational modules or change server permissions, stock or publication rules. Visual acceptance and deployment remain separate. See plans/2026-12-07-admin-usability.md and the operating guide.
