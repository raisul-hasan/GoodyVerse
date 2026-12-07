# Report: Local COD commerce core

**Plan:** [Commerce core](../plans/2026-12-06-commerce-core.md), including approved Amendments 1-5 and all four separate sensitive scopes.
**Branch:** feat/commerce-core
**Date:** 2026-12-06–2026-12-07 (Asia/Dhaka)
**Status:** Verified locally; awaiting owner ACCEPTED. Local checkout switch enabled; actual ordering awaits owner-published prerequisites.

## 1. What was done

- Finished and locally enabled the approved cart/favorites checkpoint.
- Added administrator checkout-policy and delivery-zone forms: incomplete drafts, saved previews, complete deliberate publication, archival, current legal references, mandatory owner-entered VAT/COD/delivery/number choices and audit.
- Built guest and verified-customer COD checkout, including saved-address copying, dependent geographic choices, a fresh signed final review and exact integer-poisha item/delivery/VAT calculation through the sole pricing function.
- Orders, immutable item/contact/address/policy snapshots, atomic stock movements, idempotent receipt, unpaid COD record, timeline and unsent notification queue commit together. Last-copy and simultaneous phone-limit tests enforce one valid result. Only the acting cart's purchased rows are cleared; favorites/history remain.
- Added protected confirmation/tracking and real account counts, newest-first order history/detail, eligible cancellation, saved address add/edit/default/archive and explicit same-browser guest claims. Both the active guest capability and a currently verified matching email are required; reference/phone/email alone cannot grant access. Logout clears guest order authority.
- Added current-2FA administrator order list/filter/pagination/detail and confirm/pack/manual ship/deliver/cancel operations. First-time/high-value confirmation must be recorded before confirmation. Exact COD cash collection is recorded once after delivery, with a unique reference, event and audit. No courier booking, payment gateway or message sender is pretended.
- Kept screenshot charcoal as default, the exact Paper & Pine alternate, centralized fonts/tokens, mobile layouts and reduced-motion behavior. The account composition follows reference 10. Footer wording now reflects actual published checkout readiness.

## 2. Files changed

- Persistence: `prisma/schema.prisma`, the reviewed forward `20261206000000_commerce_core` migration and `scripts/migrate-commerce.ts`. Both owned test and exact Singapore development have 49 private RLS tables. All 36 previous table counts and old stock/ledger fingerprints were preserved at migration; applied SQL/checksums remain unchanged.
- Services: `src/server/commerce`, `delivery`, `checkout`, `orders`, `addresses`, `payments`, `notifications` and the shared `inventory/transactions.ts`; existing pricing, permissions, customer logout, environment and route guards extended within approval.
- Pages/components: `/admin/commerce`, `/admin/delivery`, `/admin/orders`; `/checkout`, `/order-confirmation/[id]`, `/track-order`; `/account`, `/account/orders`, `/account/addresses`; shared footer/cart/price/account/admin components and token-based component CSS.
- Verification/tooling: the approved setup helper now counts the exact 49 application tables separately from inaccessible Prisma history, matching the reviewed migration audit; actual activation retains its role/RLS/configuration guards and uses the exact HTTPS wrapper origin ephemerally. No schema/grant/policy changed. Listed unit/real-DB/browser cases, separate `playwright.commerce.config.ts`, default-off baseline checkout, prepared CI steps, `scripts/setup-commerce.ts` and `.env.example`. No package/lockfile change or dependency installation. Ignored private local inputs/artifacts were handled without printing values.
- Documentation: business rules, architecture/data/pages/security/roadmap, owner-input checklist, operating guide, feature map, README, START-HERE, plan, PROGRESS and DECISIONS. The owner's pre-existing `next-env.d.ts` development imports must remain unstaged and restored after the last framework command.

## 3. Deviations from the plan

All source-inventory additions were approved first: Amendment 1 bounds retained singleton test-menu draft membership without deletion/history loss; Amendment 2 makes three admin preview/live links load on demand; Amendment 3 adds only the Footer status prop/copy; Amendment 4 synchronizes one legacy footer literal and adds fixed-only CMS readback diagnosis; Amendment 5 replaces the category directory count fan-out in its three explicitly approved files.

