# 04. Data model

**Commerce application coverage, 2026-12-06:** The private commerce tables now have guarded admin forms, final quote/order placement, protected reads/claims/cancellation, saved-address services and administrator fulfilment/COD settlement. Policy/delivery immutable revisions and order facts remain distinct from mutable current status/version. Quantity/money sums, order ownership, guest movement provenance, legal/area references and COD ordering are guarded in both services and database. The notification queue remains unsent (`pending`, attempts zero), containing references rather than duplicated contacts. Existing applied migration files are immutable. This supersedes the earlier application-work-pending sentence below; final batch verification and scoped owner acceptance are recorded separately in PROGRESS/report.

**Commerce persistence, 2026-12-06:** The approved commerce-core forward migration adds thirteen private tables: commerce policies/revisions, delivery zones/revisions/areas, guest order sessions, customer addresses, orders/items/events, checkout receipts, COD payments and an unsent notification queue. Both the owned isolated test database and verified Singapore development project now have 49 RLS-protected application tables. Revisions/items/events/receipts are append-only; order snapshots and COD transitions have database guards. Inventory user_id is nullable only for an explicit order/session-bound guest sale or reversal; existing actors, rows and ledger/stock fingerprints were preserved. The order sequence is technical allocation only; the merchant's starting number, fees, VAT and COD rules remain unset until guarded admin publication. Runtime has sequence USAGE only and no new-table DELETE or browser-role grants. Application checkout/order/account flows remain under implementation; this is not full milestone acceptance.

**Customer proof mapping, 2026-12-05:** No schema or migration change. The implemented Better Auth `verification_tokens` model has generic `identifier`, `value`, `expires_at` fields. Customer identifiers contain a purpose namespace and HMAC token digest; validated metadata contains only purpose, user ID, email digest and security version. No raw token, email link or password is stored there. A transaction claims the current active customer version, consumes exactly one unexpired matching proof, updates verified flags or the existing `auth_accounts.password_hash`, revokes reset-target sessions and writes structural audit history. Duplicate/raced/changed-role/email/version proofs fail atomically. The conceptual user/purpose/token_hash/used_at fields below are future documentation, not live columns; do not add them or put a password hash on `users`.

**Live query projections, 2026-12-02:** For a published product, variants.price_poisha/compare_at_price_poisha/is_active/availability/edition/format/color/size and products.author_id represent the selected published revision for efficient ORM filtering/grouping. Save Draft keeps those live values and records edits in its immutable draft; new private variants are source-inactive. On publication, a product version claim precedes variant updates, preserving product-then-variant lock ordering; all projection changes and the published pointer commit atomically. Stock remains live and ledger-controlled. Inactive options remain in the protected snapshot for admin reactivation, while public DTOs/filter queries exclude them. Admin editors always use the selected revision for draft values, rather than treating these source columns as a private draft. No database migration or additional table/column is introduced.

**Additive snapshot data, 2026-12-02:** Collection snapshots store ordered selected product IDs and frozen safe image metadata; historical collection_products rows are retained and never define current membership. Product/taxonomy snapshots now also freeze metadata for structured body images. Older JSON revisions default to an empty media list instead of reading mutable image details into public content. Product publication excludes metadata for images omitted from the published selection. These are validated revision JSON fields within the existing schema; no applied migration is rewritten or new migration needed. Test coverage includes metadata/membership draft isolation and later product archival within a published collection.

**Revision selection contract, 2026-12-01:** The approved working-app implementation stores immutable saved-draft revisions as well as published revisions in publication_snapshots/content_revisions. The newest revision selects current draft category/tag/gallery membership; published_snapshot_id alone selects public membership. Association rows retain historical links instead of being deleted, and omitted variants become inactive while keeping their movements. Never derive current public membership/counts/media permission from historical join rows or from the newest draft revision. Live stock is read separately from variants and changed only with an audited movement transaction. Draft/live isolation, republishing, stock concurrency/idempotency and current-pointer-only media access now have real DB/HTTP tests; no schema change was needed.

