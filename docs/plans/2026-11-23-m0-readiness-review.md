# Plan: M0 supplemental project understanding and readiness review

**Date:** 2026-11-23 (Asia/Dhaka)
**Milestone:** M0 only; supplemental review of an already accepted milestone
**Branch:** `feat/m0-readiness-review` (created 2026-11-27)
**Status:** EXECUTED (documentation verified; waiting for owner `ACCEPTED`)
**Owner approval:** Explicit `APPROVED` reply in this conversation on 2026-11-23
**Execution resumed:** 2026-11-27 (Asia/Dhaka), after the owner created the repository

## 1. Goal

Establish a reviewable understanding of the complete Goody Verse specification, identify gaps and dependencies, and recommend technical choices before further implementation. This task produces documentation only.

On 2026-11-23 the owner explicitly confirmed that earlier approval happened and instructed us to preserve the recorded M0 acceptance and M1 status. This supplemental task does not reset those milestones, authorize M1 work, or treat an old draft as executable instructions.

## 2. Scope

**In scope:**
- Read `AGENTS.md`, `START-HERE.md`, the kickoff prompt, every existing Markdown document under `docs/`, all 11 design screenshots, and the supporting brand reference.
- Write this plan, including system understanding, screenshot findings, technical recommendations, risks, missing requirements, and the M0-M24 dependency map.
- After `APPROVED` and resolution of the Git prerequisite below, create the M0 review report using `docs/templates/REPORT_TEMPLATE.md`.
- Append a dated review entry to project memory. Preserve existing decisions and the milestone status table, including M0 Accepted and M1 In progress; distinguish historical status from work authorized in this session.
- Record business uncertainties without filling blanks or treating suggested values as merchant approval.
- End the approved documentation task with an implementation report and request for `ACCEPTED`. Any later milestone needs its own confirmed task and approved plan.

**Out of scope (will NOT be done):**
- Application code, scaffolding, package installations/upgrades/removals, generated configuration, dependency lockfiles, builds, database schemas, migrations, fixtures, or authentication implementation.
- Reading, writing, or printing any `.env*` file or secret. An environment example is also outside this plan.
- Connecting to any project/account, creating storage buckets, provisioning resources, deployment, live or sandbox provider API calls, real messages, or purchases.
- Git initialization, remote/repository creation, pushes, merges, tags, or changes to Git configuration. Repository setup belongs to a separately approved task.
- Changes to business rules, security/permissions logic, design tokens/fonts, historical plans, or the roadmap.
- Advancing any milestone beyond this supplemental M0 review.

**Execution prerequisite:** At drafting time, read-only Git commands reported that `G:\GoodyVerse` was not a repository. Drafting the explicitly requested plan was permitted, but post-approval documentation edits/commits had to wait for an existing checkout or a separately approved setup task. **Resolved 2026-11-27:** the owner created the repository at the same path and supplied its status. Read-only checks confirmed root `G:/GoodyVerse`, initial commit `d1dfe75`, branch `main` tracking `origin/main`, and no tracked/staged changes. The only untracked file was `.env.example`; it remains outside this task. The approved feature branch was then created. This agent did not initialize the repository or change its remote/configuration.

## 3. Files

**Create:**
- `docs/plans/2026-11-23-m0-readiness-review.md` — this draft, authorized by the current request; the only pre-approval write.
- `docs/m0-readiness-review.md` — after approval and the Git prerequisite; report-template sections, actual documentation verification results, and links to this detailed review.

**Change:**
- `docs/plans/2026-11-23-m0-readiness-review.md` — record actual approval, amendments if required, execution results, and owner sign-off without inventing approvals.
- `docs/PROGRESS.md` — record the active supplemental task/actual branch/agent/date and append the task outcome; preserve the existing milestone status table and annotate that no M1 work occurred in this session.
- `docs/DECISIONS.md` — append this review and the owner's status clarification; distinguish recommendations from decisions and retain all historical entries.

**Delete:** None. No historical plans or decision entries will be deleted or overwritten.

No other files are authorized by this plan. New information requiring another file or a policy change requires a plan amendment first.

## 4. Database changes

None, in every environment. No connection, schema generation, migration, seed, bucket policy, or data mutation.

Section 13 records schema questions for future M3/M4/M6 plans; it does not approve proposed tables or alter the data model. Local/test, staging, and production must remain separate. Every staging/production migration will require its own explicit approval later.

## 5. Dependencies

| Package | Why | License | Size |
|---|---|---|---|
| None | M0 is documentation only | Not applicable | 0 added |

Future candidates are recommendations only: Prisma or Drizzle in M1/M3 planning, Better Auth or Auth.js in M4 planning, an allowed password-hashing package in M4, and a storage/image-processing client in M3/M6. No installation is approved here. Each implementation plan must verify exact versions, compatibility, licenses, package/download and transitive footprint, and browser impact. Do not reuse the earlier drafts' unverified size estimates or install both storage SDKs without a demonstrated need.

## 6. Commands that will be run