Routine fixes within listed files retained all original assertions. New order tests scope the actual dialog/address panel, request chronological raw event reads and observe native dialog close/focus completion before entering the next fields. A name-based wait returned early when the title changed; no timeout/retry/security option changed. Footer readiness is checked on public tracking to avoid unrelated retained DB-only synthetic image fixtures in a generic Shop visit. Original media/catalog/publishing cases remain enabled.

## 4. Test results

Actual retained summaries at the current implementation:

```text
Unit: Test Files 20 passed (20); Tests 224 passed (224).
Integration: Test Files 17 passed (17); Tests 107 passed (107), 51.58s.
Commerce browser suite: 24 passed (2.1m), all six projects, zero retries; includes extended saved-address checkout.
Extended saved-address customer checkout: 6 passed (59.4s), all six projects.
Build: completed successfully.
Type-check: route types generated successfully; tsc exit 0.
Lint: exit 0, max warnings 0.
Formatting: All matched files use Prettier code style!
Contrast: charcoal 37/37; paper-pine 37/37.
Original browser regression: 180 passed (11.9m), all six projects, two workers, zero retries.
Disabled-checkout 404 correction: 6 passed (11.9s), unchanged original route cases.
Components: 12 passed (28.3s).
Amendment 4 scaffold regression: 24 passed (39.6s), all six projects.
Fresh Amendment 4 unit suite: 224 passed / 20 files; build/lint/types/source-format pass.
Local activation: exit 0; exact development role and 49/49 application RLS tables verified.
Actual HTTPS preview: 14 public-page visits and 10 protected-route checks across 1280px/360px passed; no console/page errors, failed responses or horizontal overflow.
```

