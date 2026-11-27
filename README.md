# Goody Verse — AI Agent Instruction Kit (Revised 23 November 2026)

**Purpose:** instructions and reference assets for coding agents (Cursor, Claude Code, or similar) to build a real, production-quality online bookstore and stationery shop. This is **not** the website's source code; the agents will build it, one approved milestone at a time.

## What's newly decided

1. **Visual preset selected — Paper & Pine.** Minimal warm-ivory background `#F8F7F2`, forest-green accent `#245340`, dark ink `#1E2923`, unobtrusive borders and warm secondary panels. Headings: **Fraunces**; body/admin: **DM Sans**. The client's eventual colors/fonts can be changed from central design tokens/font definitions — without restyling each page. Light theme by default.
2. **Admin-first entry — no SQL/CSV to add real books.** The owner logs into `/admin`, creates product details, uploads book covers, adds variants, price and stock, previews a draft, then publishes. Admin can also manage categories, collections, home hero, banners, navigation, FAQ, policies and store info. The database stores metadata and relationships; storage holds images; the public storefront loads **published** records dynamically. Optional CSV import may exist for large catalogs but is never a requirement.
3. **Admin-only content publishing.** Only the administrator can create/edit/publish catalog, images and site content; staff may be separately delegated narrow order-fulfillment actions. Secure server-side permission checks, 2FA, audited changes and no public admin registration.
4. **Purposeful motion.** Responsive, compelling editorial shopping experience, with useful hover/confirmation/drawer interactions and *no* animation that distracts or slows checkout. Reduced-motion and mobile performance required.
5. **Reordered build roadmap.** The protected admin foundation, catalog/media editor (M6), CMS (M7) and published-only queries (M8) come **before** the public storefront pages (M14). Real merchant content is entered via admin (M22).

## Begin here

1. Extract the **entire** ZIP, preserving hidden files (`.cursor/`, `.env.example`, `.gitignore`) and `design/reference/` images. Do not paste only `README.md` into a code editor.
2. Read **`START-HERE.md`** for the one-page agent handoff, **`AGENTS.md`** for the mandatory approval protocol, and **`docs/OWNER_INPUTS.md`** for facts the owner still needs to confirm.
3. Open the project root in Cursor/Claude Code. `.cursor/rules/goody-verse.mdc` and `CLAUDE.md` direct the coding agent to read `AGENTS.md`.
4. Paste `prompts/00-kickoff.md` as the **first** agent message. The agent may only review and draft an M0 plan until you explicitly reply `APPROVED`.
5. After a task has genuinely passed tests and your manual checks, reply `ACCEPTED`, then select the next task. Never allow unapproved production writes or live gateway calls.

## Key files

| Path | Purpose |
|---|---|
| `AGENTS.md` | Binding authority/approval/security rules for all agents |
| `START-HERE.md` | Setup, handoff and quick path to starting M0 |
| `CLAUDE.md`, `.cursor/rules/goody-verse.mdc` | Agent auto-load pointers |
| `docs/01-brief-and-scope.md` | Business, v1 features, quality goals |
| `docs/02-business-rules.md` | Pricing, COD, promotions, refunds and owner confirmations |
| `docs/03-architecture.md` | App/DB/storage structure |
| `docs/04-data-model.md` | Database schema including media, publication and CMS |
| `docs/05-design-system.md` | **Exact chosen colors, font tokens, responsive component rules** |
| `docs/06-pages-spec.md` | Complete storefront/account/admin screens |
| `docs/07-integrations.md` | Payment, courier, messaging, storage and other providers |
| `docs/08-security-testing-launch.md` | QA, security, production launch gates |
| `docs/09-roadmap.md` | **Reordered M0–M24 admin-first milestone sequence** |
| `docs/10-content-import.md` | **Optional** admin-only CSV bulk import |
| `docs/11-admin-cms-and-media.md` | **Admin forms → media storage/DB → publish → public site** contract |
| `docs/12-visual-direction-and-motion.md` | Bookstore art direction, motion matrix, client theme changes |
| `docs/13-admin-operating-guide.md` | Owner-facing example of how to add/publish a book |
| `docs/OWNER_INPUTS.md` | Merchant values to confirm (no credentials) |
| `docs/KNOWN_DESIGN_ISSUES.md` | Original screenshot bugs and 2026 revision requirements |
| `docs/DECISIONS.md`, `docs/PROGRESS.md` | Source-controlled memory across agent sessions |
| `docs/templates/`, `docs/plans/` | Required task plan/review process |
| `design/reference/` | All **11 original screenshots** retained as layout references |
| `design/brand/tokens.reference.css` | Actual starter palette reference (not an implemented app stylesheet) |
| `prompts/00-kickoff.md` ... | Kickoff, start task, review, recovery, admin tests |

