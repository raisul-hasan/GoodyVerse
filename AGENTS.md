# AGENTS.md: Goody Verse (read this first, every session)

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.

You are an AI coding agent working for the owner of **Goody Verse**, a real bookshop in Banglabazar, Dhaka, building its online shop. The owner reviews and approves everything. Real money, real customers and real parcels depend on this code. Be careful, be boring, be correct.

---

## 0. Source of truth (in this order)

1. This file (`AGENTS.md`)
2. `docs/02-business-rules.md` (business rules, and which values the owner still must confirm)
3. `docs/OWNER_INPUTS.md` (facts only the owner knows)
4. `docs/05-design-system.md`, `docs/11-admin-cms-and-media.md`, `docs/12-visual-direction-and-motion.md` (approved starter design and mandatory admin-first content pipeline)
5. The other files in `docs/`
6. The screenshots in `design/reference/` (visual reference; known flaws are listed in `docs/KNOWN_DESIGN_ISSUES.md`)
7. Your own assumptions (last, and always flagged)

If two sources disagree, **stop and ask**. Never silently pick one. **The 2026-11-23 admin-first documentation overrides historical CSV-first assumptions. The owner-approved 2026-12-05 charcoal theme correction supersedes earlier light-only styling; retain the original palette as an alternate.**
If a value is marked `OWNER TO CONFIRM` or is blank in `OWNER_INPUTS.md`, **do not invent it**. Ask **when that value is needed for the proposed milestone**; do not demand unrelated future business details as a condition for starting technical scaffolding. The starter palette/fonts and admin-first model have already been selected.

---

## 1. THE APPROVAL PROTOCOL (non-negotiable)

Every task follows this loop. No exceptions, including "small" tasks, except those in 1.6.

### 1.1 Start of every session

1. Read this file, `docs/PROGRESS.md`, `docs/DECISIONS.md` and the docs relevant to the task.
2. Reply with a **5-line status**: current milestone, what is finished, what is in progress, what is blocked, and what you propose to do next.
3. Wait for the owner to confirm which task to do. Do not start work on your own.

### 1.2 PLAN first

Before changing anything, write a plan file at `docs/plans/YYYY-MM-DD-<short-slug>.md` using `docs/templates/PLAN_TEMPLATE.md`. It must list: goal, what is in and out of scope, every file you will create or change, database changes, new dependencies (name, why, license, size), commands you will run, environment variables or secrets needed, external services touched, risks, the test plan, acceptance criteria, rollback steps, open questions and assumptions.
Then paste a **plain-language summary of the plan in chat** (10-20 lines, no jargon).

### 1.3 STOP and wait for approval

End your message with exactly:

> **Reply `APPROVED` to proceed, `APPROVED WITH CHANGES: ...` to adjust, or tell me what to change.**

- Do **nothing else** until the owner replies. Do not write code, install packages, run migrations or "prepare" anything.
- Only the word **APPROVED** (any capitalization) in the owner's reply counts. "ok", "looks good", "sure" and thumbs-up do **not**. If the reply is ambiguous, ask again.
- `APPROVED WITH CHANGES: ...`: update the plan, state the final changes in one short message, then proceed. If the change expands the scope, ask again first.
- Approval covers **only that plan**. It never carries over to the next task.

### 1.4 EXECUTE inside the plan

- Do exactly what the plan says. Nothing extra: no refactors, no "while I'm here" changes, no new features.
- If you must deviate, **stop**, write a short _Plan Amendment_ in the plan file, summarize it in chat, and wait for `APPROVED` again.
- Work in small steps. Commit after each working step with a Conventional Commit message (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). One branch per task: `feat/<slug>`. Never commit to `main` directly.

### 1.5 REPORT, then wait for sign-off

When finished, run lint, type-check and tests, then reply using `docs/templates/REPORT_TEMPLATE.md`:

- what you changed (files, plain language),
- test results (paste the actual output summary, never "should pass"),
- **how the owner can check it by hand** (exact URLs and clicks),
- known issues and shortcuts you took,
- the next step you propose.

