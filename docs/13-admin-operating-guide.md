# 13. Admin operating guide (owner-facing acceptance walkthrough)

**Catalog launch mode, 2026-12-08:** The prepared catalog profile retains Products, Authors/categories, Collections, Images, Inventory, Homepage, Pages, Menus, Store settings and Activity. Orders, checkout/delivery operations and development mail are unavailable. Follow [manual deployment](CATALOG_DEPLOYMENT.md) for first-admin setup and authenticator enrollment. Add real content through these forms, save a private draft, preview, then publish; public edits update without redeploy. Staged image transfers support JPEG/PNG/WebP up to 10,000,000 bytes and still require alt text. A failed or uncertain transfer stays private; check the media library before starting another upload. No merchant values or production products were entered by the agent.

## Admin workspace correction, 2026-12-07

The owner approved the admin-usability plan and scoped private testing access. The correction is under verification and is not yet owner-accepted. It changes the working layout, not access rights, pricing, stock or publication rules.

- Desktop uses a grouped sidebar: Catalog, Website, Operations and Administration. The selected destination is highlighted; nested editors keep their parent selected. View storefront is available from the workspace.
- On phones use Admin menu for the full grouped navigation. Products and Collections also have compact shortcuts; Activity and Sign out remain directly available. Escape closes the menu and restores focus.
- Overview shows real saved-product, private-draft and ready-image counts, with shortcuts to product creation, images, homepage and pages. An empty catalog has an honest explanation and an Add product action.
- Product editing keeps Details, Images, Variants, Inventory and Publication in separate sections. Save draft and Preview saved draft remain distinct. Review & publish opens Publication without submitting anything. Unsaved values survive section changes. Publishing and archiving retain their confirmation dialogs and current server checks.
- Stock changes posted under Inventory take effect immediately. Saving product descriptions/images/prices as a draft does not publish them. Never confuse posting a stock movement with publishing a draft.
- Authors, Categories and Tags have separate tabs. New/edit forms retain their manual entry, media selection, private drafts and deliberate publication.
- Images shows the uploader beside the visual library on desktop and above it on mobile. Search descriptions, inspect the image and expand Edit image details for metadata/focal controls. Only ready images can be selected for publication.
- Homepage places Saved sections beside the active editor on desktop. Search the saved records, choose one to edit, or start a new section/banner. Actions stay close to the editor heading; saved changes still need explicit publication.

The public shop's header, announcement and footer are hidden in the admin workspace. Public pages retain their existing layout. The charcoal default, Paper & Pine alternate and centralized fonts remain unchanged. Real merchant entry still requires only the admin UI, with no SQL/CSV/redeployment for normal publication.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

## Working local app ? 2026-12-04

This section describes the implemented working-app batch and supersedes older readiness notes below. This is a development catalog, and online ordering is unavailable.

1. Open https://127.0.0.1:3000/sign-in/admin. Use the credentials you privately configured in `.env.local`; do not send them in chat. The development administrator has already been created. Do not run bootstrap again.
2. On first sign-in, scan the displayed QR code in your own authenticator, enter its six-digit code and save the recovery codes privately. Password sign-in alone never opens admin. This device uses the generated local HTTPS certificate; no operating-system trust setting has been changed.
3. Open `/admin/products` ? **Add product** ? choose **Book** or **Stationery** ? **Start draft**. Enter the title/slug/summary/description. Create and publish an author/category inline; select them for the book (stationery has no required author).
4. In **Variants**, enter unique SKU, edition/format or color/size and price in taka. Set the appropriate availability; low-stock warnings stay off unless you choose a threshold. **Save draft**.
5. In **Images**, upload your own JPEG/PNG/WebP (up to 10 MB), add alt text and choose a primary image. Add description images if needed, then **Save draft**. In **Inventory**, post opening stock with an explanation; repeat submissions use the same movement identifier.
6. **Preview saved draft**, return to the editor and open **Publication** ? **Publish product** ? confirm. In a private browser, check `/shop`, `/search`, its `/category/<slug>` and `/product/<slug>`. Prices come from the server. The later M10 task adds cart/favorites; checkout remains unavailable.
7. Open `/admin/collections`, create a draft, choose products and optional image/story, save/preview/publish. Check `/collections` and `/collections/<slug>`. Collection order is preserved, with filters and pagination available.
8. Open `/admin/content/homepage`. Create a stable section key, choose hero/announcement/selected products/categories/collections/editorial, enter text/image/button and sort order, select any referenced records, then save/preview/publish. Public `/` updates without deployment. Higher order numbers appear later. Create banners using **New announcement or banner**; placement selects header announcement or homepage.
9. Open `/admin/content/navigation` for separate header/mobile/footer menus. Add internal links; save new links before assigning parents. Inactive ancestors hide descendants. Save/preview/publish. At 360px, **Menu** opens the keyboard-accessible mobile drawer.
10. Open `/admin/settings` for confirmed public shop name, tagline, address, phone, email, hours and approved plain social links. Leave unknown values empty. Save/preview/publish; check the footer. These fields do not configure tax, shipping, payments, roles or theme tokens.
11. Open `/admin/content/pages` for About/FAQ/policies using structured paragraphs/headings/lists/links/images. Choose an unreserved slug, save/preview/publish. Public `/<slug>` uses the published SEO/copy.
12. Save a private edit to a published record and refresh the public page: the live copy stays unchanged until **Publish**. **Archive** hides it and retains history. `/admin/audit` shows structural write events. Media metadata edits require a new saved draft and deliberate publication to change frozen public details.

