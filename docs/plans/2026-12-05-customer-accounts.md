# Plan: Customer accounts with private development email preview

**Date:** 2026-12-05 (Asia/Dhaka)
**Milestone:** M4 customer authentication core, development delivery. Guest-order claiming and real email delivery remain explicit dependencies; this does not complete all of M4 or implement M15.
**Branch:** feat/customer-accounts (create from accepted correction handoff d40df33 after approval)
**Status:** PLAN APPROVED on 2026-12-05 (owner: `approved`). The proposed local/test email preview and 12–128-character customer password policy are adopted by this approval. Owner separately replied APPROVED for all four scoped actions on 2026-12-05; implementation is authorized and in progress.

## 1. Goal

Let a customer register, verify their email, sign in, sign out and reset a forgotten password in the local development app. Keep administrator credentials, sessions, 2FA and content permissions protected. Verify the full workflow without sending real emails or inventing account/order features.

## 2. Scope

**In scope:**

- Reuse installed Better Auth 1.7.28, its existing Prisma adapter/account/session format, and the existing Argon2id password implementation. No auth-library replacement, Supabase Auth identity system, OAuth linking or new dependency.
- Add a separate customer auth factory using `/api/customer-auth` internally, a distinct `__Secure-goody-verse-customer.session_token` cookie and an independent 32-byte signing secret. The existing administrator factory, `/api/auth/sign-in/email`, disabled administrator sign-up, admin cookies and mandatory 2FA remain intact.
- Public application endpoints are a strict POST allowlist: register, sign-in, sign-out, request-verification, verify-email, request-reset and reset-password. Do not expose the provider's entire handler, raw session/token responses, user-management endpoints or arbitrary callbacks. Unrecognized provider paths remain unavailable.
- Server schemas accept only each action's specified fields. Registration accepts name, email and password; it cannot accept role, user ID, verification status, account status, image URL or callback destination. Normalize email consistently with the current lowercased/trimming convention. New records are forced to active customers, never staff/admin.
- Customer session creation and every protected customer read recheck the authoritative user ID, customer role, active status, verified email and expiry. Keep Secure/httpOnly/SameSite=Lax cookies, origin/CSRF checks and disabled cookie caches. Session tokens remain opaque to browser JavaScript. Scope logout to the customer cookie/session; a simultaneous admin session is independent.
- Proposed customer session policy: Remember me unchecked by default, browser-session cookie with a maximum 12-hour server lifetime; checked uses a fixed seven-day maximum. No silent sliding refresh in this phase. Enforce actual stored expiry in the server guard and test boundary times.
- Proposed password policy is **12–128 characters**, reusing the existing Argon2id helper unchanged. This is a proposed change from the customer page specification's eight-character minimum; the owner must adopt it through plan approval or request a revised eight-character plan. Administrator requirements are not reduced.
- Use short-lived, cryptographically random, single-use customer email proofs. Use Node crypto and the existing private `verification_tokens` model: namespaced hashed identifiers, validated metadata binding customer ID, current email and security version, and an expiry. Never store raw proof tokens in this table. No second password column/table.
- Implement proof consumption and the authorized change in one ORM transaction. Exactly one concurrent token submission may succeed. Verification updates `emailVerified` and `emailVerifiedAt`; reset updates only the customer's credential account hash, increments security version and revokes their sessions. Neither action grants admin/staff privileges or bypasses required email verification. Recheck active customer status and claim the user version inside that transaction. Use a consistent user-then-token/account/session lock order.
- Keep the provider's generic reset/verification handlers unexposed. Dedicated application proof services allow an atomic current-role check, one-time consumption and account/session updates against the existing schema. Better Auth continues owning credential/session formats and password sign-in; the application owns these narrowly scoped proof workflows, as it already owns admin 2FA/assurance workflows. Review this boundary with integration tests before wiring forms.
- Propose verification expiry of 60 minutes, reset expiry of 15 minutes and email resend cooldown of 60 seconds. Reset does not itself mark an unverified email verified. Bind proofs to the email/security version so later reset, block or reassignment cannot revive old authority. Duplicate/expired/tampered/used proofs fail safely without partial writes.
- Use one email-provider interface with a local/test preview implementation and a disabled implementation. No Resend/Postmark/SMTP credentials, real sends, message queue worker or real provider SDK in this phase. Preview envelopes are encrypted with a separate 32-byte key and appended under ignored, ownership-checked `.local/auth-mail/` directories. Development and each isolated test run have separate targets/keys. Never overwrite or clean prior envelopes.
- Provide `/admin/dev/auth-mail` as the private local preview inbox for manual testing. Require APP_ENV=local, explicit preview configuration, verified loopback setup/ownership, active administrator, current admin 2FA and the exact new `auth.preview-mail.read` permission. Staging/production refuse this feature even if a key exists. Render escaped local message text and a no-prefetch link; audit a preview access using structural metadata only. No public email-inbox endpoint, new public administrator signup or inbox purge button.
- Verification/reset links use the appropriate `/sign-in/...` page with the proof in the URL fragment, so it is not in HTTP paths/query logs or referrers. Read it into volatile client state and clear the fragment from history. A link GET displays the form; only a validated same-origin POST performs verification or reset. No automatic sign-in after verification/reset, arbitrary redirects or proof persistence in localStorage.
- Add `/sign-in` with working Sign in/Create account panels, `/sign-in/forgot-password`, `/sign-in/reset-password` and `/sign-in/verify-email`. Reuse the accepted charcoal/Paper & Pine roles and Fraunces/DM Sans. Provide form labels, password autocomplete, loading/error/success states and keyboard operation at 360/768/1280px. Google/Facebook/phone OTP controls appear only in their later functional implementation.
- Add a guarded `/account` authentication landing page showing only the current customer's actual name, email/verification status and sign-out. This is a testable M4 destination, not the M15 account dashboard: no fake order totals, addresses, purchases, cart/favorites counts or disabled menu promises.
- Add a working Account utility to the desktop header and mobile menu. Preserve published merchant navigation and existing header sizing. Reuse existing SVG/CSS/component primitives and tokens; no palette/font/token change.
- Shared DB-backed rate limits and honeypot checks protect public forms, in addition to bounded JSON and origin checks. Proposed limits: registration 5/email/hour and 100/IP/hour; sign-in 5/email/15 minutes and 50/IP/15 minutes; each email request purpose 3/email/15 minutes, 60-second cooldown and 50/IP/15 minutes; proof submission 10/proof/15 minutes and 100/IP/15 minutes. Hash bucket identifiers. Test with isolated subjects and the real limits; no public test bypass or spoofable forwarding header.
- Registration, resend and reset request responses do not reveal whether an email is absent, already registered, privileged, blocked or deleted. Sign-in maps provider/internal eligibility failures to the same friendly credential error. Retain comparable password work where needed; test uniform public statuses/bodies and mail failure behavior, rather than flaky equal-millisecond assertions. Never log names/emails/passwords/proofs/cookies or return a provider's raw user/token object.
- Customer features default disabled and are enabled only in the approved local preview/test environment. Production/staging customer registration/recovery remain unavailable until real mail delivery and the documented external bot protection are implemented and approved. First-party limits/honeypots are real protections, not a claimed substitute for the future production challenge service.
- Test all current administrator/security/catalog/CMS flows again, including simultaneous customer/admin cookies and customer requests against every exact admin action. Add repeatable customer flow, token concurrency, revocation, enumeration, disabled-feature and private-inbox checks.
- Update the source-of-truth documents, feature map, report and memory. Preserve all original partial milestone statuses and the owner's existing generated-file change.