Conventions: `id uuid pk`, `created_at timestamptz`, `updated_at timestamptz` on every table unless noted. Money columns are `integer` poisha and end in `_poisha`. Add foreign keys with sensible `ON DELETE` rules. Add check constraints in the database (`stock >= 0`, `price_poisha >= 0`, `quantity > 0`). Use enums or checked text for statuses.

**Working-app implementation state, 2026-11-29:** `prisma/schema.prisma` describes only the approved batch's 31 private-schema tables, not all future commerce tables below. Three transactional migrations are applied to dedicated development and local test environments; 21 local DB tests and development RLS/runtime/public-role checks pass. Under the approved Better Auth mapping, credential password hashes live in `auth_accounts.password_hash`, with separate encrypted factor, hashed recovery and current-session assurance records; do not create a second password system on users. Six slug-based publishable types have separate draft `slug` and unique `published_slug`; immutable publication snapshots have real source FKs and live pointers. Save Draft must retain the live slug/pointer. The database enforces source ownership, media references, ledger reconciliation and append-only histories; application-level publishing/auth workflow tests remain required. No merchant content or owner admin has been entered in development.

## People and access
- **users**: name, email (unique, nullable), email_verified_at, phone (unique, nullable, normalized), phone_verified_at, password_hash (nullable), role (`customer|staff|admin`) with **content-write permission only for admin** and no public admin enrollment, status (`active|blocked|deleted`), two_factor_secret (nullable, encrypted), two_factor_enabled, last_login_at.
- **auth_accounts**: user_id, provider (`google|facebook`), provider_account_id (unique with provider).
- **sessions**: per auth library.
- **verification_tokens**: user_id, purpose (`verify_email|reset_password`), token_hash, expires_at, used_at.
- **otp_codes**: phone, purpose (`register|checkout|login|phone_change`), code_hash, expires_at, attempts, consumed_at, ip.
- **recovery_codes**: user_id, code_hash, used_at (admin 2FA).
- **addresses**: user_id, recipient_name, phone, division, district, area, address_line, delivery_zone_id, is_default.

## Catalog
- **authors**: name, slug (unique), bio, optional portrait_media_id, created_by, updated_by; managed via admin.
- **categories**: parent_id (nullable), type (`book|stationery`), name, slug (unique), description, image_media_id (FK `media_assets`), sort_order, is_active, created_by, updated_by.
- **products**: type (`book|stationery`), title, slug (unique), author_id (nullable), summary, description, language, isbn, pages, dimensions, binding, paper, cover_finish, genre_note, status (`draft|scheduled|published|archived`, canonical), is_featured, published_at, scheduled_for, created_by, updated_by, version (optimistic lock), search_vector (tsvector), popularity_score. Use one canonical publication state; avoid simultaneously treating `is_active` as a competing publication flag.
- **product_categories**: product_id, category_id.
- **tags**, **product_tags**.
- **variants**: product_id, sku (unique), edition (`local_premium|original_imported|null`), format (`paperback|hardcover|null`), color, size, price_poisha, compare_at_price_poisha (nullable), stock (int >= 0), availability (`in_stock|out_of_stock|pre_order`), low_stock_threshold, weight_grams, is_active, sort_order.
- **media_assets**: storage_provider, bucket, object_key (unique with bucket), content_type, bytes, width, height, alt, caption, status (`pending|ready|archived|failed`), uploaded_by, created_at, updated_at. Files themselves live in object storage, not DB.
- **product_images**: product_id, variant_id (nullable), media_asset_id (FK), sort_order, is_primary; public images require ready status and meaningful alt text.
- **media_usages** (optional): media_asset_id, entity_type, entity_id, usage_role, to track references and protect against deletion.
- **collections**: name, slug (unique), description, image_media_id (FK), is_featured, sort_order, status (`draft|published|archived`), created_by, updated_by.
- **collection_products**: collection_id, product_id, sort_order.