Privacy scan: 57 built public files, 96 actual development public files, 65 server traces and 419 tracked/untracked source files; configured secret values in public/development/source zero (including all retained preview runs' rotated keys), credential/mail/test-DB/private-TLS artifact traces zero, sensitive commerce traces zero. Fifteen trace groups reference synthetic test WebP images; see limitations below. Earlier scan classification included those technical images as private artifacts; fixed-category inspection distinguished exact generated image paths from actual credentials. No secret-value finding was suppressed.

Current retained evidence includes `.local/commerce-a5-quiet-baseline.log`, `.local/commerce-a5-final-commerce.log`, `.local/commerce-a5-full-integration.log`, `.local/commerce-a5-unit.log`, and `.local/commerce-a5-*` build/lint/types/format/contrast/privacy logs. Earlier evidence is ignored under `.local/commerce-final-*`, `.local/commerce-customer-checkout.log`, `.local/commerce-original-baseline.log`, migration/preview logs and masked/nonsensitive visual captures. Failure evidence is retained. Native Firefox needs command execution outside Windows command confinement; an about:blank control reproduced the confinement crash and passed with native process access. Browser security settings stayed unchanged. The interrupted run stopped at 110 passes without a final summary. A separate full run under heavy background load finished 176 passed / four Firefox timing failures (19.8m); traces show successful server replies for the inspected UI states. The owner paused heavy apps; measured CPU fell from 78 to 24 percent. The unchanged controlled full run passed all 180 (11.9m). This records an environment contribution without claiming a separate application fix or a single cause for every historical failure. Existing Windows WebKit native SameSite reporting limitation remains covered by the previously approved wire-header/cross-origin checks; no real Safari or remote CI result is claimed. Pinned pg emits a deprecation warning; no query/security assertion is skipped.

## 5. How you can check it by hand

The owned HTTPS development preview is running at **https://127.0.0.1:3000**. Desktop/360px public routes, keyboard entry, overflow, empty/unavailable states and guarded redirects passed without console/page errors or failed responses. Actual merchant readiness is false: publish your policy, legal pages and COD delivery areas before ordering opens. The agent entered no development merchant/order fixtures. To start the app later:

```powershell
Set-Location G:\GoodyVerse
npm run dev:https
```

1. Open `https://127.0.0.1:3000/sign-in/admin`, use the existing owner identity and complete private authenticator 2FA. Do not paste credentials or re-bootstrap.
2. Open `/admin/commerce` and `/admin/delivery`. Enter actual merchant values and select already-published terms/returns. Save, preview, deliberately publish. No example fee, tax, number, COD cap, legal promise or catalog entry has been seeded in development by the agent.
3. Enter/publish a real product and its stock movement through the existing admin forms. In a separate buyer profile, use `/shop` → Add to cart → `/cart` → Continue to checkout. Choose actual geography, agree to the policies, review the final total and place COD. Missing merchant data correctly keeps new ordering unavailable.
4. Read the actual protected confirmation. Guest access depends on this browser's independent secure cookie. `/track-order` matches reference/phone only within current ownership; another clean profile receives no details.
5. Use `/sign-in` and the guarded local admin preview inbox for a separate customer's verification. `/account`, `/account/orders` and `/account/addresses` show real records/counts. Explicitly claim eligible browser guest orders; add/default/edit/archive addresses. Cancel only pending/confirmed orders. Past ordered facts remain unchanged.
6. In `/admin/orders`, confirm the manual human call when required, then pack, enter actual carrier/reference, ship and deliver. Record only actual exact cash received after delivery. Verify its reference/time, timeline and audit. No external provider is contacted.

Full click-by-click instructions are in [the operating guide](../13-admin-operating-guide.md).

## 6. Known issues and shortcuts

- This is the approved local COD slice, not the full roadmap or a deployable production system. Runtime deliberately rejects non-local operation. Online payments/refunds, campaigns/coupons/gifts, actual email/SMS/OTP/social/bot/courier integrations, profile/security editing, cross-device claims, returns/reorder/invoices, moderation/newsletter/bestsellers/reporting and remaining launch work are outside this batch.
- Merchant data, legal content, fees/VAT/number/COD choices and real photography remain owner-entered through guarded admin. Empty/unavailable development states are intentional. No real message or parcel booking occurred; the outbox is unsent.
- CI has been prepared but not pushed/run remotely. No merge, main push, deployment, paid resource or production/staging mutation was performed. Independent launch security review, production configuration, packaging exclusions, real provider setup, backups/restore and monitoring still need later approved work.
- The development output tracer references retained synthetic `.local/test-media/assets/.../*.webp` files in 15 trace groups. They are generated technical fixtures, not leaked credentials or real customer photos. Exclude test artifacts from a future production package during the approved launch task; no production package is being released here.
- First-order numbers may have sequence gaps after rolled-back allocations, as approved. The number base becomes immutable after an order exists. Address/delivery archival and all prior revisions/ledger/event/audit rows are retained.

## 7. Proposed next step

Owner reviews the local COD batch and replies ACCEPTED or requests fixes. Publish real catalog/content, legal pages, checkout policy and delivery areas through the guarded admin walkthrough to open local ordering. After acceptance, confirm the next roadmap slice; online payments, real messaging/courier and production preparation/deployment still require their own approved work.

## 8. Docs updated

PROGRESS, DECISIONS, the plan and matching business/architecture/data/pages/security/roadmap/owner/operating/feature documentation are updated; final results will replace the pending entries before requesting acceptance.

## Admin/publishing/branding verification

- New real admin forms exercised from draft to preview/publication/archive; footer status changes after policy publication/unpublication without deployment.
- Actual browser guest/customer purchase, claims/address operations and administrator fulfilment/cash collection verified against the isolated database.
- Negative ownership/expiry/revocation, guest/customer/staff denial, exact admin 2FA/action guards, CSRF and monetary/stock/replay races have automated coverage.
- Real development media storage was initialized/verified in the earlier working-app scope. This batch preserves that provider and creates no new bucket or merchant upload. Technical fixture media is isolated.
- Both theme presets and normal/reduced motion/mobile overflow checks run; actual checkout/delivery/account captures were inspected against the supplied direction. No theme token/font changed.
- No merchant step requires SQL/CSV. Final owner acceptance remains pending.

**Reply `ACCEPTED` to mark this done, or tell me what to fix.**
