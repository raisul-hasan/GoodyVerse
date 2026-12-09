# Report: Safe hosted catalog configuration references

**Plan:** docs/plans/2026-12-08-catalog-launch.md, approved Amendment 4
**Branch:** feat/catalog-launch
**Worktree:** G:/GoodyVerse/.local/catalog-release
**Date:** 2026-12-09 (Asia/Dhaka)
**Status:** Diagnostic implementation committed as 7d5b3e3; full regression verification paused on an unexplained WebKit error. Approved Amendment 5's passive observers passed without reproducing it. Proposed Amendment 6 awaits approval for one broader full-workload observation. Not complete, pushed or deployed.

## 1. What was done

The supplied production log identifies Next.js Middleware Handler as the source of the hosted configuration exception, before the Node server handler. The previous error does not identify the failed comparison. This change assigns a fixed reference to each check while preserving all original acceptance and rejection conditions.

A known configuration error returns HTTP 503, a short unavailable message and a support reference in both the body and X-Goody-Verse-Config-Error header. The middleware log contains only the same fixed reference. No configuration values, secrets or supplied request content appear in these diagnostics. Unknown exceptions retain their previous handling. A known failure cannot dispatch to the Node guard or continue to application data.

The error response retains nonce CSP, frame/permissions/content-type protection, noindex, private/no-store caching and no-referrer. It omits the external upload CSP allowance when configuration is invalid, so a malformed storage setting is not reflected into headers. Valid configuration retains normal routing, closed catalog features and the authenticated guard bridge.

## 2. Files changed

- src/config/catalog-release.ts: fixed typed references with exact original validation predicates and messages.
- src/proxy.ts: catch only classified configuration errors, return the protected unavailable response and log only its reference.
- tests/unit/deployment.test.ts: missing/mismatched/forbidden/invalid input cases, optional provider identity checks and non-disclosure. The blank-manifest test now explicitly supplies a blank fixture so the owner's completed default manifest does not invalidate that test.
- tests/unit/request-guards.test.ts: denial before guard dispatch, private response/security headers and no value reflection, normal valid routing and unchanged unknown-exception propagation.
- docs/CATALOG_DEPLOYMENT.md: reference mapping and owner-only troubleshooting steps.
- This report, approved plan and PROGRESS/DECISIONS memory.

## 3. Deviations from the plan

No source scope expansion, dependency change, schema change, test weakening, provider operation, production input, push or deployment. Used Amendment 3's already-approved conditional preservation procedure for an owned test database containing retained expired fixtures, as explained below. The original workspace and its database/preview remain untouched.

## 4. Test results

Completed results:

```text
Lint: exit 0, zero warnings.
Type-check: exit 0; route types generated successfully.
Targeted unit tests: Test Files 2 passed (2); Tests 63 passed (63).
Complete unit tests: Test Files 28 passed (28); Tests 331 passed (331).
Fresh integration: Test Files 19 passed (19); Tests 117 passed (117); Duration 58.44s.
Format check: All matched files use Prettier code style! (exit 0).
charcoal: 37/37 contrast pairs passed.
paper-pine: 37/37 contrast pairs passed.
Optimized local check build: compiled, TypeScript passed, 45/45 pages generated; exit 0.
```

Original browser run: **191 passed, 1 failed (7.2m)**. The unchanged customer-auth.spec.ts:61 customer registration/verification/login/reset/sign-out journey failed only on WebKit desktop at its final no-browser-errors assertion (line 228). Captured entry: `Unexpected browser error (access control; other route).` The original test intentionally keeps token-bearing error payloads/URLs private, so the failing request is not identified. Failure evidence: .local/catalog-runtime-original-e2e.log and its new .local/catalog-runtime-original-results output directory. No assertion, browser, retry, timeout, security header or application source has been changed to suppress this failure. The test is not claimed passing.

The sequential verification command stopped on that failure. Commerce/component suites and the signed catalog build/browser suite have **not run for this change**. Do not substitute earlier preparation results.

Approved Amendment 5 observation:

```text
Isolated observed WebKit desktop journey: 1 passed (12.4s).
Observed journey across all six original projects, two workers: 6 passed (24.9s).
Access-control/pageerror events in both observations: none reproduced.
```

The passive mirror preserves original source before and after the listener insertion exactly apart from relative import relocation. Proof is retained in .local/catalog-runtime-observer-source-proof.json. Only expected protected-account redirects and credential rejections, plus cancelled same-origin shopping reads, were observed. The cancellations are not proof of the original error's cause, especially because the original classified it as `other route`. Original failure remains unexplained, not fixed or superseded by these passing mirrors. Logs: .local/catalog-runtime-observer-pass2.log and .local/catalog-runtime-observer-concurrent.log. The first harness launch ran no tests due to a relative import error; its log and initial source are retained, and only the harness import paths were corrected before actual observation.