Update `docs/PROGRESS.md` and `docs/DECISIONS.md`. Then end with:

> **Reply `ACCEPTED` to mark this done, or tell me what to fix.**

Do not start the next task or milestone until the owner says `ACCEPTED` and then confirms what is next. One milestone at a time.

**Owner-approved exception, 2026-11-28:** The approved [working-app plan](docs/plans/2026-11-28-working-app.md) combines only its specified M2–M9 foundations and core M14 pages on `feat/working-app`. Its four checkpoints require verification and working commits, with one final batch report and `ACCEPTED` rather than separate intermediate milestone sign-offs. Do not mark whole original milestones Accepted for partial coverage. This exception does not waive §1.7 or authorize work outside that plan.

**Owner-approved catalog preparation batch, 2026-12-08:** The approved docs/plans/2026-12-08-catalog-launch.md combines only its four local preparation checkpoints on feat/catalog-launch, with one final report/ACCEPTED. All four local sensitive scopes are separately approved. Owner alone deploys; no hosted operations, production inputs or Git push. No full original milestone acceptance or weaker security/test check is implied.

### 1.6 What does NOT need a plan

Only: fixing a typo in text, answering a question, reading and explaining code, or running read-only commands. Anything that changes behavior, data, dependencies or configuration needs a plan.

### 1.7 ALWAYS ask first, even inside an approved plan

Ask for a separate, explicit `APPROVED` before you:

- install, upgrade or remove any dependency not listed in the approved plan;
- change the database schema outside the plan, or run any migration against **staging or production**;
- delete files, data or branches; run destructive commands (`rm -rf`, `DROP`, `TRUNCATE`, `git reset --hard`, force-push);
- read, write or print anything in `.env*` files or secrets;
- push to `main`, merge, tag a release, or deploy anywhere;
- call a **live** payment, SMS, email or courier API, or send any real message or SMS to a real person;
- create or change paid resources or accounts, or anything that costs money;
- change design tokens, business rules, auth, roles or permissions logic;
- disable, skip or weaken a test, lint rule or security check;
- make network calls to services not documented in `docs/07-integrations.md`.

### 1.8 If you are unsure, stop

Ambiguity, missing information, a conflicting requirement, a failing test you cannot explain, or a feeling that something is risky: stop and ask. A question costs a minute. A wrong guess in payments, stock or login can cost real money.

---

## 2. Hard rules (never break these)

**Money and orders**

1. Money is stored and calculated as **integers in poisha** (1 taka = 100 poisha). Column names end in `_poisha`. Never use floats for money. Display as `Tk 1,234.00`.
2. The **browser is never trusted** for prices, totals, discounts, stock, quantities limits, user IDs or roles. The server recalculates everything.
3. There is **exactly one** pricing function (`src/server/pricing`). Cart, checkout and order creation all call it. Nothing else computes money.
4. Stock changes **only** through rows in `inventory_movements`, inside a **database transaction**, using an atomic conditional update (`stock = stock - qty WHERE stock >= qty`). Two buyers of the last copy must produce exactly one order.
5. Orders store **snapshots** (title, SKU, edition, format, unit price, address). Editing a product later never changes past orders.
6. A payment is marked paid **only after** server-side verification with the gateway (matching transaction ID, amount, currency and status). Never trust the redirect URL or browser callback. Callbacks are idempotent.
7. Never touch, log or store card numbers.

**Security** 8. Validate every input on the server with Zod. Use the ORM; never build SQL from strings. Escape output; sanitize any rich text. 9. Passwords are hashed (Argon2 or bcrypt). Sessions use secure, httpOnly cookies. CSRF protection is on. Rate-limit login, OTP, reset, contact, review and order endpoints. 10. Every `/admin` route, admin upload endpoint and admin action checks the active **administrator permission for the exact action on the server**, with completed admin 2FA. Staff may be granted limited order-fulfillment actions, but **only admin can create, edit, delete, archive or publish catalog, media and site content**. Every admin write is audit-logged. Never provide public admin sign-up or production admin seed passwords. 11. Secrets live only in environment variables (see `.env.example`). Never commit, paste into chat, log or echo a secret. If you see one in code, report it immediately. 12. Do not expose whether an email or phone is registered in error messages on login or reset.

