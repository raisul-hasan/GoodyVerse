# OWNER INPUTS (merchant-specific facts; agents ask when needed for the dependent milestone)

**Manual catalog launch, 2026-12-08:** Owner selected Netlify plus a separate Singapore Supabase production project and will operate deployment personally. Production site/project/origin/pooler values remain unconfigured in the public manifest; this file records no invented IDs or credentials. Owner supplies those values and real products/photos/contact/legal/site content at the relevant manual setup steps. Payments, delivery pricing and future commerce details are not prerequisites for this browsing-only launch. See [the deployment guide](CATALOG_DEPLOYMENT.md).

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

Never write passwords, API keys or secrets in this file. Secrets go in `.env.local` or the hosting dashboard only.

## 1. Business identity

- Shop name (exactly as on the trade license):
- Brand name shown on the site: Goody Verse
- Tagline: Books and stationery for people who write in the margins.
- Shop address (Banglabazar):
- Public phone number:
- WhatsApp number (optional):
- Public email address (orders / support):
- Facebook page URL:
- Instagram URL:
- Messenger or WhatsApp chat link:
- Opening hours (for the Contact page):
- Google Maps link:
- Trade license no. / TIN / BIN-VAT (for invoices; confirm what must print):

## 2. Domain and accounts (tick when done; never paste credentials)

- [ ] Domain chosen: ______ registered: [ ]
- [ ] GitHub private repo created
- [ ] Vercel account - [x] Supabase development project (Singapore) - [ ] Cloudflare (DNS, storage)
- Development project created 2026-11-28 under the approved zero-cost setup: `goody-verse-dev`, ID `nsbxedrbzdqikjowbusp`. No production project/deployment or paid resource is approved by this entry.
- [ ] Email sending service account (Resend / Postmark / other: ____)
- [ ] SMS provider account (name: ____) masking sender ID applied: [ ] approved: [ ]
- [ ] SSLCommerz sandbox account - [ ] SSLCommerz live application submitted - [ ] live approved
- [ ] Courier account(s): ____________ API access: [ ]
- [ ] Google Cloud OAuth app - [ ] Meta developer app (Facebook login + Pixel)
- [ ] Google Analytics 4 - [ ] Search Console - [ ] Sentry - [ ] Uptime monitor

## 3. Design decisions — STARTER ALREADY SELECTED BY OWNER REQUEST

- **Selected client-changeable preset:** **charcoal**; exact **Paper & Pine** palette retained as an alternate (full values in `docs/05-design-system.md`). No need to ask for a new palette at kickoff.
- **Selected fonts:** **Fraunces** (headings), **DM Sans** (body and UI). Centralized in one font module so client can change them later.
- **Theme:** charcoal default explicitly selected; central Paper & Pine alternate retained. No public toggle or admin theme editor requested.
- Client change request later? colors ______ / fonts ______ / other ______ (leave blank until client supplies)
- Logo files available (SVG/PNG): yes / no / to be designed (choose before final launch)

## 4. Business values (these override the defaults in docs/02-business-rules.md)

- Delivery fee and days **inside Dhaka**: Tk 60, 1-2 days (from the design; confirm)
- Delivery fee and days **outside Dhaka**: ______
- Any remote-area surcharge: ______
- Free delivery above Tk: ______ (or none)
- Cash on Delivery available in all zones: yes / no
- Free bookmark rule: which orders qualify? ______ (default: every order while the promotion is active, one per order)
- Gift product (SKU) and how many in stock: ______
- Promotion start and end dates: ______
- First order number: GV-______
- Low-stock warning threshold (copies): 5 (confirm)
- M10 cart cap: 10 per variant, subject to current stock; owner approved 2026-12-05. Final order rules await checkout planning.
- High-value COD threshold requiring prepayment or call: Tk ______
- Bestsellers include stationery or books only: ______
- VAT: prices include VAT? yes / no. Show VAT line on invoice? yes / no
- Return window and rules (design says 7 days if damaged or wrong): ______
- Who pays return shipping: ______
- Refund methods offered: ______

## 5. Content

