# Storefront feature map

**Date:** 2026-12-07

**Current scope:** The owner accepted the charcoal correction on 2026-12-05. The approved `docs/plans/2026-12-06-commerce-core.md` adds the local COD commerce batch below; the scoped local batch was verified and owner-ACCEPTED on 2026-12-07, as recorded in PROGRESS/report. No complete original milestone or production acceptance is inferred.

| Reference | Existing functional foundation | Accepted correction (2026-12-05) | Still missing / dependency |
|---|---|---|---|
| 11 Home | Published CMS sections, curated products/categories/collections, image/text/button, announcements | Reference proportions; two-column charcoal hero; editable eyebrow/two actions; aligned section links and cards | Quality video requires real media and a separate implementation; reviews/newsletter/bestselling sections need their actual moderation, subscriber and order/reporting services. No fabricated counts/quotes |
| 02 Shop all | Published products/search/filters/current prices, actual cart/favorites/option controls and published VAT disclosure | Desktop sidebar/three-column grid; mobile bottom sheet; compact cards and numbered pagination | Sales/popularity aggregation and instant search suggestions remain |
| 01 Product | Published metadata/options/images/live stock, quantity/cart/favorites and VAT disclosure | Left image/right product hierarchy; keyboard option cards and related publications | Reviews/Q&A/video, optional direct Buy now and remaining content features; delivery estimates come from selected published checkout area |
| 03 Category | Published taxonomy, images and filtered product listings | Books/Stationery groups, live published-product counts, reference-style tiles | Sales-based popular picks await reporting. Taxonomy values come from admin, not screenshot sample names |
| 05 Collections | Guarded save/preview/publish/archive, images/story/ordered membership, public browsing | Featured split-panel collection and smaller cards with real visible-product counts | No fake counts or production collection copy; owner enters actual content through admin |
| 04 Sale | Existing integer-poisha price entry and published compare-at values | Real `/sale` listing of active published discounted options, correct display price/count/filtering | Campaigns/coupons/gifts/countdowns need M9/M17 and confirmed rules. No invented deadline or percentage |
| 06 Bestsellers | Actual COD orders now persist; ranking/reporting not implemented | No invented leaderboard/menu promise | Real order aggregation and agreed scope/time-window rules remain |
| 07 Favorites | M10 persisted guest/customer lists, explicit option preference, bulk add, expiring/revocable read-only sharing | Charcoal card grid, retained alternate, actual counts, keyboard/loading/empty/error states | Scoped local coverage accepted 2026-12-07; no real external message delivery |
| 08 Cart | Persisted current prices/quantities, merge/replay safety, drawer, warnings and enabled checkout link | Reference rows/right summary, mobile stack, real counts/subtotal and VAT notice | Promotions/coupons/gifts remain; final delivery/VAT and atomic stock reservation now occur at checkout |
| 09 Customer sign-in/register | Local registration/verification/sign-in/out/recovery and explicit capability-plus-verified-email guest claim | Separate admin realm, customer panels and encrypted local previews | Real mail/bot/phone/social providers remain M13 |
| 10 My account | Real counts, newest-first orders/detail/timeline, eligible cancellation, saved address add/edit/default/archive, deliberate guest claim | Reference charcoal sidebar/statistics/recent-orders/address composition; retained alternate and mobile layout | Profile/contact/security editing, cross-device claims, reorder/invoice/returns/refunds and other full M15 requirements remain |

| Added commerce page | Working frontend/backend | Remaining dependency |
|---|---|---|
| /admin/commerce | Mandatory owner policy drafts, saved preview, legal references, deliberate publication, audit/current 2FA | Owner enters actual merchant values; no defaults are invented |
| /admin/delivery | Zone/area drafts/preview/publish/archive, fee/days/COD and overlap guards | Owner publishes real geography and promises |
| /checkout | Guest/customer input, available saved address, dependent published geography, fresh signed review, canonical integer VAT/delivery, idempotent COD placement/ledger/snapshots | Online payment, offers, phone OTP and external bot/provider controls remain |
| /order-confirmation/[id], /track-order | Private current-owner/guest capability access, immutable items/address/total/status/timeline/manual tracking | Cross-device phone-only recovery and real courier tracking require later verification/integration |
| /admin/orders | Current-2FA list/filter/pagination/detail; confirm/pack/manual ship/deliver/cancel, exact delivered COD cash/reference and audit | Staff delegation, returns/refunds, exports/invoices and real courier/payment reconciliation remain |

## Shared layout

- Header defaults to Home/Shop/Categories/Sale/Collections and wordmark home navigation; CMS can publish custom menus. Compact composition, active states, keyboard mobile navigation and expandable search are implemented.
- Account works in the desktop header and mobile Menu when local customer auth is enabled. M10 adds Favorites/cart utilities with server counts and mobile Menu links. Bestsellers is not sales-backed yet. Future implementation adds each utility with its actual route/service.
- Footer groups published menu/contact/social data into columns with a bottom rule; unknown contacts/policies stay absent. Published About/FAQ/policy pages already use the guarded page editor.
- Search currently submits a validated server search; instant cover suggestions are not built. The header now opens search in a focus-safe native dialog while retaining the existing validated search behavior.
- Local COD checkout, private order pages and scoped account/fulfilment are implemented. Gateway, real courier/messages, invoice/returns and full remaining M9-M18 features are not implemented. All application changes remain gated to the approved local runtime.

## Theme and future requests

The owner selected screenshot charcoal as the new direction and asked for later client changeability. The approved plan retains Paper & Pine as an alternate and keeps all palette/font control centralized. The separate section 1.7 approval was explicitly granted on 2026-12-05; both central presets and the selector are implemented and verification passes; the owner accepted the correction on 2026-12-05. A public toggle/admin theme editor is a separate optional feature.

## Verification standard

Functional test totals alone do not establish visual quality. Review the matching reference and actual populated/empty page captures at consistent viewports, explicitly checking typography, spacing, colors, imagery/content and interactions. The owner accepted this scoped correction on 2026-12-05; future tasks retain their own approval and acceptance gates. Real merchant records are created only through admin, never by seeding sample screenshot content into the development shop.
