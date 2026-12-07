# 09. Roadmap — ADMIN-FIRST milestone order (2026-11-23 revision)

**Commerce-core batch, verified 2026-12-07; owner acceptance pending:** The owner approved [the combined commerce plan](plans/2026-12-06-commerce-core.md), its four scoped actions and Amendments 1-5. It covers M10 completion and only selected M9/M11/M12/M15/M16 functionality through five working checkpoints with one final batch ACCEPTED. Admin rules/delivery precede public order acceptance; mandatory merchant values remain owner-entered publications. The scoped implementation includes COD placement/stock, protected order access/claims, account orders/addresses and administrator fulfilment/cash recording. Full promotions/online payments/provider-backed communication, other account/return/reporting features, real content/production hardening/deployment and every excluded original milestone requirement remain. Preserve this roadmap; do not mark entire original milestones Accepted for partial coverage or ask repeated intermediate approval within the approved batch.

**M4 scoped implementation, 2026-12-05:** The owner approved local customer email/password registration, explicit verification, sign-in/out, recovery and an auth-only `/account` landing under [this plan](plans/2026-12-05-customer-accounts.md), including all four sensitive actions. Original M4 remains partial: guest-order account claiming needs M11 and real email/bot delivery needs M13. The landing does not complete M15. Preserve every original milestone acceptance requirement below and wait for scoped owner acceptance before starting another task.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.


**Every milestone requires a plan, `APPROVED`, implementation/test report and `ACCEPTED`** under `AGENTS.md`. No milestone is pre-approved by the existence of this document. Unlike the original kit, the **protected admin and content-entry workflow are built BEFORE the customer storefront**. The merchant can manage real content without SQL, seed scripts, code edits or CSV. Keep the full Goody Verse v1 scope; ordering is a delivery strategy, not a scope cut.

## M0. Project understanding, approved defaults and owner inputs
**2026-11-28 delivery exception:** The owner approved [the working-app batch](plans/2026-11-28-working-app.md), building its selected frontend/backend/database/admin/catalog/CMS/public-read foundations together through four tested checkpoints. One final batch acceptance replaces intermediate sign-offs for that scope only. Preserve every original milestone and report its remaining requirements; no complete milestone acceptance is inferred. Separate sensitive-action permissions remain required.

**Agent:** Read all kit docs and 11 mockups; acknowledge the approved **charcoal** default, retained **Paper & Pine** alternate (Fraunces + DM Sans) and admin-first CMS as owner-selected project defaults. Confirm business values marked OWNER TO CONFIRM; propose ORM, auth and primary media provider and document risks. Prepare an owner-friendly approval plan.
**Owner:** Confirm delivery, VAT, COD, returns, phone/contact, payment/courier accounts; give client-specific changes if desired. These may be completed progressively when the dependent milestone begins.
**Acceptance:** Business uncertainties are recorded; no technical work executed without approval; no re-questioning already-decided theme or admin-first direction.

## M1. Repository scaffold, tooling and environments
**Agent:** Next.js App Router, strict TS, Tailwind, Zod, CI (lint/typecheck/test), Vitest, Playwright, env schema, app layout, safe routes, `.env.example`, branch discipline and staging/production separation. Preview deployment needs separate approval.
**Acceptance:** CI green, basic project runs locally, secrets not committed, plan gates respected.

## M2. Design tokens, font system and responsive UI foundation
**Agent:** Implement **exact starter theme** from `05-design-system.md`, central fonts (Fraunces/DM Sans), design tokens, contrast tests, core storefront+admin components, 360px-first header/footer/shell and reduced-motion infrastructure; `dev/components` unavailable in prod.
**Acceptance:** Central palette/font swaps are isolated; accessible 360px/desktop components; contrast tests and reduced-motion behavior pass.

## M3. Postgres schema, media storage foundation and safe development data
**Agent:** Build versioned schema from `04-data-model.md` including **media assets, publication status and CMS**, constraints/indexes, migration scripts, test database, private/admin-only upload permissions and **dev/test-only** demo fixtures. Initialize production with no fabricated published catalog. Do not create a known-password production admin from seed.
**Acceptance:** Empty DB migrates, no duplicate SKU/negative stock, storage unauthorized upload denied, production seed guard works.