## Customer lists
- **carts** (implemented M10): exactly one unique account user or SHA-256 guest digest; guest expiry, version, consumed timestamp and destination cart. Strict owner-shape checks; no raw capability or promo-code authority.
- **cart_items** (implemented M10): cart/variant FKs, quantity 1?10, server-observed unit price in poisha; unique `(cart_id, variant_id)`. Only acting-owner item removal is permitted.
- **wishlists** (implemented M10): account/guest digest ownership, version/expiry/consumption/destination; independent unique share digest and expiry. Raw guest/share capabilities are never stored.
- **wishlist_items** (implemented M10): unique `(wishlist_id, product_id)` and optional preferred variant with composite `(variant_id, product_id)` FK.
- **cart_operations** (implemented M10): append-only cart/request receipt with action, request digest, structural outcome and timestamp. Changed-payload replay is rejected; consumed-source receipts prevent duplicate additions across login.

## Pricing and promotions
- **sale_campaigns**: name, percent (1-90), starts_at, ends_at, is_active, scope (`products|categories`).
- **sale_campaign_targets**: campaign_id, product_id (nullable), category_id (nullable).
- **promo_codes**: code (unique, citext), type (`percent|fixed`), value, min_subtotal_poisha, starts_at, ends_at, usage_limit, per_user_limit, is_active.
- **promo_code_categories**: promo_code_id, category_id.
- **promo_redemptions**: promo_code_id, order_id, user_id (nullable), phone, created_at.
- **promotions** (free gift): name, trigger (`always|min_subtotal`), min_subtotal_poisha, gift_variant_id, gift_quantity, starts_at, ends_at, is_active.
- **delivery_zones**: name, fee_poisha, days_min, days_max, free_over_poisha (nullable), cod_allowed, is_active.
- **zone_areas**: zone_id, division, district, area (nullable).

## Orders
- **orders**: number (unique, from sequence), user_id (nullable), guest_email, guest_phone, customer_name, status, payment_status, payment_method (`cod|online`), subtotal_poisha, discount_poisha, delivery_fee_poisha, total_poisha, promo_code, address_snapshot (jsonb), delivery_zone_id, notes, admin_notes, ip_address, user_agent, utm (jsonb), reservation_expires_at (nullable), idempotency_key (unique), needs_review (bool), review_reason, confirmed_by (nullable), confirmed_at.
- **order_items**: order_id, variant_id, product_title_snapshot, sku_snapshot, edition_snapshot, format_snapshot, image_url_snapshot, unit_price_poisha, original_price_poisha, quantity, line_total_poisha, is_gift.
- **payments**: order_id, provider (`sslcommerz|cod`), method (`card|bkash|nagad|rocket|cod|other`), tran_id (unique), val_id, amount_poisha, currency (`BDT`), status (`initiated|paid|failed|cancelled|refunded`), raw_payload (jsonb), verified_at.
- **shipments**: order_id, courier, consignment_id, tracking_code, status, cod_amount_poisha, label_url, events (jsonb), created_by.
- **returns**: order_id, reason, status (`requested|approved|rejected|received|refunded`), refund_amount_poisha, refund_method, photos (jsonb), handled_by.
- **return_items**: return_id, order_item_id, quantity, restock (bool).
- **order_events**: order_id, from_status, to_status, actor_user_id (nullable), actor_type (`customer|staff|system|webhook`), note.
- **inventory_movements**: variant_id, delta (int, nonzero), reason (`restock|sale|cancel|return|adjustment|gift|write_off`), order_id (nullable), user_id (nullable), note. Current stock must always equal the sum of movements (plus the opening balance movement).

