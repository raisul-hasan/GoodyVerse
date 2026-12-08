# GOODY VERSE — START HERE (Agent Handoff)

**Catalog release preparation, 2026-12-08:** Work from `G:/GoodyVerse/.local/catalog-release`, branch `feat/catalog-launch`. The original root contains protected unfinished M9 work. Read [the manual deployment guide](docs/CATALOG_DEPLOYMENT.md) and [preparation report](docs/reports/2026-12-08-catalog-launch.md). The owner performs all hosted setup, production inputs/migrations/bootstrap, Git push and publication. Preparation acceptance is separate from deployment and full-roadmap completion.

**Immediate owner-selected task, 2026-12-07:** The admin-usability correction and its scoped private testing access are APPROVED. Implementation is on feat/admin-usability; current status/evidence are in docs/PROGRESS.md and docs/plans/2026-12-07-admin-usability.md. Finish the bounded admin layout/navigation/editor correction and obtain owner visual ACCEPTED before resuming catalog deployment preparation. Preserve incomplete M9 work and all owner edits; no deployment or promotion activation is authorized by this correction. The previously accepted commerce batch below remains historical baseline evidence.

**Current approved task, 2026-12-07:** The [commerce-core plan](docs/plans/2026-12-06-commerce-core.md), all four scoped actions and Amendments 1-5 were implemented, verified and owner-ACCEPTED on 2026-12-07 on `feat/commerce-core`; await a confirmed next task. All five working checkpoints are complete. Actual results: 180 original browser cases, 24 commerce cases, 12 component checks, 224 unit and 107 DB tests pass; build/lint/types/format/contrast/privacy and actual desktop/360px HTTPS preview pass. Cart/favorites, guarded admin policy/delivery, atomic COD checkout/private confirmation, account orders/addresses/explicit guest claims and admin fulfilment/cash recording are implemented. Local checkout is enabled; actual ordering remains unavailable until the owner publishes real merchant policy/legal/COD areas through admin. Preview https://127.0.0.1:3000; run `npm run dev:https`. See PROGRESS and the commerce report. No original full-milestone/production acceptance, merchant input or later task is inferred. Online payments/promotions, real messages/courier, returns/refunds, remaining account features and deployment remain later approved work.

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

**This is the owner's final updated instruction package, 2026-11-23.** Proceed through the **M0–M24 roadmap** with planning and explicit approvals. You are NOT authorized to start writing application code from this document alone.

## Non-negotiable owner intent

- Build a complete ecommerce site for **Goody Verse**, a licensed physical bookstore and stationery seller in Banglabazar, Dhaka; not a sample UI.
- Visual default: **charcoal**, following the supplied screenshot palette and layout, with **Fraunces** display and **DM Sans** body. Retain the exact Paper & Pine palette as an alternate. Colors/fonts are easy to swap for the client later; no scattered hard-coded theme values.
- **Only verified admins** can enter/edit/publish product data and site content via **admin panel**: books, images, author, ISBN, description, categories, price, variants, stock, collection, banners, homepage, footer/nav, FAQ/policy pages, etc. No required product CSV or manual DB entry. Staff cannot publish content.
- DB = PostgreSQL; file storage = proposed Supabase Storage. Admin uploads/storefront image references and catalog/CMS records link correctly. Draft/preview/publish lifecycle and immediate cache invalidation are mandatory.
- Motion is elegant, subtle and meaningful. Favor delight without busy scroll effects; honor reduced motion and mobile performance; do not distract during purchase.
- Preserve every e-commerce/security feature in the original kit. Most importantly: server-side prices; integer poisha; atomic stock movement ledger; verified payments; protected admin 2FA; order snapshots; tests, logging and backups.

## Files to read (in order)

1. `AGENTS.md` (approval/security master rules)
2. `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/09-roadmap.md` (memory, work order)
3. `docs/01-brief-and-scope.md`, `docs/02-business-rules.md`, `docs/OWNER_INPUTS.md`
4. `docs/05-design-system.md` and `docs/12-visual-direction-and-motion.md`
5. `docs/11-admin-cms-and-media.md` and `docs/13-admin-operating-guide.md`
6. The remaining `docs/`, plus 11 images in `design/reference/` (their **layout**, not their dark colors)

## M0 only — your immediate task

Read, describe the system, check gaps, propose ORM/auth/storage choices (do not claim they are final), list merchant decisions required at the relevant stage and write an M0 **plan**. Summarize it. **STOP and wait for the owner to type `APPROVED`.** Do not create app files, install packages, make DB connections or set up cloud services yet. Later milestones also need their own plans and acceptance.

## Mandatory acceptance scenario for eventual website

Admin logs in with 2FA → Add Book → enters author/category/description/variants/prices → uploads cover and adds alt text → opening stock movement → Save Draft → private Preview → Publish → book, image, availability and correct price appear in Shop, Category, Search and chosen homepage areas without any SQL, CSV or deployment. A non-admin cannot access any of those editor actions. Admin can edit homepage hero/about/nav/footer the same way. Tests demonstrate this, not just screenshots.

Start by following `prompts/00-kickoff.md` exactly.