- About page story (or "agent drafts, owner edits"):
- FAQ questions and answers (or "agent drafts"):
- Policy pages: lawyer-checked? yes / no
- Number of products to load at launch: ______
- **Product entry:** through **Admin → Add Product** (required). No spreadsheet needed. Optional CSV bulk import desired later? yes / no / undecided.
- Product photos ready for **direct admin upload**: yes / no (images stored in media storage, references in DB)
- "Our books quality" video ready: yes / no
- Real review or quote for the home page (with permission): ______

## 6. Operations

- Who confirms COD orders by phone:
- Who packs orders:
- Courier pickup arrangement:
- Who will hold the first **admin-only content publishing** account (do not enter credentials here): owner-selected credentials configured privately; one development administrator created on 2026-12-04. First-login authenticator enrollment remains private.
- Optional fulfillment staff (name, delegated order permissions only; never content publishing):

## 7. Admin and publishing preferences (technical defaults already selected)

- Preferred initial media provider: Supabase Storage, approved for the working-app development setup on 2026-11-28; the private development bucket was initialized and its real upload/download/privacy smoke verified on 2026-12-02.
- Image size policy: owner approved 10 MB (10,000,000 bytes) per input image on 2026-11-28; decode/re-encode/pixel/metadata safeguards follow the approved working-app plan.
- Homepage imagery/brand photography ready to upload from admin: yes / no
- Do you want client theme settings editable **in admin** later? Optional phase-2 feature, NOT necessary for initial development: yes / no / decide later
- **Confirmed workflow:** administrator creates all products, descriptions, covers, prices, variants, stock movements and website content via `/admin`; publish to the DB-backed public site; no manual SQL or required CSV. This was requested by the owner on 2026-11-23.

## 8. Customer development choices (approved 2026-12-05)

- Owner approved the M4 customer plan and all four scoped sensitive actions. Password policy: 12-128 characters for customers; preserve administrator policy.
- Delivery for this task: encrypted, ignored local preview inbox with current administrator 2FA; no real email/provider/domain setup or messages. Independent signing/envelope keys were generated privately without displaying values.
- Customer verification/recovery does not grant administrator access. Use separate customer and administrator identities for manual testing.
- Before external delivery: owner must select sender/provider/domain and bot-service policy in a later M13 plan. No values are invented or demanded for this local task. Guest-order claiming depends on M11.

## 9. Shopping choices (approved 2026-12-05)

Items-only current-price M10 delivery; pre-orders favorite-only; guest 30 days; shared list seven days (bounded by guest expiry); 100 distinct cart variants and 200 favorite products. No delivery/VAT/coupon/gift/COD decision is implied. Local development only, with existing customer verification previews and private database runtime.

## 10. Commerce choices and required merchant entry (approved 2026-12-06)

The owner approved the commerce-core batch and all four scoped actions. COD checkout uses current published admin-entered rules; no example fee/VAT/base/limit below has become a merchant fact. In `/admin/commerce`, enter first order number, VAT mode/rate/delivery VAT, open COD limit, high-value rule/threshold, human confirmation readiness and already-published terms/returns. In `/admin/delivery`, enter real division/district/area, fee, expected days and COD availability. Save, preview, then publish deliberately. The first order base locks after an order exists. No development order/config fixture was entered by the agent; test values live only in the isolated test database.

Approved technical boundaries: 10 per variant subject to stock; COD only; human phone confirmation for first-time or configured high-value calls; independent 30-day guest browser capability; explicit claim requires both that capability and a currently verified matching customer email; up to 20 active saved addresses. Real OTP/email/SMS, online payment, courier booking, returns/refunds, additional account/profile functions and deployment await later approved work. Do not paste private values or provider keys into this document or chat.

## 11. M9 planning choices (confirmed 2026-12-07)

- Owner selected the better single discount per eligible item; campaign and code do not combine on that line.
- Codes with per-customer usage limits require verified sign-in; unrestricted codes can work for guests.
- Pre-shipping cancellation returns coupon usage once; historical redemption/release records remain.
- These are planning choices, not implementation/scoped setup approval. The draft plan is docs/plans/2026-12-07-offers-promotions.md. Exact campaign/code/gift values, schedules, eligibility thresholds, real SKU and copy will be entered/published in admin. Other proposed mechanics remain subject to plan approval; no merchant values are invented or added to runtime during planning.