**Out of scope (will NOT be done):**

- Cart/favorites/merge/shared lists, checkout, order creation/claiming, payments or M15 order/address/profile editing. The order tables and checkout services do not exist yet. Guest-order claiming must be implemented/tested with M11 once there are actual guest orders and proven contact ownership; do not create a placeholder claim endpoint or match an unverified phone/email.
- Real email delivery, Gmail/Outlook deliverability acceptance, queues/retries/bounces/marketing templates, external CAPTCHA/Turnstile setup, SMS/phone verification or Google/Facebook login. These require their provider/domain/keys and the later M13 work. Do not mark those acceptance requirements complete using a fake adapter.
- Collecting a unique unverified phone as an account identifier. The larger customer-page design includes phone; it joins the real OTP workflow later. It must not let one registrant reserve someone else's phone without proof.
- Admin password recovery, admin sign-up, role assignment/promotion, changes to existing admin 2FA/assurance/authorization semantics, customer-to-admin account conversion or merging privileged and customer identities sharing an email.
- New libraries, package upgrades, schema changes/migrations, public DB grants/RLS changes, new Supabase resources or Auth settings, owner credential changes, production deployment, push/merge/release, cleanup/reset/delete jobs, merchant content writes or real messages.

## 3. Files

**Create:**

- `docs/plans/2026-12-05-customer-accounts.md` (this planning artifact)
- `docs/reports/2026-12-05-customer-accounts.md`
- `src/server/customer-auth/auth.ts`
- `src/server/customer-auth/policy.ts`
- `src/server/customer-auth/schemas.ts`
- `src/server/customer-auth/session.ts`
- `src/server/customer-auth/service.ts`
- `src/server/customer-auth/tokens.ts`
- `src/server/customer-auth/client.ts`
- `src/server/customer-auth/preview-mail.ts`
- `src/server/email/types.ts`
- `src/server/email/preview-provider.ts`
- `src/server/email/service.ts`
- `src/app/api/customer-auth/[action]/route.ts`
- `src/app/sign-in/page.tsx`
- `src/app/sign-in/forgot-password/page.tsx`
- `src/app/sign-in/reset-password/page.tsx`
- `src/app/sign-in/verify-email/page.tsx`
- `src/app/account/layout.tsx`
- `src/app/account/page.tsx`
- `src/app/account/loading.tsx`
- `src/app/account/error.tsx`
- `src/app/admin/dev/auth-mail/page.tsx`
- `src/components/customer/auth-form.tsx`
- `src/components/customer/request-email-form.tsx`
- `src/components/customer/complete-email-form.tsx`
- `src/components/customer/sign-out-button.tsx`
- `scripts/setup-customer-auth.ts`
- `tests/unit/customer-auth.test.ts`
- `tests/unit/email-preview.test.ts`
- `tests/integration/customer-auth.test.ts`
- `tests/e2e/customer-auth.spec.ts`
- `tests/helpers/customer-mail.ts`