Retained failed attempts and their diagnosis:

- First integration: 115 passed, 2 failed in the unchanged media-upload-intent cleanup tests. Read-only owned-database inspection found 32 pending eligible fixtures older than an hour. Those old records consume the service's bounded five-object batch; the two tests assume their own new expired fixture is the only eligible one. Preserved the entire stopped cluster with its local input copy at .local/test-postgres-retained-runtime-20261209-dba75dc1; no history was deleted. Fresh owned 55433 cluster runs the original assertions/limits and passes 117/117. Failure evidence: .local/catalog-runtime-integration.log; passing evidence: .local/catalog-runtime-integration-fresh.log.
- First formatting check: filesystem EPERM while enumerating an owned ignored PostgreSQL directory. The exact unchanged command passes with the required filesystem access; no ignore/rule change. Logs: .local/catalog-runtime-format.log and .local/catalog-runtime-format-elevated.log.
- First local build: Next worker rejected --env-file inherited from the diagnostic build invocation in NODE_OPTIONS. Reran the normal Next build with its standard local environment loading, without an application or security change; compilation, types and 45 pages pass. Logs: .local/catalog-runtime-build-check.log and .local/catalog-runtime-build-check-pass2.log.

## 5. How you can check it by hand

After local verification is complete and you review the diagnostic commit, you alone may publish it:

1. In G:/GoodyVerse/.local/catalog-release, inspect git status and the reviewed branch/commit. The agent has not pushed or deployed this change.
2. Push only the reviewed feat/catalog-launch branch if you intend its Netlify production auto-deploy to run. Confirm the resulting deployment includes this diagnostic commit, not the previous successful build.
3. Open https://goodyverse.netlify.app directly. If the existing mismatch persists, expect a short unavailable message with a reference such as GV-CFG-07-MISMATCH and HTTP 503. Copy only that reference, or its X-Goody-Verse-Config-Error header, back to the developer. The Next.js Middleware Handler log should show the same reference.
4. Use the reference table in CATALOG_DEPLOYMENT.md to identify the first failing comparison. Do not edit reserved provider SITE_ID/URL or remove validation to bypass the rejection.
5. If the site loads, report that result; do not corrupt a production setting to manufacture a failure. Test /admin sign-in, 2FA, real product upload and deliberate publication only under the existing manual hosting checklist.

## 6. Known issues and shortcuts

The exact hosted mismatch remains unproven. This amendment implements diagnosis, not a corrective runtime environment fallback or a claim that the app is ready for public use. Build preflight and earlier general environment-schema exceptions retain their existing behavior; this response handles the known hosted-validation error seen in the owner's log. The first failing comparison is reported, so another discrepancy can become visible after correcting that one.

No production credentials or .local/catalog-production.env were read. No app account/API operation, production migration/bootstrap, password reset, theme/auth/role/business change, package install, live message, main push or deployment occurred. Prior Windows offline Netlify symlink EPERM and unreviewed Linux CI/actual host checks remain recorded limitations; this task does not claim provider verification.

## 7. Proposed next step

Approve the proposed Amendment 6 for one observed full-workload reproduction with the exact original test inventory and settings, using the passive customer mirror only in that separate diagnostic profile. Identify the access-control request and resume required verification only when the original failure is explained. Any corrective product/auth change requires a concrete new approved amendment. After successful local verification, the owner publishes the reviewed runtime diagnostic commit manually and returns the hosted safe reference. No code is represented as launch-ready or fully verified while the original browser suite remains failed/unexplained.

## 8. Docs updated

- PROGRESS.md and DECISIONS.md: approved scope and actual verification state.
- CATALOG_DEPLOYMENT.md: fixed reference table and manual hosted check.
- Catalog-launch plan: owner-approved Amendment 4.

## Admin/publishing/branding verification

No editor, publication, storage, permissions, 2FA or branding behavior was changed. Invalid hosted configuration still denies the request before application data; original permission-negative/guard checks remain. Both palettes pass their unchanged contrast checks. Original browser coverage includes desktop and 360px projects in Chromium/Firefox/WebKit, but its full result is 191/1 as recorded above. Broader suites remain pending. No real merchant content was entered and no manual SQL/CSV content workflow was introduced.

Final owner acceptance is not requested while required verification remains failed/incomplete.
