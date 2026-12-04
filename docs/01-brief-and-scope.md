# 01. Project brief and scope

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.


## The business
**Goody Verse** is a real bookshop in Banglabazar, Dhaka, selling books and stationery (notebooks, journals, bookmarks, greeting cards). The shop holds all licenses and rights for the titles it sells. This project builds its online shop. Tagline: *Books and stationery for people who write in the margins.*

## Customers
Readers and gift buyers in Bangladesh, mostly on **mobile phones** and mobile data, mostly paying **Cash on Delivery**, increasingly with **bKash, Nagad and cards**. Social media (Facebook, Instagram, Messenger) is a major traffic source. Language for version 1: **English**. Currency: **BDT** (shown as `Tk`).

## Goals
1. A calm, editorial bookshop experience using the approved **charcoal** default and retained **Paper & Pine** alternate, **Fraunces** display and **DM Sans** body; purposeful motion for clear feedback without visual noise. These are centrally changeable for the client with an approved design-token plan.
2. Orders that are accurate: right price, right stock, right payment, right address.
3. **Admin-first operation:** only an authorized administrator can add or publish products, covers, book details, variants, stock, categories, collections, homepage sections, banners, images and policy pages via the admin UI. Content is stored in PostgreSQL/object storage and automatically displayed on public pages. Optional staff can only perform explicitly delegated order-fulfillment tasks.
4. Protection from fake and abusive Cash on Delivery orders.
5. A site that is fast on cheap phones and slow connections.

## In scope for version 1 (everything below is required)
**Storefront:** Home, Shop (filters, sort, pagination), Product page (edition and format variants), Category browsing, category listing pages, Sale (with countdown), Collections and collection pages, Bestsellers (this month, this year, all time), Search with suggestions, Favorites (with share link and add-all-to-cart), Cart (and cart drawer), Checkout (guest allowed), Order confirmation and guest order lookup, Sign in and register (email, phone, Google, Facebook), password reset, email and phone verification, My account (overview, orders, order detail, addresses, account details), static pages (About, Contact, FAQ, Delivery information, Return and refund, Privacy policy, Terms and conditions), 404 and error pages, newsletter signup, "Ask about this book" form, verified-purchase reviews with moderation.

**Commerce:** variants with SKU, price, compare-at price and stock; sale campaigns with dates; promo codes; free-gift (free bookmark) rule; delivery zones and fees; Cash on Delivery; online payment through SSLCommerz (bKash, Nagad, Rocket, cards); stock ledger; returns and refunds records; invoices and packing slips; courier booking and tracking; fake-order protection.

**Admin panel** (`/admin`, 2FA/admin-only content writes): manual Add Product/Edit/Save Draft/Preview/Publish, product and variant forms, media-library uploads/alt/crop/ordering, optional CSV import/export (NOT required for launch), inventory opening movements and adjustments, categories, authors, tags, collections, orders (full workflow, manual orders), customers, reviews moderation, questions inbox, promo codes, sale campaigns, free-gift rules, banners and homepage sections, newsletter, pages editor, settings, delivery zones, staff and roles, reports, audit log, admin two-factor login.

**Platform:** email and SMS notifications, background jobs, SEO, analytics and ad pixels, accessibility, security hardening, backups and monitoring, deployment.

## Out of scope for version 1
Bangla-language interface, a mobile app, gift cards, subscriptions, loyalty points, multi-vendor marketplace, multiple currencies, wholesale pricing, live chat widget (a Messenger/WhatsApp link is enough).

## Non-functional requirements
- **Mobile-first:** every page designed and tested at 360px first.
- **Performance:** Lighthouse mobile 90+ (Performance, Accessibility, Best Practices, SEO) on Home, Shop, Product and Checkout.
- **Accessibility:** WCAG 2.1 AA target, keyboard usable, 4.5:1 text contrast.
- **Security:** see `docs/08-security-testing-launch.md`.
- **Reliability:** no overselling; verified payments; daily backups with a tested restore.
- **SEO:** clean URLs, sitemap, structured data, Open Graph previews for Facebook/WhatsApp sharing.

## Reference material
- `design/reference/` screenshots (11 pages). Known flaws: `docs/KNOWN_DESIGN_ISSUES.md`.
- The **current design direction** is screenshot charcoal with Fraunces + DM Sans; Paper & Pine is the retained alternate (see `05-design-system.md`). The client may request changes later; central theme tokens and one font module make customization straightforward. Category design may be reworked without changing catalog data.
- **No product-entry spreadsheet or SQL is required.** The owner enters and publishes all actual catalog/media/content in admin. See `11-admin-cms-and-media.md` and `13-admin-operating-guide.md`.