**Change:**

- `README.md`, `START-HERE.md`
- `docs/03-architecture.md`, `docs/04-data-model.md`, `docs/06-pages-spec.md`, `docs/07-integrations.md`, `docs/08-security-testing-launch.md`, `docs/09-roadmap.md`, `docs/13-admin-operating-guide.md`, `docs/OWNER_INPUTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`, `docs/storefront-feature-map.md`
- `src/server/config/env-schema.ts`, `src/server/config/env.ts` — separate customer/preview configuration; retain admin configuration restrictions.
- `src/server/auth/permissions.ts` — add only the exact local inbox read permission; preserve the existing role/2FA rules.
- `src/components/admin/admin-shell.tsx`, `src/app/admin/layout.tsx` — local-only inbox link with a safe flag; guard the page independently.
- `src/components/shop/header.tsx`, `src/components/shop/mobile-menu.tsx`, `src/styles/components.css` — working Account access, responsive form layouts, existing tokens only.
- `src/proxy.ts` — reserve the existing sign-in/account application roots from editorial lookup; customer/account private no-store/no-referrer responses. Preserve actual 404 behavior for unknown editorial/catalog routes and all admin redirects/security headers.
- `scripts/serve-preview.ts`, `tests/helpers/accounts.ts`, `playwright.config.ts` — isolated customer secrets, run ownership and encrypted preview mail; retain current admin fixtures, ports, TLS and security checks.
- `tests/unit/env-schema.test.ts`, `tests/unit/permissions.test.ts`, `tests/e2e/scaffold.spec.ts` — new config/action checks and deliberate replacement of only `/account`'s old 404 expectation with its anonymous customer sign-in redirect.
- `.env.example`, ignored `.env.local` — only after separate secret-file approval, preserve existing values and add the reviewed names without printing values. No other `.env*` files are in scope.

`src/server/auth/auth.ts`, `src/server/auth/admin-session.ts`, existing admin sign-in/2FA endpoints, the Argon2 implementation, all three historical migrations, package manifests/lockfile, fonts and palette/token files remain unchanged. If an implementation requires any additional path, schema change or weaker check, stop for an amendment. `next-env.d.ts` may be regenerated by Next; restore the owner's pre-existing dev-import diff and exclude it from commits.

**Delete:** No source files, accounts, merchant records, assets, branches or historical artifacts. Subject to separate explicit approval, auth operations consume only their own one-time customer proof rows and revoke/delete only the relevant customer session rows. No general token/session cleanup or administrator-session deletion.