**Read-only review already performed:**
- `Get-Content -LiteralPath <explicit non-secret document> -Raw -Encoding UTF8` for the documents listed in section 13.
- `rg --files --hidden -g '*.md' docs` and filtered file inventories excluding environment files and dependency/Git internals.
- `git status --short`, `git branch --show-current`, `git log -5 --oneline`: each reported `fatal: not a git repository (or any of the parent directories): .git`.
- `Get-Command git,node,npm,pnpm -ErrorAction SilentlyContinue` and version queries: Node `v22.18.0`, npm `11.6.1`, Git `2.49.0.windows.1`. No versions were changed.
- Read-only image viewing for all 11 JPEGs. No images were edited or generated.
- Read-only public official documentation research for the technical recommendations; no account/project APIs.

**After approval, only in the owner-identified matching Git checkout:**
1. `git rev-parse --show-toplevel`
2. `git status --short`
3. `git branch --show-current`
4. `git branch --list feat/m0-readiness-review`
5. `git switch -c feat/m0-readiness-review` — only if the branch is available and unrelated work is safely preserved; otherwise stop to resolve the discrepancy.
6. Explicit reads/patches of only the four files in section 3. Prepare the report and memory updates as one working documentation step.
7. `git diff --check`
8. `git diff --name-only`
9. `git diff -- docs/plans/2026-11-23-m0-readiness-review.md docs/m0-readiness-review.md docs/PROGRESS.md docs/DECISIONS.md`
10. `git add -- docs/plans/2026-11-23-m0-readiness-review.md docs/m0-readiness-review.md docs/PROGRESS.md docs/DECISIONS.md`
11. `git diff --cached --check` and `git diff --cached --name-only` — verify only intended changes are staged; do not commit someone else's staged work.
12. `git commit -m "docs: record supplemental M0 readiness review"`
13. `git status --short`

No `npm install`, `npx`, migrations, audit fixes, force/reset/delete commands, hooks bypasses, or network commands are authorized by this command list. Missing Git identity or conflicting checkout state is a stop condition, not permission to change Git configuration.

## 7. Environment variables and secrets needed

None for M0. Do not request credentials or open an environment file.

Later plans must validate variables only for enabled features. The local M1 shell must not require live payment, SMS, courier, or production database credentials. Future names include `APP_ENV`, `DATABASE_URL`, `PAYMENT_MODE`, `SMS_MODE`, `COURIER_MODE`, and `CRON_SECRET`; provider-specific names will be verified in their relevant plans. If Better Auth is retained, document its own URL/secret names instead of silently mixing them with Auth.js names. Database migration credentials and storage credentials must remain server-only and separate from browser configuration.

## 8. External services touched

**Connected projects/accounts during M0:** None. No database, storage, hosting, payment, email, SMS, courier, analytics, or production API was accessed.

**Research only:** Public official Prisma, Drizzle, Better Auth, Auth.js, Supabase, and Cloudflare documentation was read. The Supabase documentation-search tool was used only to search documentation, never to list or access projects. Sources and the review date appear in section 13. This research does not authorize connecting those services or opening accounts. No further provider integration is part of approved M0 execution.

## 9. Risks and how they are handled

| Risk | Consequence | Handling and dependency |
|---|---|---|
| Incorrect prices, oversold stock, or duplicate payment/order effects | Lost money and incorrect parcels | One server pricing service with integer poisha; conditional stock decrement plus ledger and order snapshots in one transaction; idempotent verified payments; concurrency, rounding, replay, and expiry-race tests in M9-M12/M21. Never implement an unconfirmed rule. |
| Admin privilege or draft/media leakage | Unauthorized public content, stock changes, or private data exposure | Explicit per-action server permission and completed 2FA, including alternate sign-in methods; secure first-admin bootstrap; private drafts, validated upload finalization, negative-role tests, immutable audit actors in M3-M8/M21. |
| Incomplete publishing and media consistency design | Draft edits change live prices, broken images, stale listings | Define separate working/published revisions, live inventory semantics, two-phase storage finalization, retryable post-commit invalidation, and schedule behavior before M3/M6-M8. Prove propagation end to end at M14 and M22. |
| Unresolved business/provider operations | Wrong delivery/VAT/refunds or delayed launch | Keep owner facts unconfirmed; collect at dependent gates, use fakes for local tests, keep live modes disabled, and track merchant onboarding before M12/M13/M18/M23. |
| Outdated tooling, missing repository, or incomplete recovery/performance planning | Unrepeatable setup, failed releases, poor mobile buying experience, unrecoverable images | Resolve checkout before commits; reverify/pin compatible stable versions in later plans; measure packages instead of guessing; test 360px/reduced motion/low-end Android; back up and restore both DB and media before launch. |

## 10. Test plan