## M4. Customer authentication basics
**Agent:** Chosen auth library, email/password session, verification, reset, secure cookies, rate limits, guest-order account claim; integration tests. Admin account bootstrap is planned separately and never public registration.
**Acceptance:** Verified auth/reset works; account enumeration and abuse prevented.

## M5. Admin identity, role authorization, 2FA and dashboard shell
**Agent:** First admin bootstrap with owner authorization, server-side per-action permissions, admin 2FA, protected routes/actions/uploads, audit framework, content roles (only admin publishes; staff fulfillment-only if delegated), admin navigation and empty dashboard. Social login and phone OTP integration may be implemented here if prerequisites exist; live services remain disabled.
**Acceptance:** Every admin endpoint denies customer/guest/staff content writes even with direct requests; owner admin can sign in with 2FA; audit entries work.

## M6. **Admin catalog creation: products, categories, media and inventory**
**Agent:** Full `/admin/products` draft/new/edit, author inline-create, taxonomy/categories, collections, variants/SKU, validation, media library/upload/crop/alt/order, stock opening and movement forms, private preview, publish/unpublish/archive and cache updates. Admin manual forms are mandatory; optional CSV can come later.
**Acceptance:** Owner adds a brand-new book with cover, metadata, variants and stock via UI only, previews/publishes it, and DB persists all fields. Permission, audit, image and stock tests pass.

## M7. **Admin content/CMS and public settings**
**Agent:** `/admin/content` homepage hero, banners, sections/order, navigation/footer/social links, page editor, FAQ, policies, contact/business settings, media picker, preview, safe rich text, scheduling and publication; permissions and audit. Business-rule settings remain owner-confirmed.
**Acceptance:** Owner changes homepage image/text, creates collection and edits About/FAQ/site links without code change. Unpublished content hidden.

## M8. Catalog read APIs, search, published-only queries and cache invalidation
**Agent:** Read from stored products/categories/collections/media, filters/sort/pagination, search with typo tolerance, authoritative counts, published-only SEO data, media transformations, refresh after admin publish, scheduled start/expiry.
**Acceptance:** Admin-entered products appear in query results, images resolve, drafts never leak and pagination/search/counts are consistent.

## M9. Single pricing/promotion engine
**Agent:** Variants, effective prices, sale campaigns, promo codes, free-gift and delivery fee rules (with admin-configured data) through one integer-poisha pricing implementation; badge math and boundary tests.
**Acceptance:** Every price/badge uses server computation; promotion dates/gift stock and policy choices behave correctly.

## M10. Cart and favorites
**Agent:** Guest and account cart, merge, wishlist and shared links, quantity validation, stale price and stock warnings, cart drawer and feedback.
**Acceptance:** Count/badge match, merge works, direct price tampering rejected.

## M11. Checkout, order state machine and stock safety
**Agent:** Guest checkout, zone selection and review, order snapshots, atomic stock reservation/movements, idempotency, cancellation, guest lookup, status transitions and unpaid-release job.
**Acceptance:** Last-copy concurrency permits exactly one order; cancelled/unpaid reservation stock is restored transactionally.

## M12. COD and SSLCommerz sandbox payments
**Agent:** COD flow, sandbox online gateway, validated IPN/return, reconciliation records, failure/retry/refund recording and verification tests.
**Acceptance:** Forged, duplicate and wrong-amount callbacks denied; no paid state without verified gateway response. Live remains off.

## M13. Email, SMS and customer verification integrations
**Agent:** Queued templates and retries; sandbox SMS OTP/notifications; Google and Facebook login if approved and prerequisites met, verified linking; no blocking checkout when email is down.
**Acceptance:** Functional sandbox sending and verification without leaks; provider failures safely retried.

## M14. **Customer storefront driven entirely by admin-published data**
**Agent:** Home, Shop, Product, Categories, Sale, Collections, Bestsellers, Search, Cart, Favorites, Checkout and confirmation, auth pages, published static pages, responsive content and all states. Use existing 11 mockups only for structural reference, new theme for design; no hardcoded merch data.
**Acceptance:** An admin-published product/image/hero/page shows correctly in all related public routes without redeployment. Full 360px/desktop usability and empty-store handling.

## M15. Customer account area
**Agent:** Account overview, orders/detail, invoices, timeline, addresses, edit/verify contact, returns requests, reorder and deletion.
**Acceptance:** Users can see only their own account/orders, with secure guest lookup and correct newest-first data.