## Engagement and content
- **reviews**: product_id, user_id, order_item_id, rating (1-5), title, body, photos (jsonb), status (`pending|approved|rejected`), moderated_by, helpful_count. Unique (user_id, order_item_id).
- **questions**: product_id (nullable), name, contact, message, answer, status (`new|answered|published|spam`), answered_by.
- **newsletter_subscribers**: email (unique), confirmed_at, unsubscribed_at, consent_at, source.
- **bestseller_snapshots**: period (`this_month|this_year|all_time`), product_id, rank, units, computed_at.
- **homepage_sections**: key (`hero|announcement|collections|new_arrivals|quality|social_proof|bestselling_books|bestselling_genres|newsletter`), type, content (schema-validated jsonb), sort_order, starts_at, ends_at, status (`draft|published|archived`), version, updated_by. Hero/media references point to `media_assets` IDs; no arbitrary HTML.
- **banners**: placement, title, text, image_media_id (FK), link_url (validated), starts_at, ends_at, status (`draft|published|archived`), updated_by.
- **pages**: slug (unique), title, body (validated sanitized structured rich text or markdown), status (`draft|published|archived`), seo_title, seo_description, version, published_at, updated_by.
- **navigation_menus**: key (`header|footer|mobile`), name, status, version, updated_by.
- **navigation_items**: navigation_menu_id, label, url (validated internal or allowlisted external), parent_id (nullable), sort_order, is_active.
- **content_revisions**: actor_user_id, entity_type, entity_id, revision_number, validated_snapshot (jsonb with no secrets), created_at; or equivalent history through `audit_logs`.
- **settings**: key (unique), value (schema-validated jsonb), updated_by. Examples: store name, address, phone, VAT display, low-stock default, notification recipients, payment method toggles.

## Operations and security
- **blocklist**: type (`phone|ip|address`), value, reason, created_by.
- **audit_logs**: actor_user_id, action, entity, entity_id, before (jsonb), after (jsonb), ip, user_agent, created_at (no updates or deletes allowed).
- **notification_queue**: channel (`email|sms`), to, template, payload (jsonb), status (`queued|sent|failed`), attempts, next_attempt_at, provider_message_id, last_error.
- **webhook_log**: provider, event, payload (jsonb), result, created_at.
- **rate_limits**: key, count, window_start (if not using an external store).

## Required indexes
product slug; category slug; variant sku; order number; orders by (user_id, created_at desc) and (status, created_at); payments tran_id; cart guest_token; wishlist share_token; trigram and full-text indexes on product title, author name and ISBN; inventory_movements by variant_id.

## Safe bootstrap and development fixtures (M3/M5)
- **Development/testing only:** optional clearly labeled demo categories/products/images, promotions and homepage copy to test behavior, resettable and forbidden for `APP_ENV=production`. Do not use fabricated books/stock in the real shop.
- **Production:** migrate an empty real catalog and CMS; first administrator bootstrapped through a separate explicitly approved verified/2FA-enabled mechanism, never a hard-coded seed password. Store settings/initial taxonomy can be created from approved defaults via admin or a reviewed one-time bootstrap. Admin publishes actual books/media/pages/stock from UI in M6/M7/M22.
- **Important:** the database is structural persistence, not the product-entry interface. Admin forms create/edit records; public queries select published records only. See `docs/11-admin-cms-and-media.md`.

## Required additional constraints and tests
- Unique (product slug, variant SKU, media storage key) and robust FKs for media/category/collection; no public orphan media references.
- Publication status and schedule determine visibility; no accidental leaked drafts in search, sitemap, recommendations or guessed URLs.
- Prevent concurrent admin edits from overwriting each other (version check) and create immutable actor audit entries.
- Image upload authorization, bucket policies and provider path access enforced server-side, not merely in UI.
- Inventory adjustments always write movements; order snapshots remain stable after product updates.

## M10 migration verification

Five new private tables bring the exact RLS inventory to 36. Forward migrations `20261205000000_shopping_lists` and approved Amendment 1 `20261205000001_shopping_owner_guards` are applied only to the owned isolated test database and verified Singapore development project. Existing migration files/history and old-table grants remain unchanged. Parent runtime grants are SELECT/INSERT/UPDATE; item grants add DELETE; receipts SELECT/INSERT only, with append-only trigger. PUBLIC/anon/authenticated receive no private access. Owner/token/expiry/foreign-key/destination indexes and the variant composite key support bounded lookups. No parent/history cleanup job runs.