- **Lint:** Not applicable to this documentation task; no application manifest or lint configuration was found. Do not report a pass or install a linter for M0.
- **Type-check:** Not applicable; no application TypeScript project is present in this kit.
- **Unit:** Not applicable; no application logic changes or test runner to execute.
- **Integration:** Not applicable; no database/service connection is permitted.
- **End-to-end:** Not applicable; no running app/browser flow exists in M0. Future tests are mapped in section 13; those scenarios have not passed yet.
- **Documentation checks:** Confirm all 15 template sections exist; all 21 pre-existing Markdown files under `docs/` and all 11 screenshots were reviewed; referenced paths exist; each gap has a target gate; no business value or approval is invented; previous milestone status/decision entries remain intact. Review only explicitly permitted non-secret files.
- **Git checks after the checkout prerequisite:** Capture actual `git diff --check` and staged-file results, inspect the four allowed paths, and verify no unrelated file enters the commit.
- **Manual checks for the owner:** Open this plan in the editor, review scope/files/commands, compare the technical proposals and gaps against the linked sources, and confirm that approval authorizes documentation only. After execution, open `docs/m0-readiness-review.md`, `docs/PROGRESS.md`, and `docs/DECISIONS.md`. There is no application URL or UI to click in M0.

**Execution observations, 2026-11-27:** Git initially could not create the feature-branch lock file because the sandbox grants read-only access to `.git`. A scoped execution escalation for the already approved `git switch -c feat/m0-readiness-review` succeeded. No plan scope or Git configuration was changed. Sandboxed read-only Git commands also warn that the global ignore file is inaccessible; the four explicit documentation paths are used for staging. These are tooling observations, not application-test failures.

**Documentation verification result, 2026-11-27:** Passed the ordered plan/report section checks, 21-source and 11-screenshot inventories, M0-M24 coverage, historical milestone-table equality and decisions-prefix preservation, allowed-path/whitespace checks, report-to-plan link and absence-of-app check. `git diff --check` exited 0 with no whitespace errors. Actual output is recorded in `docs/m0-readiness-review.md` section 4. The repository's existing line-ending settings produce LF-to-CRLF notices; no setting was changed. Git staging is restricted to the four explicit section 3 files and verified before commit.

## 11. Acceptance criteria

- [x] Owner has replied `APPROVED` to this supplemental M0 plan; execution stayed within it or an explicitly approved amendment.
- [x] Historical M0 acceptance and M1 status are preserved, as the owner instructed on 2026-11-23; this session is clearly labeled a supplemental M0 review.
- [x] The complete source inventory and 11 visual references are accounted for.
- [x] Paper & Pine, centralized Fraunces/DM Sans and motion tokens, mobile accessibility, and admin-first content are accurately understood without reopening those selected defaults.
- [x] ORM/auth/storage recommendations explain alternatives and safeguards; they do not claim package compatibility or installation approval without verification.
- [x] Conflicts, technical gaps, business uncertainties, and M0-M24 dependencies have explicit owners/gates; no unrelated future business answer blocks M1 local scaffolding.
- [x] No app code, package/configuration/environment/DB change, external connection, resource provisioning, deployment, or real message occurred during approved documentation execution.
- [x] Intended Git checkout is resolved before documentation implementation, feature-branch discipline is followed, and actual documentation verification results are reported honestly.
- [x] The report and append-only memory entries are complete; automated app checks are marked not applicable with the reason.
- [ ] Owner replies `ACCEPTED` to this supplemental task's report. No later task starts without the owner selecting it and approving its own plan.

## 12. Rollback

Before approval, leave a rejected draft in place with its decision noted; do not delete it. After approved documentation edits, propose a targeted reverse patch for only this task's text and preserve unrelated work. Keep the decisions log append-only by adding corrective entries rather than erasing history. Review any correction with the owner before applying it when it changes the approved record. No file/branch deletion, reset, force-push, or production rollback is necessary or authorized.

## 13. Open questions and assumptions

Detailed review findings, recommendations, and dependency gates follow below. All unresolved recommendations remain proposals; they are not silent changes to higher-priority requirements.

### 13.1 Review inventory and current evidence

The 21 pre-existing Markdown documents under `docs/` were read in full:

- `01-brief-and-scope.md`, `02-business-rules.md`, `03-architecture.md`, `04-data-model.md`, `05-design-system.md`, `06-pages-spec.md`, `07-integrations.md`.
- `08-security-testing-launch.md`, `09-roadmap.md`, `10-content-import.md`, `11-admin-cms-and-media.md`, `12-visual-direction-and-motion.md`, `13-admin-operating-guide.md`.
- `OWNER_INPUTS.md`, `KNOWN_DESIGN_ISSUES.md`, `PROGRESS.md`, `DECISIONS.md`.
- `templates/PLAN_TEMPLATE.md`, `templates/REPORT_TEMPLATE.md`.
- `plans/2026-11-23-m0-project-foundation.md`, `plans/2026-11-23-m1-scaffold-tooling.md`.

Also reviewed: root `AGENTS.md`, `START-HERE.md`, `README.md`, `CLAUDE.md`, `.gitignore`, `.cursor/rules/goody-verse.mdc`, `prompts/00-kickoff.md`, `design/reference/README.md`, and `design/brand/tokens.reference.css`. The brand reference agrees with the canonical starter color/motion values. No environment file was opened, and no secret was requested.