## M16. Admin orders, customers, returns and shipping workflow
**Agent:** Protected orders management, manual orders, COD calls, pack/ship, invoices/packing slips, returns/refunds, customer notes, fulfillment staff restrictions.
**Acceptance:** Fulfillment steps and all status transitions handled in admin; only permitted roles can act; stock and payments reconcile.

## M17. Admin marketing, moderation, reports and optional bulk import
**Agent:** Promotion forms and schedules, coupon/gift management, newsletter, approved-only review/Q&A moderation, bestsellers, reports, audit viewer, **optional** admin CSV import/export with preview/rollback and update-by-SKU. If built, importer uses same validation/services as the manual editor.
**Acceptance:** Owners can manage offers and review requests in admin; optional import never bypasses permissions or stock ledger.

## M18. Courier integrations and fake-COD protection
**Agent:** Approved courier adapter sandbox, shipment creation/tracking/manual fallback, COD verification, order rate limits, duplicate and abuse flags, blocklist and review queue.
**Acceptance:** Test parcel lifecycle and fake-order scenarios pass; production courier use needs distinct approval.

## M19. Purposeful motion and final brand polish
**Agent:** Apply `docs/12-visual-direction-and-motion.md` to real pages: useful transitions and feedback only, no busy animations. Implement reduced-motion alternatives, test keyboard and low-end phones.
**Acceptance:** Site feels polished and compelling without distraction or performance regressions; checkout remains instantaneous and clear.

## M20. SEO, analytics, accessibility and speed
**Agent:** Metadata, JSON-LD, sitemap for published entries only, Search Console, opt-in-aware analytics/pixels, responsive images, WCAG testing and mobile performance.
**Acceptance:** Product structured data correct, drafts excluded, accessibility and Lighthouse targets checked on representative routes.

## M21. Security, reliability and automated QA
**Agent:** Security headers, dependency/secret scans, permission and media audits, pricing/stock/payment tests, backup/restore dry-run, load/performance, independent reviewer.
**Acceptance:** All security items passed or owner-approved exceptions documented; no admin write access from non-admin.

## M22. **Real product and site content entry through admin — no required CSV/SQL**
**Owner:** Uses the finished admin panel to add real stock/products, photos, categories, store info, homepage sections, descriptions, policies, shipping rules. Optional admin CSV for large catalogs, never mandatory.
**Agent:** Train owner using `docs/13-admin-operating-guide.md`, fix issues, verify cross-page propagation, remove dev placeholders and test-only content.
**Acceptance:** Real content created from admin appears across store, no fake reviews/images/claims, owner can independently add another book without coding.

## M23. Production deployment, backups and sandbox-to-live approvals
**Prerequisites:** approved commercial hosting, real domain/provider permissions, live gateway onboarding as needed; free subdomain may be used for development until live provider terms are confirmed.
**Agent:** Explicitly approved deployment, secrets, migrations, HTTPS, monitor, backup+restore, rollback, live payment/SMS/courier only after distinct approval, production validation.
**Acceptance:** Signed production checklist, restore test, real authorized test transaction/parcel as applicable. Do not silently use hobby hosting for commerce.

## M24. Soft launch, public launch and first weeks
**Agent + Owner:** Test with real users/phones/orders, train store operators, verify inventory, payment and courier settlements, soft launch then public launch, monitor problems, document post-launch maintenance.
**Acceptance:** Owner signs off on checkout, fulfilment, content editing and support operations; no unresolved payment/stock failures.

## Global exit criteria across milestones

- `APPROVED` before every plan; `ACCEPTED` before moving to next. Separate high-risk approvals in `AGENTS.md` still apply.
- No customer/admin catalog items are secretly hard-coded. All visible items and images in production originate from admin-managed persisted records.
- Owner can complete **Create → Upload → Save Draft → Preview → Publish → Find in Shop** using the UI, with complete audit history.
- All customer-facing pricing, stock and payment states are recalculated on server; upload permissions enforced server-side.
- Theme and font modules are central, changeable per client with a new approved plan.

## M10 scoped delivery status (2026-12-05)

Implementation follows `docs/plans/2026-12-05-cart-favorites.md`, all four scoped approvals and approved owner-guard Amendment 1. Current-price/item-subtotal pricing supports cart/favorites without claiming full M9 promotions/delivery. Owner acceptance remains required after the final report. M11/M12/M13/M15 and production readiness are not advanced by this task.