## 4. Database changes

**Schema/migrations: None.** Reuse the 31-table private schema and restricted Prisma runtime. Do not run DDL or any staging/production migration. Do not enable Supabase Auth or expose these tables through its Data API.

- `users`: new customer identity; verified flags/timestamp; security-version changes during proof operations. Never accept these fields from a browser.
- `auth_accounts`: existing credential provider/account format and Argon2id `password_hash`; no password on `users`.
- `sessions`: customer sessions through the separate provider; current authoritative guards and scoped revocation.
- `verification_tokens`: validated namespaced proof metadata, hash-based identifiers and expiry. The current approved adapter schema is generic identifier/value/expiry, rather than the earlier conceptual purpose/used-at schema. Consume in a transaction instead of rewriting the old migrations or inventing an unapproved column. Require exactly one consumed row, including duplicate/collision/concurrent cases.
- `rate_limits` and `audit_log`: existing infrastructure; customer namespaces and structural security events. Local inbox reads are audited without message content.

Automated mutations use the already-owned isolated local test database and append-only fake storage/mail. Manual local preview may create owner-entered customer accounts in the existing verified Singapore development project. Do not create sample customers there automatically or touch merchant content, owner admin credentials, unrelated projects or RLS/grants.

## 5. Dependencies

| Package | Why | License | Size |
|---|---|---|---|
| None added/upgraded/removed | Existing Better Auth/Prisma/Zod/Argon2/React tooling plus Node crypto/fs suffices | No new license | 0 new package bytes |

Keep exact installed versions/lockfile. No React Email/SMTP/Redis/CAPTCHA SDK or browser download is authorized by this plan. Production email templates/queue/provider choices remain M13 work.

## 6. Commands that will be run

- Planning: read-only `rg`, file reads, `git status/diff/log`, installed package source/type inspection, and official documentation reads at already documented domains. This draft does not authorize app/config/data mutations.
- After plan and required separate approvals: `git switch -c feat/customer-accounts` from verified d40df33, preserving the generated-file diff. Conventional commits after verified working steps; stage only reviewed task files.
- `npx --no-install prettier --write <listed source/test paths>`, `npm run format:check`, `git diff --check`.
- `npm run lint`, `npm run typecheck`, `npm run check:contrast`, `npm run test:unit`, `npm run test:integration`, `npm run build`.
- `npm run db:check:test`; if the owned helper stopped, the reviewed non-resetting `npm run db:setup:test` for that exact database only. No migration/reset command.
- `npm run test:e2e`, focused `customer-auth.spec.ts`/admin-security `--grep`/`--project` runs, `npm run test:components -- --output=.local/component-results`.
- `node --conditions react-server --import tsx scripts/setup-customer-auth.ts` after secret-file approval: privately generate/preserve only the new local customer/preview keys and ownership metadata. Print setup status/names only, no values.
- `npm run preview:https -- --port 3000`; browser wrappers retain the existing approved 3100/3200 loops. Coordinate restarts/builds without resetting data or owner setup.
- Small local Node/Playwright diagnostics, private-pattern/path/public-bundle scans and ignored screenshots of non-sensitive states. Do not capture email proof links, passwords, inbox contents, QR codes, recovery codes or session cookies into report artifacts.
- The new secret-bearing customer browser specification disables diagnostic tracing for that file; every assertion and all existing tests/traces remain enabled. This is secret-artifact prevention, not a skipped test or a new security exception. Document it explicitly in the separate scoped approval and final report.
- No install/update, CLI auto-generation, DDL, delete/reset/cleanup script, real email, remote CI, Git push/merge/tag or deployment.

## 7. Environment variables and secrets needed

**Names only; none were read during planning.** Existing approved database/auth/base-URL/TLS/test configuration continues privately.

New proposed names:

- `CUSTOMER_AUTH_ENABLED`: defaults false; enables only the reviewed local development/test delivery.
- `CUSTOMER_AUTH_SECRET`: independent 32-byte base64 signing secret; not the admin signing/encryption key.
- `AUTH_EMAIL_MODE`: `disabled` by default; `preview` only in verified local environments. No live mode/provider in this task.
- `AUTH_EMAIL_PREVIEW_KEY`: independent 32-byte base64 envelope-encryption key.