At the initial 2026-11-23 review, the folder contained the specification kit and reference assets, with no application source, package manifest/lockfile, test configuration or Git repository. This was an observation about the supplied kit, not a claim that earlier approved work never happened elsewhere. The owner confirmed the saved historical milestone status should be preserved. On 2026-11-27 the owner-created Git repository was verified as described in section 2; no application implementation is part of this supplemental review.

### 13.2 Understanding of the finished system

Goody Verse is a real Bangladesh bookstore and stationery shop. V1 is English, uses BDT, supports guest/customer shopping and COD plus verified hosted online payments, and includes all storefront, account, administration, operational, notification, and launch features in the brief.

The approved baseline is Next.js App Router, strict TypeScript, token-driven Tailwind, PostgreSQL in Supabase Singapore, Zod validation, server services, automated testing/CI, and separately approved provider adapters. Money is integer poisha. There is exactly one pricing implementation. Stock reservation and its ledger are transactional; historical order data is snapshotted. Browser prices, quantities, stock claims, roles, and payment results are untrusted.

The content path is admin-first. Only an active authorized administrator with completed 2FA can create/edit/publish catalog, media, inventory adjustments, or public site content. Optional staff get only explicitly delegated fulfillment actions. PostgreSQL stores records/relationships; storage holds image bytes. Merchant settings are runtime database content, not values read from `OWNER_INPUTS.md`. Public server queries return published records only; private previews and sensitive shopping/account data are never publicly cached.

Paper & Pine remains the selected light starter: warm paper `#F8F7F2`, forest green `#245340`, ink `#1E2923`, Fraunces headings and DM Sans body/UI. These references are descriptive, not new token definitions. Implement exact tokens centrally in M2; use semantic styles, readable contrast, useful photography, keyboard/touch controls, responsive states, and 360px layouts. Use the existing 120/200/320ms motion tokens; simple CSS first, selective Motion only when useful, and instantaneous/low-motion alternatives. No continuous decorative movement or delayed purchasing.

### 13.3 All 11 screenshot reviews

| Reference | Useful structure to preserve | Required corrections or missing design |
|---|---|---|
| `01-product-page.jpeg` | Cover/detail split, edition/format controls, specifications, quality section, reviews and related products | Paper & Pine; real images and truthful claims; server variant prices/availability; approved delivery/returns; private preview and mobile purchase layout still need designs. |
| `02-shop-all.jpeg` | Sidebar filters, sort/results header, grid, pagination | Reconcile 88 filter-category counts versus 86 displayed items; unify taxonomy; mobile filter sheet; real DB counts and readable cards. |
| `03-category.jpeg` | Separate book genres and stationery, popular-product section | Replace gray letter-circle placeholders with admin imagery or intentional typographic tiles; real category counts and shared taxonomy. |
| `04-sale.jpeg` | Campaign banner, timer, filter chips, sale grid | Printed discount badges disagree with prices; compute all discounts and end times on server; honest empty/expired sale states. |
| `05-collections.jpeg` | Featured collection with supporting collection cards | Admin-managed images/story/counts, responsive layout, published collection-detail design. |
| `06-bestsellers.jpeg` | Period tabs, prominent top three, ranked rows | Books-only wording conflicts with stationery examples; confirm scope/ranking basis and use real computed snapshots. |
| `07-favorites.jpeg` | Saved-item grid, share list, add-all action | Secure read-only share tokens; exact variant/stock handling, guest merge, sold-out and empty states. |
| `08-cart.jpeg` | Item rows, quantity controls and separate order summary | Four units are labeled three items and header badge is zero; one unit-count rule; gift/date/stock source shared with banner; server totals. |
| `09-sign-in-register.jpeg` | Distinct sign-in/register panels and recovery/social entry points | Accessible mobile stacking, non-enumerating errors, verification/recovery states; no public admin enrollment. |
| `10-my-account.jpeg` | Account navigation, summary cards, recent orders and address/details | Recent dates are out of order; owner-only data, newest-first queries, real counts, mobile tables/navigation. |
| `11-home.jpeg` | Editorial hero, collections, arrivals, quality/story, bestsellers, newsletter | Remove fabricated reader count/quote and unverified environmental claims; real CMS imagery/copy; gift banner shares the cart's promotion record. |

All screenshots are desktop references. Their near-black colors and gray cover blocks are superseded by the updated theme/content requirements. Admin, checkout, recovery, search, detail/account/policy pages, notifications, and print layouts need approved responsive designs in their own milestone plans. No screenshot content is production-approved merely because it appears in a reference.

### 13.4 Conflicts and missing requirements

