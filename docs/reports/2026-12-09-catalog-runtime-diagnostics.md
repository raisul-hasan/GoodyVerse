# Report: Hosted middleware environment repair and safe references

**Plan:** docs/plans/2026-12-08-catalog-launch.md, approved Amendment 4
**Branch:** feat/catalog-launch
**Worktree:** G:/GoodyVerse/.local/catalog-release
**Date:** 2026-12-09 (Asia/Dhaka)
**Status:** Owner waived further approval pauses for this repair. Edge environment reader repair passes local unit/integration/build/Deno checks; full browser verification in progress. Initial reference-code commit is 7d5b3e3; subsequent repair commit pending. Not pushed or deployed. Earlier unexplained WebKit failure remains retained.

## 1. What was done

The supplied production log identifies Next.js Middleware Handler as the source of the hosted configuration exception, before the Node server handler. The previous error does not identify the failed comparison. This change assigns a fixed reference to each check while preserving all original acceptance and rejection conditions.

The middleware now obtains application settings explicitly from Netlify.env.get on Edge, or an allowlisted Node snapshot locally. The same immutable snapshot feeds validation, the approved upload origin in CSP and the authenticated guard bridge, instead of mixing runtime namespaces. Missing Edge keys cannot silently fall back to stale Node values; missing hosted APP_ENV and conflicting provider identities remain denied. Provider API failures return a fixed unavailable reference without their payloads. An offline check in the real installed Deno engine reproduces the stale/absent Node versus valid Edge API case and verifies all required denials. This is an environment-namespace compatibility repair, not proof of which field failed on the actual hosted instance; the owner must redeploy and verify it.

A known configuration error returns HTTP 503, a short unavailable message and a support reference in both the body and X-Goody-Verse-Config-Error header. The middleware log contains only the same fixed reference. No configuration values, secrets or supplied request content appear in these diagnostics. Unknown exceptions retain their previous handling. A known failure cannot dispatch to the Node guard or continue to application data.

The error response retains nonce CSP, frame/permissions/content-type protection, noindex, private/no-store caching and no-referrer. It omits the external upload CSP allowance when configuration is invalid, so a malformed storage setting is not reflected into headers. Valid configuration retains normal routing, closed catalog features and the authenticated guard bridge.

## 2. Files changed

- src/config/catalog-release.ts: fixed typed references with exact original validation predicates and messages.
- src/proxy.ts: catch only classified configuration errors, return the protected unavailable response and log only its reference.
- src/config/proxy-environment.ts and tests/unit/proxy-environment.test.ts: immutable allowlisted runtime snapshot, Edge API/Node selection, strict missing-key/provider-conflict behavior and non-disclosure tests.
- tests/unit/deployment.test.ts: missing/mismatched/forbidden/invalid input cases, optional provider identity checks and non-disclosure. The blank-manifest test now explicitly supplies a blank fixture so the owner's completed default manifest does not invalidate that test.
- tests/unit/request-guards.test.ts: denial before guard dispatch, private response/security headers and no value reflection, normal valid routing and unchanged unknown-exception propagation.
- tests/e2e/customer-auth.spec.ts: retain passive fixed-category observer events in the original customer journey. All original interactions, assertions, limits and error rejection remain; its source prefix/suffix around the insertion were verified against HEAD.
- docs/CATALOG_DEPLOYMENT.md: reference mapping and owner-only troubleshooting steps.
- This report, approved plan and PROGRESS/DECISIONS memory.

## 3. Deviations from the plan

Amendments 4/5 and the owner's explicit instruction to fix this issue without more approval pauses cover the documented observer and runtime-reader scope. No dependency/schema change, test weakening, provider operation, production input, push or deployment. Used Amendment 3's approved conditional preservation procedure for retained expired fixtures, as explained below. The original workspace and its database/preview remain untouched.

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

After the runtime-reader repair: complete units **342/342 in 29 files**, lint/types pass, integration **117/117 in 19 files (58.40s)**, optimized local check build/TypeScript/**45 pages** pass. Installed official Deno 2.9.8 synthetic source proof: **5/5**, with no network permission or production inputs. The actual compiled Next middleware also runs in that engine: **3/3**, accepting valid Edge API settings with stale Node app settings, returning `GV-CFG-09-MISSING` for a missing hosted storage origin, and `GV-CFG-22-UNAVAILABLE` for a throwing API reader. All fetches are blocked in that proof and no network permission is granted. Missing/stale Node app values do not mask missing hosted keys or provider identity conflicts. The original full browser suite with preserved assertions and added safe observers is running; remaining suite results are pending. New evidence uses .local/catalog-runtime-repair-* logs; ignored source and compiled Deno proof scripts remain local.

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

The exact failed comparison on the actual hosted deployment remains unproven. The environment-namespace compatibility repair is verified in source tests and the actual compiled middleware on Deno; it is not a fallback that accepts missing hosted settings or a guarantee that every dashboard value is correct. The owner must deploy the reviewed repair and verify the canonical site. Build preflight and earlier general environment-schema exceptions remain strict. A remaining fixed reference identifies the first configuration discrepancy without disclosing its values.

No production credentials or .local/catalog-production.env were read. No app account/API operation, production migration/bootstrap, password reset, theme/auth/role/business change, package install, live message, main push or deployment occurred. Prior Windows offline Netlify symlink EPERM and unreviewed Linux CI/actual host checks remain recorded limitations; this task does not claim provider verification.

## 7. Proposed next step

Continue the current deployment repair under the owner's explicit waiver of further approval pauses, with every security/test assertion intact. Finish the original and remaining suites, retain and diagnose any failures, and report actual results. The original customer journey now carries the passive safe observers directly, so its verification is not replaced by a mirror. After local verification, the owner redeploys the reviewed runtime repair and checks the canonical URL; any remaining fixed reference identifies the next actual hosted discrepancy. No full-milestone acceptance or hosted verification is inferred.

## 8. Docs updated

- PROGRESS.md and DECISIONS.md: approved scope and actual verification state.
- CATALOG_DEPLOYMENT.md: fixed reference table and manual hosted check.
- Catalog-launch plan: owner-approved Amendment 4.

## Admin/publishing/branding verification

No editor, publication, storage, permissions, 2FA or branding behavior was changed. Invalid hosted configuration still denies the request before application data; original permission-negative/guard checks remain. Both palettes pass their unchanged contrast checks. Original browser coverage includes desktop and 360px projects in Chromium/Firefox/WebKit, but its full result is 191/1 as recorded above. Broader suites remain pending. No real merchant content was entered and no manual SQL/CSV content workflow was introduced.

Final owner acceptance is not requested while required verification remains failed/incomplete.
