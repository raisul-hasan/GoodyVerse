# 02. Business rules

**Approved commerce-core scope, 2026-12-06:** Mandatory merchant values (VAT mode/rate/delivery treatment, first order base, delivery geography/fees/days/COD, phone open-order cap and high-value rules) are entered in guarded admin drafts and deliberately published. No suggested value below is a runtime default. The first number base locks once any order exists; sequence gaps are permitted. Current checkout implements COD only, maximum 10 per option subject to stock, with no pre-orders, coupons, gifts or online-payment claims. VAT rounds half up once per item line and delivery line in the canonical pricing function. Inclusive VAT is disclosed without being added again; exclusive VAT is added to the listed amounts.

Checkout rechecks current published facts inside the order/ledger transaction. A fresh server-signed review is required; changed facts require a new review. An owner-bound request receipt makes retries return the original order. COD starts unpaid, with a recorded human confirmation required for first-time phone orders or the published high-value call rule. No OTP/message/provider is pretended. Guest access requires the independent 30-day secure browser capability in addition to any order lookup reference/phone; cross-device lookup and phone verification remain later work. The approved explicit same-browser claim will require both that capability and a currently verified matching customer email; an email alone never grants access. These boundaries supersede the broader historical guest suggestions below for this development batch.

Anything marked **OWNER TO CONFIRM** is a proposed default. Do not build on it silently: ask the owner to confirm in chat, then record the answer in `docs/DECISIONS.md` and update this file.

## 1. Money
- Integers in poisha (`*_poisha`). Display `Tk 1,234.00`.
- Discounts are computed in poisha and rounded **half up to the nearest poisha once per line**.
- VAT handling: **OWNER TO CONFIRM** (prices include VAT or not; whether invoices show a VAT line).

## 2. Order numbers
`GV-` followed by a sequential number from a database sequence. First number: **OWNER TO CONFIRM** (the design shows `GV-10517`, `GV-10391`, `GV-10482`).

## 3. Catalog taxonomy (one structure used everywhere)
Catalog and taxonomy are **created and managed by admin only** through the admin panel; data comes from persisted records, never hard-coded category lists in the public frontend. The categories below are initial suggested options and may be configured in admin.
- **Type:** Book or Stationery.
- **Books, by genre:** Romance, Fantasy, Thriller, Classic Literature, Mystery, Historical Fiction, Poetry, Non-fiction. (Owner may add more.)
- **Stationery, by kind:** Notebooks, Journals, Bookmarks, Greeting Cards.
- "Fiction" and "Classics" from the current Shop filter become **tags or collections**, not top-level categories.
- Every count in the UI (such as "42 items") is computed from the database.

## 4. Products and variants
- A **product** is the title. A **variant** is a sellable version.
- Book variants: **edition** (Local Premium, Original Imported) x **format** (Paperback, Hardcover). Stationery variants: color and/or size.
- Each variant has: SKU (unique), price, compare-at price (optional), stock, availability (`in_stock`, `out_of_stock`, `pre_order`), low-stock threshold, weight.
- Low-stock message ("Only N copies left") shows when stock is at or below the threshold (default **5**, OWNER TO CONFIRM).
- Maximum saved cart quantity per variant: the lower of current stock and **10**, confirmed by the owner in the approved M10 plan on 2026-12-05. Checkout/order policies still require their own approved implementation.
- Products are drafted, previewed, published, scheduled or archived in admin (`status` is the canonical lifecycle); products with historical orders are archived, never hard-deleted. All public queries exclude unpublished products.
- All product metadata, variants, photos, alt text and stock opening adjustments are entered via admin forms and persisted; no required seed/CSV. Stock is adjusted through movements, never directly overwritten.

## 5. Effective price, sale and badge
1. A variant's **effective price** = the lowest of its own `price` and its price after any **active sale campaign** covering it.
2. The **original price** shown = `compare_at_price` if set, otherwise the normal `price` when a campaign applies.
3. **Badge** = `round((1 - effective / original) * 100)` shown only when positive. Never typed by hand.
4. A **sale campaign** has name, percentage, start, end, active flag, and the products or categories it covers. The Sale page countdown counts to the end time given by the server.
5. **Stacking:** a campaign price and a promo code never stack. The customer gets whichever gives the **lowest final price** for that line. Owner confirmed this planning policy on 2026-12-07; M9 implementation still requires its plan and scoped approvals.

## 6. Promo codes
Fields: code (case-insensitive), type (percentage or fixed amount), value, minimum subtotal, start and end date, total usage limit, per-customer limit, applicable categories (optional).
Validation order: exists, active, within dates, total limit not reached, per-customer limit not reached, minimum subtotal met, applies to cart items. Each failure has its own clear message. A redemption is recorded when the **order is placed**, not when the code is typed.

**Owner-confirmed M9 planning policy, 2026-12-07:** a per-customer-limited code requires current verified sign-in; codes without that restriction can work for guests. Cancellation before shipping returns usage once, preserving historical redemption/release records. Runtime implementation is not yet approved; see the draft offers plan.

## 7. Free gift (the "free bookmark")
- A **promotion** has: trigger, gift variant, quantity (1 per order), start and end dates, active flag.
- Default trigger: every order while the promotion is active (OWNER TO CONFIRM; alternative: orders above a minimum).
- The gift is added as a zero-price order line marked `is_gift`. Gift stock is reduced when the order is placed.
- When gift stock reaches zero, or the promotion ends, the cart message and home banner disappear automatically. The home banner, cart message and promotion all read the **same record**.