## Approval rules (never bypass)

1. Agent reads rules, reports its current understanding and proposes **one** next task.
2. Agent writes a plan file in `docs/plans/` and summarizes files, migrations, commands, secrets, risks and tests.
3. Agent **waits for `APPROVED`**. Saying “okay” does not authorize implementation.
4. Agent works on a feature branch, makes small commits and shows real lint/type-check/test results.
5. Owner manually reviews and replies **`ACCEPTED`** before the next task.
6. `STOP` means immediate halt. Any live deployment, production DB migration, payment/messaging send, paid resource or brand-token change needs an explicit owner approval as detailed in `AGENTS.md`.

## Do not confuse these

- **Database connection** is an underlying technical capability; **admin forms** are how the merchant enters real content. These are complementary, not alternatives.
- Photos are uploaded through the admin UI; the object-storage bucket holds image bytes, and DB holds metadata/IDs. No base64 pictures or local-public-folder upload hacks.
- The initial colors and fonts are **chosen for development**; they are **not a claim that the client has approved final brand identity**.
- Public users and normal customers can shop, pay and submit pending reviews; they can never create shop listings or publish website content.
- Production may start with **zero** published products and a helpful empty state, not fictional bestsellers or sample inventory.

## Owner's remaining inputs (just-in-time)

Real shop contacts, legal details, shipping fees/zones, VAT, returns, COD restrictions, first real order number, payment/provider credentials **stored privately**, photographs/logo, product content and applicable provider approvals. See `docs/OWNER_INPUTS.md`. Do not invent these or block M1 because a future courier detail is not yet known.

## Status of this ZIP

The updated kit contains **instructions, examples and the 11 original screenshots**. It has not built the Next.js app, connected Supabase, configured storage, run migrations or created admin accounts. Those actions belong to separately approved milestones.

## M1 local application (added 28 November 2026)

The ZIP status above describes the original kit. M1 adds a local technical foundation and an honest preparation screen. Shop, checkout, account and admin features are not implemented; these routes return 404. Paper & Pine tokens/fonts/components are implemented in M2, before later feature pages. This shell is not a production storefront.

Use Node **22.18.0** and npm **11.6.1** (see `.node-version` and `package.json`). From the project root in PowerShell:

```powershell
npm ci
$env:NEXT_TELEMETRY_DISABLED = '1'
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open `http://localhost:3000`. No environment file or provider secret is needed for the local shell; Next.js supplies `NODE_ENV`. Do not copy an example into `.env.local` just to run M1. The separately reviewed `.env.example` documents harmless defaults and future optional names; it is not loaded automatically. If a real environment file exists, obtain owner approval before running a framework command that auto-loads it.

Quality checks:

```powershell
npm run lint
npm run format:check
npm run typecheck
npm run test:unit
npm run build
npx --no-install playwright install chromium firefox webkit
npm run test:e2e
```

The browser tests start the built app on `127.0.0.1:3100` and refuse to reuse an existing server. Stop the development server with Ctrl+C. The environment schema accepts `APP_ENV=local|staging|production` and sandbox integration modes only. Non-local configuration requires an HTTPS `NEXT_PUBLIC_BASE_URL`; legacy `SITE_URL` and future provider names in the kit example are not active M1 inputs. Errors identify invalid variable names without exposing values.

The CI workflow runs the same checks after an explicitly approved push; its presence does not imply a successful remote run. See `docs/DEPENDENCIES.md` for package/license/size evidence and the M1 report for actual results. No deploy, provider connection or real message is part of these commands.