To restart the compiled preview later, run `npm run preview:https -- --port 3000` from `G:\GoodyVerse`. For source editing use the approved HTTPS development wrapper, `npm run dev:https`. Never publish fixture data as merchant content. Scheduling, fuzzy search, commerce, real messages and deployment remain outside this batch. The separately approved local customer core is described below. After successful private enrollment, the owner may clear the three initial bootstrap fields in their own editor; the database prevents another first-admin bootstrap.

**This is the intended finished workflow, not a claim that the app is already built.** The owner should be able to run Goody Verse from the admin dashboard rather than opening the database or editing code.

## Working admin forms (2026-12-02)

After the private bootstrap/enrollment described in [Local setup](LOCAL_SETUP.md), run `npm run dev:https` and open **https://127.0.0.1:3000/admin/products**. Product, taxonomy, media, inventory and collection forms now exist, with published product detail at `/product/<your-published-slug>`. Homepage, Shop/Search/Category/Collection public pages and CMS are still being built; those later steps remain acceptance targets.

1. Choose **Add product**, select Book or Stationery, then **Start draft**. Enter title, slug, summary and description under Details. Add or publish an author/category inline when needed.
2. Under Variants, enter unique SKUs and Tk amounts. Books need edition and format before publication. Choose the intended availability explicitly; new variants start out of stock. Do not enter stock as a product field.
3. Under Images, upload JPEG/PNG/WebP up to 10 MB with useful alt text, select the image, choose its primary/variant association and save the draft. The picker initially searches the product title and keeps selected images visible; clear that search to browse other library images.
4. Save the draft before using Inventory. Post a signed quantity change with Restock, Adjustment or Write-off and an explanatory note. This changes stock immediately and retains its movement history. A fresh submission is required for a second adjustment.
5. Under Publication, save and open the private preview. Publish through its confirmation dialog. Draft edits do not replace the published snapshot until a later deliberate publication. Leaving an unsaved product through an internal link asks whether to stay or leave.
6. At **https://127.0.0.1:3000/admin/media**, open an image's details to change alt text, caption and focal position. Save a new content draft and republish it to refresh frozen image details. The crop preview retains the full stored image. Only an unused image can be archived; files and historical references are retained.

In a description/story/biography, **Add image** opens a private media picker; choose/upload an image, enter an optional block caption, and move/remove its block like text. Taxonomy has **Preview saved author/category/tag** in a new private tab. Product preview and public detail have cover thumbnails and an edition/option selector; changing an option displays the server-supplied price and its own availability. Public ordering remains unavailable.

**https://127.0.0.1:3000/admin/catalog** manages authors, categories and tags. **https://127.0.0.1:3000/admin/inventory** shows recent variants and movement history. These screens are admin-only with completed two-factor verification. Automated browser records are isolated test data, never the development shop catalog.

## Collection forms

Open **https://127.0.0.1:3000/admin/collections**, enter a name and choose **Start collection draft**. Set a unique URL slug, write its story, optionally select/upload a cover and search for products by title or SKU. Select products and use their Move up/Move down/Remove buttons to control membership and order. Save, then open **Preview saved collection**. Publish through its confirmation dialog; all selected products must already be published. Empty collections are allowed.

Saving later changes leaves the current published collection unchanged. Publish again to replace it. **Archive collection** hides that collection and retains history; it does not archive its products. Archived products stop appearing in public collections. Referenced image details are frozen when saving a draft.

