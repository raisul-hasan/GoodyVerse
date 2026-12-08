# 08. Security, testing, performance, launch

**Catalog preparation boundary, 2026-12-08:** Apply [the release checklist](CATALOG_DEPLOYMENT.md) before manual publication. Tests use a separate owned 55433 cluster and exactly 50 private RLS app tables; never the original 55432/M9 data. Keep all original assertions and sensitive tracing rules. New staged specs disable traces/videos/automatic screenshots and exercise the 10 MB limit, publication, negative auth/origin and closed features. Per-target generated route validators are strictly compiled through ignored type configurations; compiler/security flags stay intact. Windows provider packaging encountered EPERM creating a symbolic link; Ubuntu cannot start because its registered disk is missing. Independent Linux CI and real host smoke checks remain owner-run requirements, not claimed passes. No CI/push/deployment was triggered by the agent.

**Commerce checks, 2026-12-06:** The separate `npm run test:commerce` suite runs all six existing browser projects sequentially with CHECKOUT_ENABLED=true; the original suite keeps CHECKOUT_ENABLED=false and every old case. New cases suppress sensitive traces and clear failed DOM context. Unit/isolated DB coverage includes integer VAT/delivery/overflow, signed stale quotes, last-copy and phone-cap competition, exact replay, current ownership/expiry/revocation, explicit verified-email-plus-browser claims, immutable snapshots/history, unique address defaults/cap, stock reversal and COD settlement. Order/address requests use same-origin checks, signed loopback client identity and DB rate limits; administration additionally requires exact current permission and 2FA. Private routes receive no-store/no-referrer and verify order authority before streaming. CI is prepared for both suites and components/contrast; it has not been pushed or run remotely for this batch. Existing Windows WebKit SameSite limitation/approved header-based coverage remains documented; do not infer production Safari or launch approval.

**Customer development checks, 2026-12-05:** M4 uses strict server schemas, customer-only signed cookies, current database guards, same-origin/signed client-address checks, shared DB limits and honeypots. Email verification/reset require explicit single-use POST proofs; fragment tokens are cleared from browser history and never returned in auth bodies. Preview envelopes are encrypted and workspace/run-owned; `/admin/dev/auth-mail` requires the exact `auth.preview-mail.read` administrator permission and current 2FA. Both customer flags default disabled and preview is local HTTPS loopback only. The newly approved customer browser spec omits secret-bearing traces and clears failed-page DOM artifacts; every assertion and existing security suite remains enabled. This is development evidence, not real inbox delivery, CAPTCHA, production Safari enforcement or launch sign-off.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

## 1. Security checklist (every line must be true before launch)

- [ ] Passwords hashed with Argon2 or bcrypt; sessions in secure, httpOnly cookies; CSRF protection on.
- [ ] Login, OTP, reset, contact, review, question, newsletter and order endpoints are rate-limited.
- [ ] Admin and delegated order-fulfillment staff require two-factor login; all admin routes and actions check **exact action permissions** server-side, no public admin registration; only admin can write/publish catalog/media/site content; every admin write is audit-logged.
- [ ] All input validated server-side with Zod; queries only through the ORM; output escaped; admin rich text sanitized.
- [ ] Prices, totals, stock and roles never come from the browser.
- [ ] Payment callbacks verified through the gateway validation API; no card data on our servers.
- [ ] Media upload endpoints are admin-only, validate 2FA/permission/content type/decoded image/size/dimensions, generate safe storage keys, re-encode/strip metadata, and enforce storage access policies; no privileged key in browser.
- [ ] Security headers: Content-Security-Policy, HSTS, X-Content-Type-Options, Referrer-Policy, frame protection. HTTPS everywhere.
- [ ] Secrets only in environment variables; secret scan of the repository history is clean; dependency audit clean.
- [ ] Error pages show no stack traces; logs hold no passwords, OTPs, tokens or card data.
- [ ] Account and login errors do not reveal whether an email or phone is registered.
- [ ] Privacy policy matches what is actually collected; user data deletion works.
- [ ] Database not publicly reachable except through the app; least-privilege database roles.

## 2. Test plan

**Unit (Vitest):** pricing (all cases below), delivery fee by zone, promo validation, effective price and badge, status transitions, OTP rules, phone normalization, slug/SKU rules.
Pricing cases: normal item; compare-at sale; campaign sale; expired campaign; percentage code; fixed code; code below minimum; code over limit; campaign vs code (lowest wins); free gift available; free gift out of stock; free delivery threshold; each delivery zone; quantity above stock; item sold out after added; rounding.
**Integration (real test database):** order creation reduces stock; two simultaneous orders for the last copy give one success; cancel returns stock; inventory movements sum equals stock; payment callback idempotency; wrong-amount callback rejected; cart merge on login; guest order claim; role guards on every admin route; unpaid reservation release job.
**End-to-end (Playwright):** browse, filter, search, view product and switch variants, add to cart, favorites and share, checkout with COD, checkout with sandbox online payment, register, verify, log in, view orders, cancel an order, admin creates a product in admin without CSV (author/category/cover+alt/variants/opening stock/draft/preview/publish), new product appears in Shop/Search/Category/Home without redeploy, admin updates media/price/stock, optional admin CSV import, denied uploads and catalog mutations from non-admin, admin processes an order to delivered, admin approves a review, a customer leaves a review, newsletter double opt-in, forgot/reset password.
CI runs lint, type-check and all tests on every push; failing tests block merge.