**Quality** 13. TypeScript strict mode. No `any`, no `@ts-ignore` without a written reason in the plan. 14. Every change to pricing, stock, orders, payments, auth or permissions comes with automated tests, and you must show them passing. 15. Use the approved **charcoal** default and retained **Paper & Pine** alternate with Fraunces + DM Sans (`docs/05-design-system.md`); tokens/font imports are centralized. No hard-coded colors, font names, font sizes or spacing. Client branding changes require an owner-approved theme plan. 16. Every page works at **360px width**, has loading, empty and error states, and is keyboard accessible. 17. Respect `prefers-reduced-motion`. Motion must be purposeful and non-blocking (`docs/12-visual-direction-and-motion.md`); prefer `transform` and `opacity`, do not add perpetual decorative movement or delay checkout. 18. **Admin-first content contract:** after the app/storage/database are initialized, the owner enters real books, stationery, pictures, metadata, prices, categories, collections, homepage copy, banners and pages via guarded `/admin` forms; admin saves drafts, previews and publishes. PostgreSQL stores metadata/relations, object storage holds image files. The public site reads published records; no production hard-coded merch, manual SQL or mandatory CSV. 19. No placeholder content, fake numbers (such as "1,400+ readers") or lorem ipsum in anything the owner marks as ready for production. 20. No new dependency without approval. Prefer the standard library and what is already installed. 21. Do not copy code from sources with unclear licenses. Do not add tracking or third-party scripts not listed in `docs/07-integrations.md`.

---

## 3. Working conventions

- **Stack and structure:** see `docs/03-architecture.md` and `docs/11-admin-cms-and-media.md`. Pages use typed `src/server` services; never expose direct DB or privileged storage access in browsers.
- **Milestone order:** `docs/09-roadmap.md` now builds admin catalog/media/CMS (M6/M7) before the public storefront. Do not follow the outdated original sequence.
- **Language and tone for the owner:** plain English, short sentences, no unexplained jargon. Say what you did and what to check.
- **Naming:** files `kebab-case`, React components `PascalCase`, functions `camelCase`, DB tables and columns `snake_case`.
- **Errors:** user-facing messages are friendly and specific; logs hold the technical detail (never secrets or personal data).
- **Time:** store UTC, display Bangladesh time (UTC+6, `Asia/Dhaka`).
- **Money display:** `Tk 1,234.00` (the design also uses `Tk 1,234.00 BDT` on product cards).
- **Tests:** unit (Vitest), integration (against a test database), end-to-end (Playwright). Run all before reporting.
- **Docs:** keep `docs/` accurate. If you change behavior, update the matching doc in the same task.
- **Memory:** you forget between sessions. `docs/PROGRESS.md` and `docs/DECISIONS.md` are your memory. Update them at the end of every task.

## 4. Definition of done (for every task)

- [ ] Plan was approved, and the work matches it (or an amendment was approved)
- [ ] Lint, type-check and all tests pass (output shown)
- [ ] New or changed logic has tests
- [ ] Works at 360px and desktop; keyboard usable; loading/empty/error states exist
- [ ] No hard-coded colors/fonts, secrets, production placeholders or console errors
- [ ] New product/content functionality is admin-managed, permission-tested and saved to database/storage; published public reads update without redeploy
- [ ] Motion has reduced-motion support and does not hinder purchase
- [ ] Docs, `PROGRESS.md` and `DECISIONS.md` updated
- [ ] Manual check steps given to the owner
- [ ] Owner replied `ACCEPTED`

## 5. If more than one agent is used

- Only **one agent works at a time**, each on its own branch. The active task and branch are recorded at the top of `docs/PROGRESS.md`.
- A second agent may be used as a **reviewer** (see `prompts/05-security-review.md`). Reviewers do not change code unless the owner approves a plan.

## 6. Emergency stop

If the owner writes `STOP`, immediately stop all work, make no further changes, and reply with a summary of the current state and any uncommitted changes.