## 8. Delivery
| Zone | Fee | Days | COD |
|---|---|---|---|
| Inside Dhaka | Tk 60 (from design) | 1-2 | Yes |
| Outside Dhaka | **OWNER TO CONFIRM** | **OWNER TO CONFIRM** | **OWNER TO CONFIRM** |
- Zone comes from the district/area the customer selects. Free-delivery threshold: **OWNER TO CONFIRM** (default none).
- Delivery fee is calculated by the pricing function only.

## 9. Order and payment statuses
**Order status:** `pending` -> `confirmed` -> `packed` -> `shipped` -> `delivered`. Side paths: `cancelled`; `return_requested` -> `returned` -> `refunded`.

| From | Allowed next |
|---|---|
| pending | confirmed, cancelled |
| confirmed | packed, cancelled |
| packed | shipped, cancelled |
| shipped | delivered, returned (parcel refused or undeliverable and sent back) |
| delivered | return_requested |
| return_requested | returned, delivered (request rejected) |
| returned | refunded |
Illegal transitions are rejected by one function that also writes an `order_events` row and triggers notifications.
Customers may cancel only in `pending` or `confirmed`. Staff may cancel before `shipped`. Cancelling returns stock.

**Payment status:** `unpaid`, `paid`, `failed`, `refunded`, `cash_collected`.

## 10. Stock and reservation
- Stock is reduced when an order is **placed** (reserved), using an atomic conditional update inside a transaction.
- Online-payment orders still `unpaid` after **30 minutes** (OWNER TO CONFIRM) are cancelled automatically and stock is returned.
- Every change is a row in `inventory_movements`. The stock number is never edited directly.

## 11. Guest checkout
Allowed. Account creation is offered after the order. Guest orders can be looked up with order number + phone. Guest orders are attached to an account when a verified email or phone matches.

## 12. Cash on Delivery protection
- First-time COD customers verify their phone with an OTP at checkout, or staff confirm by phone before the order moves from `pending` to `confirmed`.
- New customers: max **2** open COD orders per phone number (OWNER TO CONFIRM).
- Orders above the high-value threshold (**OWNER TO CONFIRM**) need online payment or a confirmation call.
- Blocklist (phone, IP, address fragments) is checked at checkout.
- Flags for review: duplicate orders from one phone within minutes, many orders from one IP, name/phone mismatch, past refused or returned parcels.

## 13. Reviews
Only customers with a **delivered** order containing the item may review, once per item. Rating 1-5, optional title and text. Reviews start `pending` and are approved/published by **admin** (not ordinary fulfillment staff). Only **administrator-approved** reviews count in the rating summary. Shown with a "Verified purchase" label.

## 14. Bestsellers
Computed by a scheduled job into `bestseller_snapshots` for `this_month`, `this_year`, `all_time`. Ranking = units sold in `delivered` (or `confirmed`) orders. Scope: books only or all products: **OWNER TO CONFIRM** (default books only; page copy must match).

## 15. Returns
Window and rules: **OWNER TO CONFIRM** (design says 7 days if damaged or wrong). Return request with reason and optional photos; staff approve, receive, restock or write off via inventory movements, and record the refund amount and method.

## 16. Social proof and claims
Never show a made-up number, review or quote. Use computed numbers and approved reviews only.

## 17. Newsletter
Double opt-in. One-click unsubscribe in every email. Store consent date.

## 18. Legal and contact details
Shop address, phone, email and approved trade/VAT details are entered by the owner in the **admin Settings** interface, persisted in the `settings` table, and displayed by public pages/invoices. `docs/OWNER_INPUTS.md` is a planning checklist, **not a runtime data source**.

## 19. Admin-only content publishing (owner decision)
- Only admins with active 2FA may **add/edit/archive/publish** catalog products, images, categories, collections, editorial pages, banners, hero, nav/footer, promotions and store content. Staff may only perform delegated order operations, not public content edits.
- Draft data and media must never appear on public pages. Preview is protected and read-only. Publishing validates required data; cache refresh follows a successful transaction.
- Product image binaries live in secure media storage; PostgreSQL stores media metadata, references and state. Public data always comes from approved published database records.
- No required production seed, CSV or manual DB insertion to run the shop; bulk import is optional admin-only and uses the same safety checks.
- Selling price and stock are server-validated regardless of any values entered through the admin UI. Every content, price and inventory change has a named audit actor.

## 20. Approved M10 shopping policy (2026-12-05)

- Cart uses current published prices through the sole `src/server/pricing` entry. Show **Available items subtotal** in integer poisha; no delivery, campaigns, coupons, gifts, VAT claim or final payable total is implemented. Unavailable/invalid quantities are retained, excluded and explained. A cart reserves no stock.
- Pre-orders may be favorited but cannot be added to cart. Multi-option products require a deliberate option; one-option products may be added directly. Add all adds one eligible unit per favorite, reports skipped/ambiguous items and preserves favorites.
- One owner may save at most 100 distinct cart variants and 200 favorite products. Guest authority lasts 30 days. Share links last seven days, bounded by guest expiry; creating a replacement or Stop sharing revokes the old link.
- Verified customer sign-in merges guest lists once. Duplicate quantities are capped to stock/10 with feedback. Capacity failure rolls back the whole merge, retains both lists and offers review/retry. Old guest authority never grants account access; customer logout starts a separate anonymous view.
- Sharing is explicit and read-only, showing only current published records without owner identity. No real message is sent. This confirms M10 policy only; unrelated unconfirmed business values above remain pending.