## 3. Manual QA scenarios (owner and agent)

Guest purchase; account purchase; wrong and expired promo code; out of stock during checkout; price change while in cart; failed card; cancelled payment; paid but closed tab; double-clicking Place order; session expiry mid-checkout; every delivery zone; cancel an order; return and refund; password reset; Google and Facebook login; OTP wrong, expired and resend; very long names and addresses; Bangla text in names and addresses.
Devices: low-end Android, mid-range Android, iPhone, tablet; Chrome, Safari, Firefox, Edge; slow mobile data.
Usability: 3-5 people who are not the builder complete a purchase unaided while the owner watches.

## 4. Performance and quality budgets

Lighthouse mobile 90+ (Performance, Accessibility, Best Practices, SEO) on Home, Shop, Product, Checkout, on a throttled connection. Largest Contentful Paint under 2.5s on throttled mobile; no layout shift from images or fonts; JavaScript per page kept small (lazy-load heavy components and animation code). Database queries indexed; no N+1 queries on listing pages. Load test (k6 or similar) at expected peak (a viral Facebook post) with no errors.

## 5. Deployment checklist

- [ ] Paid production hosting (free tiers are for building and testing only; do not take real orders on them)
- [ ] Real domain on Cloudflare DNS, HTTPS forced, www and alternate domain redirects
- [ ] Production environment variables set; live gateway, SMS and courier credentials only after owner approval
- [ ] Database migrations run automatically on deploy after owner approval
- [ ] Cron jobs scheduled and secured with `CRON_SECRET`
- [ ] Sentry, uptime alerts to the owner's phone, log retention on
- [ ] **Automatic daily database backups plus an off-platform copy; a restore into a spare database tested successfully**
- [ ] Rollback plan written and tried once
- [ ] Sitemap submitted to Google Search Console; robots.txt blocks cart, checkout, account, admin

## 6. Pre-launch checklist

- [ ] Legal pages done and contact details correct everywhere
- [ ] Real payment and real refund completed once; settlement reached the bank
- [ ] SMS sender approved and delivering; emails land in the inbox (SPF, DKIM, DMARC verified)
- [ ] Courier account live; a real parcel delivered through the system
- [ ] Real stock counted and entered; every product page checked
- [ ] No placeholder text, images or numbers anywhere
- [ ] Accessibility and performance targets met; tested on real phones
- [ ] Staff trained: COD confirmation calls, packing, courier handover, returns and refunds
- [ ] Analytics, pixels, monitoring, alerts and backups live
- [ ] Support routine ready (who answers Messenger, WhatsApp, phone, email; target response times)
- [ ] Daily routine written: check new orders, confirm COD, pack, hand to courier, mark shipped, handle returns, weekly COD cash reconciliation

## 7. Launch

Soft launch to friends, family and existing shop customers; track every order from payment to delivery; fix problems. Then public launch (Facebook, Instagram, in-shop QR code, parcel inserts, newsletter). For two weeks check daily: errors, failed payments, stuck orders, unconfirmed COD, stock mismatches, customer messages.

## 8. After launch

Weekly: sales, bestsellers, abandoned carts, returns, questions, reviews; confirm backups ran; scan the audit log. Monthly: dependency and security updates on staging first; reconcile gateway and courier statements; check speed. Quarterly: test a backup restore; review staff access.

## 9. New release gates for admin-first publishing and visual quality

- [ ] An admin enters a real product, image, description, price and stock through the **browser**, publishes and sees it on all public catalog surfaces (no DB GUI/SQL/CSV/deploy).
- [ ] Admin updates homepage hero, category, navbar/footer and About page from admin; publish/unpublish changes reflect correctly after revalidation.
- [ ] Guests/customers/staff cannot access catalog/media/CMS write endpoints, even with forged requests; first admin not bootstrapped from a public signup.
- [ ] Media storage and DB references stay consistent; rejected uploads never create publicly visible broken files; a product cannot publish with missing required media or invalid variants.
- [ ] Draft/scheduled/archived products cannot leak to search, API, JSON-LD, sitemap or direct URLs; authorized preview is private.
- [ ] Both **charcoal** and **Paper & Pine** presets and shared fonts pass contrast/accessibility tests and can be changed centrally; reduced-motion on real device does not break controls.
- [ ] Motion never blocks Add to Cart, checkout, form validation, keyboard navigation or low-end mobile performance.
- [ ] Production data is entered/published via admin and contains no sample products, claims or images. Optional CSV is not mandatory.

Official implementation reference: Next.js cache invalidation APIs and versions at https://nextjs.org/docs/app/getting-started/revalidating ; Supabase storage policies at https://supabase.com/docs/guides/storage/security/access-control .

## M10 verification scope

Shopping tests cover forged price/owner/stock fields, origin/proxy spoofing, no-store/no-referrer responses, current customer authority, separate admin/customer realms, hashed/expired/consumed capabilities, share revoke/replace/expiry, append-only receipts, strict DB owner/quantity/composite-FK/RLS/grants, exact integer pricing, changed publication, capacity rollback and concurrent replay/merge. Browser cases exercise actual sign-in/logout merge, option preference, bulk add, private sharing, keyboard drawer and both presets at 360/768/1280px.

New capability-bearing shopping specs use no traces or sensitive screenshots; screenshots contain only isolated public technical products. Existing browser security assertions and the previously approved Windows WebKit SameSite inspection limitation remain. No check is waived for M10. This does not complete the full future pricing/checkout/payment/launch checklist above.