## Working editorial-page forms

Open **https://127.0.0.1:3000/admin/content/pages**, choose **Add page**, and enter its title, unique URL slug, structured text/images and optional SEO. Application slugs such as shop, admin and checkout are reserved. Save the draft, then choose **Preview saved content** to open its private preview in a new tab. **Publish content → Confirm publish** makes it available at **https://127.0.0.1:3000/your-page-slug**. A visitor cannot open the private preview or see an unpublished draft.

After publication, save an edit and check the visitor page: its old title, copy, image details and SEO remain until you deliberately publish again. **Archive content → Confirm archive** hides the page and retains its revisions. Unsaved internal navigation asks whether to stay or leave. The automated workflow checks real image bytes, exact copy/SEO, republication, archive and small-screen layout.

Homepage/announcement, menu and public store-setting forms now have protected routes in this development build. Their public homepage/header/footer integration and full form workflows are still being completed; do not treat them as finished owner acceptance steps yet. Shipping fees, VAT, payment accounts, security roles and theme tokens are not CMS fields.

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

## Charcoal storefront correction

Homepage editor supports Section eyebrow, Button label/destination and Secondary button label/destination. Save Draft, private Preview and Publish remain separate. A secondary action needs both fields before publication. For product/category/collection sections the primary action is the aligned View-all link. Older saved sections read safely with empty new fields; no existing revision is rewritten.

`/sale` shows only real reductions on published active options. It has no campaign timer, coupon or payment behavior. Categories and collections show actual current published product counts. Enter all real photos, copy, menus and contact details through admin; no sample records are created in the development shop by this correction.

Client theme changes use the approved developer-controlled selector in `src/config/themes.ts`; they are not an admin control. Checkout/reviews/newsletter and full customer-dashboard features remain listed in `docs/storefront-feature-map.md`.

## Customer accounts (local development only)

1. From `G:\GoodyVerse`, run `npm run preview:https -- --port 3000`. Customer setup is already configured privately; do not run administrator bootstrap again.
2. Open **https://127.0.0.1:3000/sign-in**. Under **Create account**, enter a separate customer name/email and a password of 12-128 characters. Your administrator email cannot be recovered or registered through customer forms. No email leaves this computer.
3. In another tab open **https://127.0.0.1:3000/sign-in/admin**, sign in and complete your authenticator check. If first enrollment is requested, finish it privately first.
4. Open **https://127.0.0.1:3000/admin/dev/auth-mail** or choose **Email preview** in the admin navigation. An empty inbox is normal until an eligible message is requested. Find your verification message, open its link and explicitly click **Verify my email**. Never share the private link or capture the inbox/credentials.
5. Return to `/sign-in`, sign in as the customer and check **https://127.0.0.1:3000/account**. It shows the actual customer identity and verified status. Desktop **Account** and mobile **Menu**, then **Your account** lead here. This is an auth landing; orders, addresses and profile editing are later work.
6. For recovery choose **Forgot password?**, submit the customer email, then open the reset message in the same protected inbox. Set a new password; sign in again. Old customer sessions are revoked. Verification links last one hour, resets 15 minutes; wait 60 seconds before requesting another.
7. Click the customer **Sign out**. `/account` returns to `/sign-in`, while an independent administrator session remains usable. Unverified customers cannot sign in.

Customer delivery is deliberately disabled outside this owned local preview. Real email delivery/bot services, phone/social login, guest-order claiming and full M15 account pages require later approved work. There is no cleanup or automatic deletion of stored mail/account history.

## Cart and favorites (local M10 preview)

**Current commerce addition, 2026-12-06:** The item subtotal is followed by the enabled checkout path described below. M10's historical item-only notes apply to its original checkpoint. No promotion, online payment or live message is implied.