| Finding | Proposed handling; no silent implementation | Resolve before |
|---|---|---|
| Historical M0 is Accepted and M1 In progress, although the earlier plans still say Draft and the supplied kit had no Git/app | Owner resolved the status question: preserve it. The owner-created checkout was verified on 2026-11-27. Append this review separately and do not infer new permission from either earlier draft. | Checkout gate resolved; historical status preserved |
| Earlier M0 draft says no installs but lists installation, initialization, environment and service work; its acceptance wording also conflates approval with moving milestones | This supplemental plan explicitly excludes those commands. Keep old files/history intact. Fresh milestone plans must separate `APPROVED`, report, `ACCEPTED`, and selection of the next task. | Any execution |
| Earlier M1 draft specifies Next.js 14/Node 20-era commands, unverified flags/sizes, theme/components/helpers/protection outside basic scaffolding, and automatic workaround suggestions | Revalidate a new or amended M1 plan against current official docs; do not copy commands, silently fix audits, bypass peer checks, or implement auth in scaffold. Exact theme/components belong in M2; business logic in its own milestone. | M1 |
| Current tools and adapters can have incompatible major versions | Select a supported runtime and compatible pinned stable framework/ORM/auth versions together; measure dependencies. Local Node v22.18.0 is observed, not certified as the final target. Supabase has ended Node 20 SDK support. | M1/M3/M4 |
| Product/variant tables alone do not specify how a published product can retain its live version while an edited draft awaits Publish | Propose working and published revisions with explicit promotion at publish; optimistic locking alone does not separate draft/live data. Inventory remains a live ledger, whose timing must be explained separately from editorial price/content publication. | M3/M6 |
| Better Auth stores credential hashes in its account model, while the conceptual data model places them on users | Review the selected adapter/plugin schema before M3 foundations are frozen; choose one source for credential/session/token data and one reviewed migration history. Do not maintain competing password stores or run auth migrations independently. | M3/M4 |
| Better Auth defaults to scrypt; admin 2FA is not automatically enforced for every passwordless/social login path | Configure allowed Argon2id or bcrypt under the M4 plan. M5 guards must prove completed 2FA for admin sessions on every auth path, deny bypass/trusted-device/2FA-disable loopholes, and verify OTP/recovery-code storage meets project rules. | M4/M5 |
| Externally managed auth is not automatically a Supabase Auth session | Do not assume `auth.uid()` or an authenticated storage policy understands Better Auth cookies. Prefer app-authorized server mediation/scoped capabilities; explicitly test both anonymous provider access and forged app requests. Privileged storage credentials bypass RLS and need app-side checks. | M3/M5/M6 |
| Storage and Postgres cannot be committed as one atomic transaction; cache refresh also happens outside DB commit | Use pending/validated/finalized states and a retryable publish/invalidation mechanism; avoid publishing broken references or overwriting existing public media keys. Design failure recovery and schedule retries. | M3/M6-M8 |
| Draft privacy and unpublishing need an exact media-delivery model | Keep draft/original files private. Decide how published derivatives are served and how previously public URLs/CDN caches behave after unpublish; an unguessable public URL is not a private draft. Define measurable freshness. | M3/M6/M8 |
| Suggested 10 MB image limit is unapproved; size/dimensions/quotas and upload transport are not fixed | Owner confirms file policy before M6. Verify hosting request limits and processing budget; Supabase recommends resumable uploads above 6 MB. Any image-processing/resumable dependency needs its own approved package entry. | M3/M6 |
| Product SEO/publisher/brand, crop/focal data and some CMS schedule/revision fields are described but not fully mapped into the conceptual schema | Produce a field-to-form-to-table map and validation rules; decide single/multiple author support rather than invent fields while implementing. | M3/M6/M7 |
| Fixed-money promo amount is currently called generic `value`; order-event actor types omit admin; review uniqueness is per order item while business rule says once per item | Specify `_poisha` fixed amounts separately from percentages; represent named admin actors; align review constraints with the owner's once-per-product/item interpretation. These are schema proposals requiring the relevant plan. | M3/M9/M16/M17 |
| Pre-order sellability is listed alongside strict no-oversell rules but stock/reservation rules for pre-orders are absent | Ask whether pre-orders are available at launch and how their capacity/delivery/payment works; never bypass the stock invariant to make a Pre-order button work. | M6/M9/M11 |
| Promotion calculations lack exact fixed-discount allocation, overlap/tie rules, threshold basis, and boundary/maximum amounts | Define proposed integer arithmetic and test examples in the M9 plan; obtain explicit decisions for business effects. Resolve per-line versus per-product quantity caps and safe money/quantity limits. | M9 |
| Bestsellers allow delivered or confirmed orders; refund/return exclusions and reporting periods are not settled | Ask for the ranking basis/scope, Bangladesh period boundaries, and treatment of cancellations/returns. Proposed basis: delivered units, with return handling agreed before implementation. | M8 interfaces / M17 ranking |
| Late successful payment after reservation expiry, simultaneous cancellation/callbacks, multiple attempts and partial refunds need an explicit policy | Specify transactional/idempotent handling and reconciliation tests; obtain owner policy for late-payment fulfillment/refund and return shipping/refund methods. No paid-without-stock result may be silently fulfilled. | M11/M12/M16 |
| Guest order linking relies on verified email or phone matches; conflicting identifiers and guest tracking disclosure are underspecified | Define proof/consent for claiming an order and conflict handling before linking. Rate-limit lookup and specify data disclosure; do not disclose full customer information from a sequential order number alone. | M4/M11/M15 |
| Raw gateway/webhook payloads, customer deletion, uploads and operational logs have no complete retention/redaction matrix | Specify safe allowlisted stored fields and retention/access rules; never store card data or leak tokens/OTP/PII into logs; preserve required financial/audit history under an owner-approved policy. | M3/M12/M15/M21 |
| Database backup requirements do not fully cover object files, recovery targets or off-platform media restoration | Plan separate media backup and DB-reference consistency checks, retention, acceptable recovery time/data loss, and full restore rehearsal. | M21/M23 |
| Schedule activation, invalidation retries, cron reliability and load target need measurable budgets | Confirm dataset scale/peak traffic before load tests; define locked/retryable jobs, queue behavior, publish freshness and outage monitoring. Do not assume a free hosting schedule meets the documented minute-level jobs. | M8/M13/M20/M21/M23 |