Internal ignored ownership/run metadata separates development and test inboxes and binds them to this workspace/project/loopback runtime. Test keys are generated separately by the existing private test-preview wrapper. No key/token/address/password is echoed, pasted into chat, logged or included in public bundles. Secret handling remains blocked until section 14's separate approval.

## 8. External services touched

- Read-only planning references: official Better Auth pages and the Supabase changelog on previously documented domains. No account or resource changes.
- Implementation: existing approved Singapore development PostgreSQL through its verified TLS runtime; existing isolated loopback test PostgreSQL. No cloud schema/grant/storage/Auth change or new resource.
- Existing approved font hosts/cache may be used by builds; no new fonts/download destinations.
- No email/SMS/OAuth/payment/courier provider calls, real recipients, analytics or external bot service. The preview email adapter performs no outbound delivery.

## 9. Risks and how they are handled

- **Privileged account takeover through customer recovery:** separate auth instance/key/cookie; strict role checks inside write transactions; customer wrappers never expose generic admin reset/verification routes. Test existing admin emails, direct forged bodies and concurrent role/status/version changes without altering admin credential/assurance rows.
- **Password-policy difference:** customer page spec says eight; existing hash helper enforces twelve. This draft proposes twelve explicitly. If the owner selects eight, revise the plan/file inventory for a separate customer policy while keeping the administrator's twelve-character requirement. Do not silently change the shared helper.
- **Missing real email and bot provider:** local preview is development evidence only; fail closed outside it. M13 must provide the real delivery/queue/template/bot integration and Gmail/Outlook evidence before production signup/recovery is enabled.
- **Guest-order claiming has no order model/service:** defer actual claiming to M11 and preserve the uncompleted M4 requirement. No bogus claim success, placeholder order history or unverified contact matching.
- **Token replay/races:** 256-bit random tokens, hashed identifiers, purpose/email/version binding, expiry, transactional single-use consumption and guarded credential/user/session changes. Test rollback, duplicate rows, malformed metadata and concurrent submissions. Retain unrelated token namespaces.
- **Mail-token leakage:** encrypted local envelopes, exact admin-only/2FA read permission, local/ownership guards, no-store/no-referrer responses, fragment links cleared from history, no raw provider bodies or sensitive traces/screenshots/logs. Inbox disabled on staging/production regardless of existing files.
- **Enumeration and hashing costs:** generic public replies, bounded requests, DB limits/honeypot and appropriate dummy password work. Never bypass rate limits just to make tests pass. Keep test fixtures isolated and review any actual limit collision.
- **Global admin sign-up accidentally enabled:** no change to its auth factory or gateway; existing admin signup-denial/security tests remain mandatory.
- **Separate-cookie reset/logout confusion:** exercise simultaneous administrator and customer sessions; customer actions only revoke the target customer's authority. Do not clear an unrelated administrator cookie/session or expose one identity through the other realm.
- **UI and private caching:** use the current accepted theme, private account/auth responses and current DB guards. Keep unknown route 404 checks. Add only the functioning Account utility, with mobile access through Menu.
- **No schema escape hatch:** if the generic proof model cannot safely satisfy atomic/versioned behavior, stop and present a precise migration amendment instead of using unsafe raw SQL, bypassing RLS, mutating history or inventing runtime DDL.

## 10. Test plan

