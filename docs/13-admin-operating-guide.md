# 13. Admin operating guide (owner-facing acceptance walkthrough)

**This is the intended finished workflow, not a claim that the app is already built.** The owner should be able to run Goody Verse from the admin dashboard rather than opening the database or editing code.

## First-time setup

1. Finish secure admin bootstrap and configure 2FA; no public 'make yourself admin' registration.
2. Log in to `/admin`, check store identity/contact details under Settings, and fill confirmed delivery zones and legal/policy information.
3. Under Catalog, create genres and stationery categories and relevant authors. Under Media, optionally upload approved visuals. Under Content, choose which homepage blocks are visible. If you have no real products yet, the public shop must show an honest empty state.

## Add your first book

1. `/admin/products` → **Add product** → **Book**.
2. Enter the book's title, author (create inline), category, description, ISBN (if available), language, publication details/specifications and SEO text.
3. Add cover/photos in **Images**; choose a primary image, write alt text, order images and preview crops.
4. Add one or more variants (SKU, edition, paperback/hardcover, selling price, optional compare-at price, weight).
5. In **Inventory**, record opening quantity with reason **Opening balance**; do not directly overwrite the `stock` field.
6. **Save Draft**, check its owner-only preview, and then **Publish**. If incomplete, publishing is blocked with exact corrective errors.
7. Open a new private browser window; the book should now appear automatically in Shop, its category, search and its public product page — **without a code deployment or database editor**.

## Change an existing product

Use Edit → save/preview → publish. Verify that public price/images/text change after cache invalidation. Inventory changes require a movement with reason. Archived products disappear from browsing but remain in existing orders and reports.

## Change the website without a developer

- **Homepage:** Content → Homepage → edit hero text/photo/buttons, add/remove/reorder sections, choose featured collections and products, preview, publish.
- **Categories:** Catalog → Categories → create/edit, add image and description, reorder. The filter and navigation count comes from published products.
- **Navigation/footer:** Content → Navigation → change links and footer columns safely.
- **About, FAQ, delivery/returns:** Content → Pages → edit, preview, publish after policy review.
- **Collections/banners:** Collections or Marketing → create, choose image/products/schedule, publish.
- **Promotions and delivery fees:** Admin changes must follow owner-approved business rules and server-side validation; public offers and checkout read the same saved rules.
- **Colors/fonts:** these are centrally editable developer theme tokens by default; a client redesign is a separately approved change (see `docs/12-visual-direction-and-motion.md`), **not** a generic rich-text CMS setting.

## When a product does not appear

Check status Published, scheduled date, active category, variant sellability, image status, URL slug, search indexing/caching and recent publish event/audit entry. Never solve by manually inserting duplicate products into the database.

## Admin safety reminders

- Never share admin logins or 2FA codes. Invite another administrator only if the owner approves.
- All price, shipping, discount and payment changes should be visibly confirmed and audited.
- Do not upload copyrighted or inaccurate product pictures; use shop-owned or licensed images.
- The customer site may read published data, but neither guests, customers nor staff without admin permissions can create or publish store content.