These items remain visible open gates. Conflicts involving business, authorization or publication behavior must be answered/approved before the dependent implementation; this plan records them without choosing an undocumented rule.

### 13.5 Technical recommendations and trade-offs

**ORM: recommend retaining Prisma as the proposed first choice.** Its typed relational model, reviewed migrations and transaction support fit the catalog/order/audit model. Stock changes must still use a conditional decrement with an affected-row check, ledger and order writes in one transaction; an ORM is not itself protection against overselling. Verify the selected major version, Better Auth adapter support, connection pooling, migrations, indexes/extensions and full-text/trigram access before adoption. Do not assume an older Prisma API matches the newest major. Drizzle is a credible alternative with typed queries, explicit SQL-oriented control and migrations; it needs equally careful transaction/query review. Choose one migration authority, not both. This is an engineering recommendation, not a claim that either is faster or smaller without measurement. [Prisma transactions](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions), [current Prisma write documentation](https://www.prisma.io/docs/orm/fundamentals/writing-data), [Drizzle transactions](https://orm.drizzle.team/docs/transactions), [Drizzle migrations](https://orm.drizzle.team/docs/migrations).

**Auth: recommend retaining Better Auth, subject to the M3/M4/M5 compatibility and security review.** Email/password verification/reset, phone support and a 2FA plugin align with the scope. Configure allowed password hashing explicitly; review hashed OTP/recovery storage, verified social linking, session revocation, CSRF, enumeration responses and every admin sign-in path. These are acceptance conditions, not features assumed correct out of the box. Auth.js remains viable, but its credentials provider leaves persistence, password handling and reset behavior to application code, increasing custom security work for this project's requirements. [Better Auth password configuration](https://better-auth.com/docs/authentication/email-password), [phone support](https://better-auth.com/docs/plugins/phone-number), [2FA behavior](https://better-auth.com/docs/plugins/2fa), [Prisma adapter/migration boundary](https://better-auth.com/docs/adapters/prisma), [Auth.js credentials responsibilities](https://authjs.dev/getting-started/authentication/credentials).

**Secure first administrator: recommend a separately approved, one-time, expiring bootstrap process in M5.** The owner identifies the real administrator privately. Establish that person's credentials through the approved controlled process, require authenticator enrollment and a successfully verified second factor before granting admin action access, and audit the bootstrap. Fail closed after use, on replay, or without approval. No public admin-signup route, default production password, shared login, or production seed password. Any actual email or other real message still needs separate explicit approval; local tests use fakes. The detailed procedure, recovery and credential storage will be reviewed in M5 rather than improvised in M0.

**Storage: recommend retaining Supabase Storage alongside Supabase PostgreSQL in Singapore, behind `StorageProvider`.** One provider aligns the initial DB/media operations with the specification. Keep original/draft objects private, validate/re-encode uploads before readiness, and authorize every app upload/finalization/preview against current action permission plus 2FA. Public-bucket URLs are publicly retrievable; service credentials bypass storage policies and remain server-only. Cloudflare R2 is a credible S3-compatible alternative, but introduces another account/access/delivery integration; adopt it only with a concrete approved benefit and migration plan. Do not assert a cost advantage without workload/pricing review. [Supabase access controls](https://supabase.com/docs/guides/storage/security/access-control), [private versus public buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), [upload guidance](https://supabase.com/docs/guides/storage/uploads/standard-uploads), [R2 S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).

**Other technical defaults:** Keep the already specified Next.js/strict TypeScript/Tailwind/Zod architecture, Vitest, Playwright and typed server service boundary. Propose npm for a single lockfile if the actual checkout has no established package manager; retain an existing approved one if present. Select a currently supported compatible Node LTS and pinned package set in M1 rather than installing/upgrading tools during M0. Supabase's changelog confirms SDK Node 20 support ended; its recent CLI and Data API grant behavior also require version-correct future setup. [Runtime notice](https://supabase.com/changelog/45715-deprecation-notice-dropping-support-for-node-js-20), [CLI change](https://supabase.com/changelog/supabase-cli-v3), [Data API exposure changes](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically).

**Recovery:** Database backups contain storage metadata, not uploaded image objects. A future approved backup plan must restore both and verify references. [Supabase backup limitations](https://supabase.com/docs/guides/platform/backups).

Public documentation was reviewed on 2026-11-23. Version-specific implementation details must be checked again in their own plan. No library/provider has been installed, connected, purchased, or proven by a running prototype in this task. Recommendations align with the earlier logged Prisma/Better Auth/Supabase entry and do not rewrite its history.

### 13.6 Merchant decisions needed progressively

**M0 decision state:** No delivery, VAT, contact, gift, courier or payment credential is needed for this documentation review. The owner approved this plan and instructed us to preserve historical status. The intended Git checkout prerequisite was resolved on 2026-11-27. Business uncertainties below remain open until their dependent milestones; this task's report still requires `ACCEPTED`.

| Gate | Owner-specific facts/decisions to request then | Safe proposed handling until answered |
|---|---|---|
| M1 local scaffold | Intended repository/checkout and collaboration location; no cloud credentials | Separate repository/tooling plan. No dependency on unfinished launch policies. |
| M3 media foundation | Confirm Supabase Storage as provider; permitted environment/resource budget before provisioning | Record recommendation only; no project/bucket creation under M0. |
| M5 | Real first-admin identity, optional fulfillment staff and permitted actions, recovery responsibility | Owner-only bootstrap proposal; staff disabled until explicitly delegated. Do not put credentials in docs/chat. |
| M6 | Launch edition/pre-order policy; image size/dimensions/quotas (10 MB is only a suggestion); product photos/metadata/stock readiness; warning threshold | Keep all suggested categories, 5-copy warning and sellability choices unconfirmed until needed; genuine content enters through admin. |
| M7 | Exact shop/legal/contact/address/hours/social information and approved page copy; navigation/homepage choices | Draft/empty content remains private or honest empty state; no fabricated public claims. |
| M9-M11 | VAT inclusion/invoice treatment; confirmed Dhaka fee/days (Tk 60 and 1-2 days remain unconfirmed), all other zones/surcharges/COD/free delivery; discount stacking/threshold basis; quantity cap; gift SKU/stock/qualification/dates; starting order number; reservation time | Ask before implementing calculation/order behavior. Do not assume 10 items, 30 minutes, or every-order gifts are approved. |
| M11/M12/M18 | First-time COD confirmation routine, open-order cap, high-value threshold, blocked areas; late-payment handling | The proposed two-open-COD rule is unconfirmed. Fake/sandbox tests only; no real orders until safeguards are complete. |
| M12/M13/M18 | Chosen payment/email/SMS/courier providers, merchant onboarding/terms, sender/domain verification and notification contacts | Record account readiness without credentials; adapters remain fake/sandbox. No fees/endpoints/rates are guessed. |
| M15-M17 | Returns window/eligibility, return shipping responsibility, refund methods/partial-return rules; bestsellers scope and ranking basis; retention/deletion policy | Seven-day returns and books-only bestsellers remain proposals. Delivered-unit ranking is recommended for discussion, not a new business rule. |
| M20-M24 | Domain, logo/photography rights and factual claims, tracking consent/copy, actual catalog/traffic scale, support/packing/courier routines, backup recovery targets and commercial hosting/resource budget | Obtain launch checks and distinct approvals before paid resources, production migrations, deployment, real transactions/messages/parcels. |

No blank is filled by inference, and an owner fact in a planning document is not automatically a runtime setting. Actual settings and catalog data will be entered and persisted through guarded admin forms when those features exist.

### 13.7 Full M0-M24 roadmap and dependency review

This is a review map, not approval to work on these milestones or change their order.

| Milestone | Deliverable and dependency/exit focus |
|---|---|
| M0 | This supplemental understanding/readiness review; approved plan, honest uncertainties, report and owner sign-off. Preserve historical milestone state. |
| M1 | Repository/local app/tooling/CI/environment schema under its own approved plan; verify exact stable versions and package budgets. No hidden cloud setup. |
| M2 | Exact central theme/fonts/components, keyboard/contrast/360px and reduced-motion foundations; builds on M1. |
| M3 | Versioned PostgreSQL schema, test DB and private media foundation; resolve draft/revision/auth schema contracts with the selected libraries before migrations. Provisioning and hosted changes require their explicit gates. |
| M4 | Customer auth, reset/verification, secure sessions and account claims. Define fake email/SMS transport for tests because real notification integration arrives in M13. No real messages by implication. |
| M5 | Secure first admin, per-action server permissions, completed 2FA and audit shell before any admin content writes; tests include alternate login paths and revoked sessions. |
| M6 | Admin catalog, taxonomy, variants/media/inventory, private preview and publish. Private shared renderers must support preview before the public storefront exists; do not expose drafts just to demonstrate it. |
| M7 | Admin homepage/pages/nav/settings/CMS, validated content, scheduling and revisions; business settings remain owner-confirmed. |
| M8 | Published-only read/search/count/index/cache services, schedule activation/expiry and safe media delivery; integrate M6/M7 invalidation and test all public data surfaces. |
| M9 | Sole integer-poisha price/promotion/gift/delivery engine; requires relevant merchant policy answers and stored admin data. Tests may use nonproduction fixtures until marketing forms arrive. |
| M10 | Guest/account carts and favorites, safe merge/sharing, unit counts, stale-price/stock feedback using M8/M9. |
| M11 | Checkout/orders/atomic stock/snapshots/idempotency/cancellation/expiry; clarify COD verification hand-off and payment-expiry races. No real checkout before dependent verification is ready. |
| M12 | COD and SSLCommerz sandbox, verified callback/retry/reconciliation records using M11; tests cover forged/duplicate callbacks and late payment. Live stays off. |
| M13 | Queued email/SMS and verified social/phone integrations; replace test transports only under approved provider plans, preserving M4/M5 security requirements. |
| M14 | All public shopping/auth/content screens use M6-M13 services; prove Create/Upload/Draft/Preview/Publish propagation without redeploy. Marketing-dependent behavior remains subject to complete admin controls in M17. |
| M15 | Customer-only account/orders/invoices/addresses/returns/deletion, verified contact changes and safe guest claims. |
| M16 | Admin/staff-delegated orders/customers/returns/shipping/manual orders, financial/stock reconciliation, audited state transitions. |
| M17 | Admin offers/moderation/reports/bestsellers and optional CSV; complete the owner-managed control path for M9/M14 features before launch. Import cannot bypass manual-service checks. |
| M18 | Courier sandbox/manual fallback and full COD-abuse protection; complete verification/flags using prior checkout/auth work. Separate approval for any real shipment. |
| M19 | Purposeful final motion and brand polish; foundational accessibility/reduced-motion requirements already apply from M2. |
| M20 | Published-only SEO/structured data, consent-aware tracking, accessibility and performance at measured load/content scale. |
| M21 | Full security/concurrency/provider/media/QA/load checks and DB-plus-media recovery rehearsal; an independent reviewer is scheduled here, not spawned during M0. |
| M22 | Owner trains and enters genuine catalog/content through finished admin; verifies another new book independently; remove development placeholders under an explicitly approved cleanup plan. |
| M23 | Separately approved paid production setup/deployment/migrations/secrets/backup restore/live tests. No automatic live switch, release, or data connection. |
| M24 | Approved soft/public launch, real operator/customer checks and first-two-weeks monitoring; owner signs off on operational readiness. |

Cross-cutting requirements are not deferred merely because a later milestone names them: security checks accompany every relevant change; admin workflows need tests as they are built; accessible mobile states and reduced motion start with UI work; production stays blocked until unfinished controls and merchant decisions are resolved.

## 14. Owner decision

- [x] APPROVED — explicit owner reply on 2026-11-23; execution resumed 2026-11-27 after repository setup by the owner
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

Approval covers only the documentation work in this plan. It does not authorize M1, install packages, connect services, alter business/security/design rules, or resolve an unanswered business value by accepting a default. The Git prerequisite in section 2 is resolved. No amendment or additional implementation scope was approved or used. Owner acceptance of the supplemental task is pending.

## 15. Admin-first content and visual impact (required for relevant tasks)

- **Creation/draft/preview/publish/revalidation:** No workflow is implemented or changed in M0. Preserve the required chain: guarded admin form -> validated server service -> PostgreSQL plus storage -> private preview -> explicit publish -> cache refresh -> published-only public reads.
- **Authorization/2FA/audit tests:** No auth logic is changed or tested now. Later tests must deny guests, customers, staff content writes, blocked users, missing/expired 2FA, and revoked permissions on direct requests as well as pages; successful mutations must have an audit actor. Staff fulfillment never grants manual inventory/content/media access.
- **Media:** No upload or object exists from this work. Originals and draft assets remain private in the future design; DB references, validation, publish state, safe cleanup, and restoration must be tested under M3/M6/M21/M23.
- **Tokens/fonts/motion/mobile:** No tokens/fonts are changed. Exact Paper & Pine values and centralized Fraunces/DM Sans are already selected; M2 implements them. Test 360px, keyboard, contrast, and reduced motion when UI exists. No perpetual decorative motion or checkout delay.
- **Owner operation:** The eventual acceptance path is Add Book -> upload cover and alt -> variants/prices -> opening stock movement -> Save Draft -> private Preview -> Publish -> find the correct item/image/price in Shop, Category, Search, and the chosen homepage section without SQL, CSV, or deployment. Repeat for hero, navigation/footer, and pages. This is a future acceptance requirement, not a claim of completion.