- **Unit:** customer strict schemas, canonical emails and selected password policy; no mass assignment/callback injection; cookie names/lifetimes; proof generation/digest/metadata/expiry; mode and loopback ownership guards; safe preview paths/encryption; policy/rate configuration and generic public reply mapping. Preserve existing password/admin permission tests; extend action negatives for the inbox read.
- **Integration:** actual PostgreSQL registration/password hashes, verification gating, current customer-only sessions; duplicate email/case variants; privileged-email registration/reset denial; wrong/expired/used/cross-purpose/wrong-user proof; one successful concurrent consume/reset, transaction rollback, changed role/status/email/version, password replacement and session revocation. Assert unrelated/admin sessions, credentials, factors and proofs remain intact. Audit/rate records contain structural data/digests, not credentials or message contents. Preview failures cannot verify an account or bypass a guard.
- **End-to-end:** real customer registration form -> private preview message -> explicit verification -> sign-in -> guarded account landing -> customer logout; forgot/reset -> old password denied/new password works/all prior customer sessions denied. Cover resend cooldown, malformed/expired/replayed tokens, honeypot, unverified/blocked/deleted identities, duplicate and unknown-account response parity, forged fields, cross-origin POST/logout, raw-provider path denial, account no-store, no token body/fragment persistence and admin/customer cookie isolation. Inbox denies guest/customer/staff/password-only/expired-factor and all nonlocal modes.
- **Regression:** complete existing auth/2FA/CSRF/CSP/permissions/media/catalog/CMS suites, current 132 browser cases plus new ones and component workshop. Deliberately update only the scaffold's old account-route expectation. Preserve the previously approved Windows WebKit native SameSite inspection exception exactly; do not introduce a new waiver or weaken CSP/TLS/guards.
- **Visual/accessibility:** compare the customer two-panel layout with reference 09 using current accepted colors/fonts; 360/768/1280px, keyboard/tab order, password autocomplete/visibility, focus/errors/busy states and normal/reduced motion. No fake social buttons, statistics, orders or phone verification.
- **Manual checks:** use https://127.0.0.1:3000/sign-in, register a separate development customer identity, open https://127.0.0.1:3000/admin/dev/auth-mail privately as the 2FA administrator, follow its verification link and explicitly confirm. Sign in as the customer at `/sign-in`, see only their actual account at `/account`, then exercise forgot/reset links through the same local inbox. Verify `/sign-in/admin` and existing admin workflows still work independently. Never send the owner private proof URLs or ask them to paste credentials into chat.

## 11. Acceptance criteria

- [x] The owner approved this plan and separately approved the scoped auth/permission, secret handling and ephemeral-proof/session consumption actions before implementation.
- [x] A form-created local customer can verify, sign in/out and reset a forgotten password through protected preview messages; verified status is never faked or bypassed.
- [x] Active/verified/current customer guards protect `/account`; registration/reset cannot create or recover an admin/staff identity or alter their credentials/sessions/2FA.
- [x] Single-use/expiry/concurrency/version binding, revocation, enumeration defenses, origin checks, limits and encrypted local inbox guards have actual passing tests.
- [x] Customer and administrator cookies/signing keys/entry points remain separate; all prior administrator and content permission/security tests pass.
- [x] The customer forms and working Account entry follow the accepted theme at 360/768/1280px with keyboard, loading/error/empty and reduced-motion behavior; no token/personal-data leaks in logs/bundles/artifacts.
- [x] Build/lint/strict types/format/both preset contrast/unit/integration/full browser/component checks pass and actual output is reported.
- [x] No package/schema/cloud auth/RLS/grant/paid-service change, real message, merchant seed/cleanup, push or deployment; the owner's generated-file change is preserved.
- [x] Docs/report/memory show this is local M4 core coverage, not complete guest-order claiming, real email integration or M15; owner replies ACCEPTED for this scope.

## 12. Rollback

Disable the customer feature/preview mode while preserving admin access and all account/mail/audit records. A service adapter switch must never silently verify users or use an unsecured delivery fallback. Keep d40df33 and the accepted charcoal implementation intact. If code reversal is required, propose targeted revert commits on the feature branch; no reset/force-push, branch/data/file deletion or schema rollback. Let existing fixed-lifetime sessions/proofs expire or request separate narrowly scoped revocation approval. Never restore an old password hash or reactivate a consumed proof.

## 13. Open questions and assumptions

- Owner confirmed planning M4 customer accounts with `yes`. That is not implementation approval.
- Async clarification asks whether this delivery should use local/test email preview first or include real delivery setup. **This draft proposes local/test preview first** because no sender/provider/domain is recorded. It does not treat the unsubmitted preselection as approval. A real-delivery choice requires a revised plan with the selected provider/domain, delivery verification and separate service/message approvals before execution.
- Async clarification asks whether customers should use twelve or the documented eight-character minimum. **This draft proposes twelve**; it is not recorded as an owner decision yet. Plan approval adopts the explicitly stated proposed policy; an eight-character choice requires a revised plan preserving the admin policy.
- Customer auth in M4 is email/password only. Phone OTP/social login and real email/bot setup belong to their later approved integration work. No unrelated delivery/VAT/COD/returns details are demanded to build these local accounts.
- Guest-order claim remains open until M11 creates the order system. M4 must remain partial in the original roadmap even if this scoped development task is accepted.
- No migration is expected. Any need for a new model, widened admin factory, dependency, production behavior or extra sensitive host is an amendment gate, not implied permission.

## 14. Owner decision

