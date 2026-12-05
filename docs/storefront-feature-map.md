# Storefront feature map

**Date:** 2026-12-05

**Current correction:** `docs/plans/2026-12-04-charcoal-storefront-correction.md`, based on commit 944c262. The owner rejected the earlier visual delivery. The owner accepted the scoped correction on 2026-12-05. This map still distinguishes implemented browsing from unfinished commerce/customer features.

| Reference | Existing functional foundation | Accepted correction (2026-12-05) | Still missing / dependency |
|---|---|---|---|
| 11 Home | Published CMS sections, curated products/categories/collections, image/text/button, announcements | Reference proportions; two-column charcoal hero; editable eyebrow/two actions; aligned section links and cards | Quality video requires real media and a separate implementation; reviews/newsletter/bestselling sections need their actual moderation, subscriber and order/reporting services. No fabricated counts/quotes |
| 02 Shop all | Published products, title/author/ISBN search, URL filters, price/stock/sort/page/counts | Desktop sidebar/three-column grid; mobile bottom sheet; nine-result pages; compact cards, sort and numbered pagination | M10 adds real cart/favorite controls and option selection. Popularity needs real sales data; no fake Most popular sort |
| 01 Product | Saved/published metadata, author, real variants/price/stock, gallery/specifications/description | Left image/right product hierarchy; keyboard option cards and related published products | M10 adds quantity/cart/favorites; Buy now/checkout require M11-M12; delivery promises require confirmed business rules; reviews/Q&A/video require their real content/services |
| 03 Category | Published taxonomy, images and filtered product listings | Books/Stationery groups, live published-product counts, reference-style tiles | Sales-based popular picks await reporting. Taxonomy values come from admin, not screenshot sample names |
| 05 Collections | Guarded save/preview/publish/archive, images/story/ordered membership, public browsing | Featured split-panel collection and smaller cards with real visible-product counts | No fake counts or production collection copy; owner enters actual content through admin |
| 04 Sale | Existing integer-poisha price entry and published compare-at values | Real `/sale` listing of active published discounted options, correct display price/count/filtering | Campaigns/coupons/gifts/countdowns need M9/M17 and confirmed rules. No invented deadline or percentage |
| 06 Bestsellers | No completed order/reporting subsystem | Clearly documented as missing; no invented leaderboard/menu promise | Real order aggregation and agreed books/stationery/time-window rules; M11/M17 and owner inputs |
| 07 Favorites | M10 persisted guest/customer lists, explicit option preference, bulk add, expiring/revocable read-only sharing | Charcoal card grid, retained alternate, actual counts, keyboard/loading/empty/error states | Await scoped owner acceptance; no real external message delivery |
| 08 Cart | M10 current server pricing, persistent quantities/removal, merge/replay safety, drawer and current-publication warnings | Reference item rows/right summary, stacked mobile, actual saved-unit badge and available-items subtotal | Full M9 delivery/promotions and M11 checkout/order/stock reservation; no fabricated checkout |
| 09 Customer sign-in/register | Local email/password registration, explicit verification, sign-in/out and recovery; separate administrator realm | Two-panel customer forms and working Account entry; encrypted local preview messages | Original M4 partial: guest-order claiming needs M11; external mail/bot/phone/social services need M13 |
| 10 My account | Guarded M4 landing shows actual customer name/email/verified status and logout | No fake order/history/profile dashboard | Full M15 order/address/profile/return flows, depending on orders |

## Shared layout

- Header defaults to Home/Shop/Categories/Sale/Collections and wordmark home navigation; CMS can publish custom menus. Compact composition, active states, keyboard mobile navigation and expandable search are implemented.
- Account works in the desktop header and mobile Menu when local customer auth is enabled. M10 adds Favorites/cart utilities with server counts and mobile Menu links. Bestsellers is not sales-backed yet. Future implementation adds each utility with its actual route/service.
- Footer groups published menu/contact/social data into columns with a bottom rule; unknown contacts/policies stay absent. Published About/FAQ/policy pages already use the guarded page editor.
- Search currently submits a validated server search; instant cover suggestions are not built. The header now opens search in a focus-safe native dialog while retaining the existing validated search behavior.
- No checkout, order confirmation/tracking, gateway, customer order area, courier, message or invoice implementation is claimed. Refer to M9-M18 in the roadmap for prerequisites.

## Theme and future requests

The owner selected screenshot charcoal as the new direction and asked for later client changeability. The approved plan retains Paper & Pine as an alternate and keeps all palette/font control centralized. The separate section 1.7 approval was explicitly granted on 2026-12-05; both central presets and the selector are implemented and verification passes; the owner accepted the correction on 2026-12-05. A public toggle/admin theme editor is a separate optional feature.

## Verification standard

Functional test totals alone do not establish visual quality. Review the matching reference and actual populated/empty page captures at consistent viewports, explicitly checking typography, spacing, colors, imagery/content and interactions. The owner accepted this scoped correction on 2026-12-05; future tasks retain their own approval and acceptance gates. Real merchant records are created only through admin, never by seeding sample screenshot content into the development shop.
