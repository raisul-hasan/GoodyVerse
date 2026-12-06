# Report: Cart and favorites

**Plan:** [M10 plan](../plans/2026-12-05-cart-favorites.md), completed as checkpoint 1 of the approved [commerce-core batch](../plans/2026-12-06-commerce-core.md).
**Branch:** feat/commerce-core (original implementation on feat/cart-favorites)
**Date:** 2026-12-06 (Asia/Dhaka)
**Status:** Checkpoint verified and local shopping enabled. Final owner acceptance belongs to the combined commerce-core report; no separate intermediate gate or whole milestone acceptance is inferred.

## 1. What was done

- Persisted guest/customer carts and favorites, current prices/stock validation, real header counts, option selection, quantity edits, cart drawer and full cart/favorites pages.
- Added explicit seven-day read-only sharing with replacement/revocation, private owner boundaries, atomic sign-in merge, replay protection and logout/cross-tab isolation.
- Applied the five shopping tables and forward owner guards to the owned test and verified Singapore development database; 36 private RLS tables in total. No history, merchant data or branch was deleted.
- Finished the approved streaming/image/font readiness corrections, bounded isolated menu drafts with history assertions, real dialog-close/focus readiness and on-demand admin navigation/preview links. Preserved every original security, visual and keyboard assertion.
- Enabled only the local shopping flag after the complete baseline returned exit code 0. Verified the actual HTTPS development preview without creating a product, order or merchant fixture.

## 2. Files changed

Original M10 implementation groups remain recorded in its plan and Git commits: Prisma shopping models/migrations; server shopping/pricing/config/customer hooks; shopping API/pages/components; responsive styles; setup/migration/test tooling; matching business/architecture/page/security/operating documentation.

Completion changes: storefront-design.spec.ts, admin-cms.spec.ts, shopping-sharing.spec.ts; admin-shell.tsx and the content/collection/product editor preview props; privacy-safe fixed-category shopping service diagnostics; plan/report/memory. The owner's next-env.d.ts development imports are preserved and unstaged.

## 3. Approved changes and preserved history

Original M10 Amendments 1-3 cover the forward nullable-owner guards, semantic-main publishing assertions and real lazy-image scroll preparation. The approved commerce plan incorporates visual Amendment 4 with unchanged 32-44px hero bounds. Commerce Amendment 1 supersedes only isolated fixture menu draft membership through guarded CMS saves, preserving all prior items, snapshots, revisions, public pointers and audit history. Commerce Amendment 2 disables speculative loading on three existing preview/live links. Actual opening and permissions are unchanged.

An earlier concurrent component run removed in-use baseline trace files; subsequent browser suites run sequentially with separate retained results paths. No failed case, assertion, timeout or browser was removed or relaxed. All prior failure evidence remains in ignored diagnostics.

## 4. Actual verification results

~~~text
Unit:        Test Files 14 passed (14); Tests 177 passed (177).
Database:    Test Files 10 passed (10); Tests 82 passed (82); duration 29.76s.
Full browser baseline: 180 passed (10.5m), all six desktop/mobile projects, zero retries.
WebKit publishing: 8 passed (1.2m).
Keyboard/theme/layout focused workflow: 6 passed (24.3s).
Components: 12 passed (43.4s), retained for unchanged component primitives.
Contrast: charcoal 37/37; paper-pine 37/37.
Build, lint, strict types, formatting and git diff --check: pass.
Private scan: 44 public files, zero configured-private-value matches;
              52 server traces, zero private-artifact references.
~~~

Full baseline: .local/commerce-m10-preview-links-baseline.log. Actual development preview: .local/commerce-m10-local-preview.log.

The development check verified certificate/hostname TLS, HTTP 200, real empty cart/favorites, charcoal, no overflow at 360/1280, drawer Enter/Escape/focus behavior and zero page errors. Screenshots were inspected. Populated flows, both presets, 360/768/1280 and normal/reduced motion are exercised in the isolated browser suite.

## 5. How to check by hand

1. Run npm run dev:https from G:\GoodyVerse and open https://127.0.0.1:3000/shop.
2. If empty, enter and publish actual products through /admin/products; complete private admin authenticator enrollment if prompted. No sample merchant content is seeded.
3. Save a favorite, deliberately select an edition/color for multi-option products, add an in-stock option and inspect the cart drawer.
4. At /cart edit quantities, click Update cart and compare real units/current prices. Unavailable rows are retained, explained and excluded from the items subtotal. Checkout follows in the approved commerce batch.
5. At /favorites exercise Add all, Share list, replacement and Stop sharing. Open a share privately in another browser profile; additions belong only to that recipient.
6. Sign in with a separate verified customer to merge guest lists. Logout must clear the prior account view. Verify keyboard focus, 360px layout and reduced motion.

## 6. Known limitations

Checkout/orders/delivery/VAT/COD remain the next approved commerce checkpoints; this report does not declare production launch readiness. Cart reserves no stock and its subtotal is items-only.

One intermediate focused run returned initial shopping 503s before the keyboard step; no cause is claimed. Failure evidence is retained, fixed-category diagnostics expose no private inputs, and the final complete baseline had no recurrence. The previously owner-approved Windows WebKit native SameSite inspection limitation remains; wire Secure/httpOnly/Lax and cross-origin denials stay asserted.

No new package, paid resource, real message/provider call, deployment or Git push occurred.

## 7. Next step

Continue checkpoint 2: reviewed persistence/permissions and guarded admin commerce/delivery drafts and publication, under existing plan/four-scoped/amendment approvals. One final combined batch report and ACCEPTED gate remains.

## 8. Admin/publishing/branding verification

Real Create -> Save -> Preview -> Publish -> Archive catalog/media/CMS workflows pass without SQL/CSV. Customer/guest/staff permission denials, current authority, audit and private storage reads remain tested. Default charcoal, exact Paper & Pine alternate, Fraunces/DM Sans, shared tokens and reduced motion remain unchanged. Matching implementation docs and the current PROGRESS/DECISIONS records describe the scoped coverage.