1. Open `https://127.0.0.1:3000/shop`. Only actual admin-published products appear. An empty catalog remains empty; no merchant products are seeded.
2. Save a product with its heart. On a multi-option product, open its detail page, select the intended option and save it; **Save this option to favorites** updates an existing preference.
3. Add an in-stock option to cart. The drawer shows the current quote; Escape returns focus. Open **View full cart** or `https://127.0.0.1:3000/cart`, change Quantity and click **Update cart**. Counts represent saved units; unavailable lines are explained/excluded from the available-items subtotal. No checkout/order/stock reservation occurs.
4. Open `https://127.0.0.1:3000/favorites`. **Add all to cart** reports skipped items and unresolved options. **Share list** produces a private link; copy it only where intended. Test in a separate browser profile. The recipient sees current published products without your identity and can add to their own cart. **Create replacement link** and **Stop sharing** revoke earlier links. Share expiry displays Bangladesh time.
5. Add guest items, sign in as a verified customer using the existing local account flow, then review the merged list. Capacity problems leave guest items safe with a review/retry message. Signing out clears that browser's account/guest attachment; a copied consumed guest cookie never grants customer-list access.
6. Admin draft edits remain private. Publish a price/availability change through existing admin forms and refresh the cart; archive a product and its private metadata disappears from cart/shared reads. Use a separate admin identity and customer identity. Real verification email remains unavailable; use the guarded local inbox workflow above.

Shopping is a separately approved local feature flag, not an admin theme/content setting. The approved commerce-core batch now adds delivery/final pricing and COD checkout. Promotions remain future scope.

## Checkout policy and delivery administration

1. Start the configured local app with `npm run dev:https`. Open `https://127.0.0.1:3000/sign-in/admin`, sign in with the existing owner identity and complete private authenticator 2FA. Do not re-bootstrap it.
2. In **Pages**, create the actual terms and returns pages. Save, preview and publish both. The agent does not write merchant legal promises or seed sample content.
3. Open **Checkout policy** (`/admin/commerce`). Enter the actual first order number, product VAT treatment/rate, delivery VAT treatment, maximum open COD orders per phone, high-value rule/threshold and human-confirmation readiness. Select the published legal pages. **Save checkout draft**, expand its preview, then **Publish checkout policy** and confirm. Draft saves do not change public rules; changing a linked legal publication requires reviewing/resaving the policy. The starting number cannot change after an order exists.
4. Open **Delivery zones** (`/admin/delivery`). Enter the actual zone name, fee, minimum/maximum days and COD availability. Add each division/district/area. Save the draft, inspect the saved preview, publish and confirm. One active normalized area cannot belong to two published zones. Archive an obsolete zone; historical order details remain unchanged.
5. The checkout page opens only when the local switch and all published prerequisites are ready. Missing merchant data produces an honest unavailable/empty state. Do not use SQL, CSV or fixtures to bypass these forms.

## Buying and managing an order locally

1. Publish a real in-stock item through Products and its opening movement through Inventory. Use a separate customer browser/profile from the administrator.
2. Add the desired option to cart, open `/cart`, then **Continue to checkout**. Enter contact/address and choose Division, District and Delivery area. Verified customers can copy an available saved address. Review the terms/returns and **Review final total**.
3. Check the server's exact item/delivery/VAT/COD total. Check the final-review agreement and **Place COD order**. A changed or expired quote requires another review. If the response is interrupted, keep the page open and retry the same request; it returns the existing order rather than duplicating it.
4. The private confirmation shows the real reference, immutable ordered facts and timeline. A guest must retain this browser session. `/track-order` matches reference/phone only inside the authorized current session; it cannot recover orders from another device using those two strings alone.
5. Sign in to `/account` for actual counts, newest-first orders and `/account/addresses`. Add/edit/default/archive addresses; past orders retain their old addresses. A matching verified account may explicitly add an unclaimed guest order only while the original guest capability remains in this browser. Sign-out clears that guest cookie. Pending/confirmed orders offer a confirmed cancellation, which restores reserved stock once; later buyer cancellation is unavailable.

## Administrator fulfilment and COD cash

1. Open `/admin/orders`, filter by status and open the actual order. Read its immutable items, address, total and timeline.
2. For a first-time or configured high-value call order, make the actual manual confirmation call and check **I completed the phone confirmation with the buyer** before **Confirm order**. No call, SMS or OTP is sent by this app.
3. Confirm each deliberate action: **Mark packed**, then enter actual Carrier/Tracking reference and **Mark shipped**, then **Mark delivered**. No courier is booked. Admin cancellation is available only before shipping and returns stock once.
4. Only after delivery and actual cash receipt, enter **Amount received (Tk)** and a unique **Cash collection reference**, then **Record COD cash** and confirm. The exact amount must match; duplicate/replayed settlement cannot collect twice. The app displays the recorded reference/time and `cash_collected`; it never marks an online gateway payment paid.
5. Every admin write requires current exact permission and completed 2FA and has audit/event history. The notification queue is unsent. Online payment/refunds, real messages, courier integration, returns and production remain later work.