- [x] APPROVED — owner replied `approved` on 2026-12-05.
- [ ] APPROVED WITH CHANGES: ____
- [ ] REJECTED

**Separate AGENTS section 1.7 gate, to request only after this plan is approved:**

- [x] Implement the exact customer auth/session/proof policy and new local inbox permission specified here; do not change existing administrator authorization/2FA semantics.
- [x] Privately review/update only `.env.example`/`.env.local` and the ignored customer/test/preview setup artifacts; generate the two new independent keys and privately handle captured local verification/reset messages without printing/logging their values.
- [x] Permit only routine one-time customer proof consumption and the relevant customer session revocations/deletions required by verification/reset/logout, including isolated test cases. No account/admin/catalog/media/history cleanup or destructive shell/Git operation.
- [x] Exclude secret-bearing diagnostic traces from the new customer-auth browser spec while retaining all assertions and all existing security checks/traces.

All four scoped actions explicitly approved on 2026-12-05. No package, schema, live service, production or deployment approval is implied.

## 15. Admin-first content and visual impact

- Catalog/media/CMS save/draft/preview/publish/revalidation workflows are unchanged. Customer-created accounts are identities, never catalog/content authors or administrators. No actual merchant content is seeded or modified.
- Only active administrators with current 2FA and the exact new local inbox read permission may inspect preview messages. Test every guest/customer/staff/password-only/expired-factor negative, and rerun existing catalog/media/CMS guard/audit tests. Customer security writes and inbox access record structural audit events, never credentials or message bodies.
- No media/object-storage workflow changes. Preview email files are encrypted ignored diagnostics, not public media assets. Preserve all prior files, revisions and records; no cleanup job.
- No design-token/font change. Reuse the accepted charcoal/Paper & Pine presets, current Fraunces/DM Sans modules and existing layout/control roles. Verify both presets and reduced motion/mobile behavior.
- The owner uses normal customer forms and the private local admin inbox for manual testing; no SQL/CSV/account seeding or redeployment is needed to demonstrate a local customer flow. Real delivery and guest orders require their later integrations.

## Planning evidence and technical choices

- Repository inspected read-only: the existing admin factory explicitly disables signup and rejects non-admin session creation; its HTTP gateway exposes only admin credential sign-in. `User`, `Account`, `Session`, `Verification`, rate-limit and audit models already exist; order/address/notification-queue models are still future documentation, not implemented tables. Current package pins were read locally, not upgraded.
- Better Auth supports the existing credential/session/email hooks and separate cookie configuration. We retain its installed account/session/password integration and add narrowly scoped application proof transactions to preserve this project's role and single-use boundaries. References checked 2026-12-05: [Email/password](https://better-auth.com/docs/authentication/email-password), [email callbacks](https://better-auth.com/docs/concepts/email), [cookie configuration](https://better-auth.com/docs/concepts/cookies), [database integration](https://better-auth.com/docs/concepts/database). Installed 1.7.28 implementation/types were inspected for signup denial, verification callbacks, cookie prefixes and transactional reset consumption rather than assuming another version's API.
- [Supabase changelog](https://supabase.com/changelog.md) reviewed for relevant breaking changes. This plan changes no Supabase SDK/Auth/CLI/storage configuration or schema. Existing private PostgreSQL/RLS/runtime/verified-TLS boundaries are retained; a future provider-specific change needs fresh documentation and its own scope review.
- No tests were run as an implementation claim during planning. Baseline from the accepted correction is 161 unit, 59 integration, 132 browser and 12 component tests, with 37 contrast pairs per preset. These must be rerun after implementation; they are not evidence that this unimplemented customer feature already works.

## Verification handoff, 2026-12-05

Implementation and scoped checks are complete. Actual final summaries: 168 unit, 67 integration, 150 browser (8.6m), 12 component (33.1s); build/lint/types/format and 37 contrast pairs per preset pass. The initial WebKit publishing RSC error passed three unchanged repeats and the final full rerun; no security/test waiver was added. See [the final report](../reports/2026-12-05-customer-accounts.md). The remaining acceptance item is owner sign-off for this local scope; original M4 guest-order and production-delivery requirements remain partial. No next task, push or deployment is authorized.

## Owner acceptance, 2026-12-05

The owner replied `accepted` after the final report. This scoped local delivery is accepted. Preserve the original M4 partial boundaries and wait for a confirmed next task; no further implementation, push or deployment is authorized.
