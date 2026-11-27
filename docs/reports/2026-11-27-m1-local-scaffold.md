# Report: M1 local scaffold — local and remote checks passed

**Plan:** [M1 local scaffold](../plans/2026-11-27-m1-local-scaffold.md), including approved Amendment 1
**Branch:** `feat/m1-local-scaffold`
**Date:** 2026-11-28 (Asia/Dhaka)
**Code commit:** `1ef8abf`
**CI-tested commit:** `ac746d63bcbd0f71c9c2ff8d126d8c7c14be2156`
**Status:** ACCEPTED by the owner on 2026-11-28 (explicit `Accepted` reply); local checks and GitHub CI passed.

## 1. What was done (plain language)

Created the local Next.js App Router foundation with strict TypeScript, exact npm dependencies, Tailwind/PostCSS tooling, a preparation screen and loading/error/not-found states. Configuration is validated on build/startup, integration modes remain sandbox-only, and errors reveal names rather than values. Privileged and commerce routes are absent.

Added lint, format, type, unit and built-app browser checks, with a pinned GitHub Actions workflow whose separately approved remote run now passes. Safely reviewed/updated the existing environment example under the owner's separate permission; no example values were printed or other environment files read. No database, auth, media, business rules or theme implementation was added.

## 2. Files changed

- Root package/lock/runtime/tooling files: `package.json`, `package-lock.json`, `.npmrc`, `.node-version`, `tsconfig.json`, `next.config.ts`, generated `next-env.d.ts`, PostCSS/ESLint/Prettier configuration and ignore files.
- `src/app/`: root layout, preparation page, loading, error/global error, not found and robots; `src/styles/globals.css`: tooling import only.
- `src/server/config/`: pure environment schema and server-only process boundary.
- `tests/unit/env-schema.test.ts`, `tests/e2e/scaffold.spec.ts`, `vitest.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`.
- `.env.example` (separately approved), `.gitignore`, README, development-download section of `docs/07-integrations.md`, dependency inventory, approved plan, progress and append-only decision entries, and this report.
- `AGENTS.md`, `CLAUDE.md`, merchant inputs/business rules, design references and theme specifications are unchanged.

## 3. Deviations from the plan

Only approved Amendment 1: TypeScript 6.0.3 replaces the incompatible TypeScript 7 pin, with ESLint 9.39.5 selected within the plan's compatible-stable allowance. No extra direct dependencies, peer overrides, test skips or security/lint exceptions.

Routine fixes within scope: disabled Next's automatic agent-file generation after a dev smoke exposed a rewrite; restored and verified the original instructions. Added current route-type generation to type-checking and excluded duplicate dev-generated declarations, retaining strict compiler checks and the current route validator. No diagnostic was suppressed. CI sets up the approved npm version on its disposable runner; local global tooling is unchanged.

## 4. Test results

Actual local results after fixes:

```text
Lint: eslint . --max-warnings=0 — exit 0
Format: All matched files use Prettier code style!
Type-check: next typegen && tsc --noEmit — exit 0
Test Files  1 passed (1)
     Tests  14 passed (14)
Production build: Compiled successfully; generated static pages (4/4)
Browser tests: 24 passed (16.4s)
Audit: found 0 vulnerabilities
PASS: development server HTTP 200 and expected preparation content
PASS: development server preserves project instructions
PASS: startup rejected invalid APP_ENV; variable name reported without its value.
```

Browser coverage is Chromium, Firefox and WebKit, each at 1280px and 360px with reduced motion. Tests cover keyboard skip focus, no horizontal overflow, working 404 recovery, absent admin/commerce routes and construction-time no-index directives. TypeScript uses `strict=true`, `allowJs=false`, `skipLibCheck=false`; its file list includes every app/test file and the current generated route validator.

The initial lint run found a named-export warning and a plain internal link; fixed the source. The initial browser run had 22 passes and two WebKit skip-focus failures; fixed the application's tabindex and retained the tests. A subsequent type-check after development found duplicated dev/build route helper declarations; current type generation and duplicate-cache exclusion fixed it without hiding diagnostics. Final runs above pass.

Database integration: not applicable until M3. Loading/error boundary components exist; no public crash endpoint was added to force them. These are not claims that catalog/admin/payment features are tested or built.

Remote CI was verified after the owner's separate feature-push approval. [GitHub run 46072496982](https://github.com/raisul-hasan/GoodyVerse/actions/runs/46072496982), for the exact CI-tested commit above, returned this actual status summary through the GitHub Actions API:

```text
Run status: completed
Run conclusion: success
Job checks: completed / success
npm ci: success
npm audit --audit-level=high: success
lint / format:check / typecheck: success
test:unit / build: success
Playwright browser installation / test:e2e: success
Post-job cleanup: success
```

The code/workflow needed no remote fixes, reruns or weakened checks. This final evidence/report update is a local documentation commit after the tested commit, not a claim that an additional source change was tested or pushed.

## 5. How you can check it by hand

1. In PowerShell at `G:\GoodyVerse`, run:

   ```powershell
   $env:NEXT_TELEMETRY_DISABLED = '1'
   npm run dev -- --hostname 127.0.0.1 --port 3000
   ```

2. Open `http://localhost:3000`. Expect Goody Verse and “The shop is being prepared.” Online ordering is explicitly unavailable. This screen is a technical foundation; the Paper & Pine design arrives in M2.
3. Press Tab: “Skip to main content” receives focus. Press Enter to move to the main content. Resize to 360px; nothing should overflow horizontally.
4. Open `http://localhost:3000/page-that-does-not-exist`; use “Return to Goody Verse”. Open `/admin` or `/checkout`; both should be not-found pages, not functioning privileged/commerce routes.
5. Stop this server with Ctrl+C. The automated browser suite starts its own built server on port 3100. Do not create `.env.local` just to run the shell.
6. Review the exact versions/licenses/sizes in `docs/DEPENDENCIES.md`, then open the GitHub run linked above and select **checks** to inspect its successful steps. The approved feature branch is on GitHub; main has not been pushed or merged by this work.

## 6. Known issues and shortcuts

- Remote GitHub checks passed for the exact approved commit, and the owner accepted M1. This does not authorize M2, merging or deployment.
- ESLint 9.39.5 is deprecated/out of support upstream; it is the approved compatible choice for the current React lint plugin. Audit reports zero vulnerabilities. Revisit tooling compatibility in later maintenance/hardening; no forced upgrade or check disabling occurred.
- npm labels two optional native/WASM packages extraneous in the local tree; both are lockfile-recorded. No unapproved direct dependency or destructive pruning was introduced. Transitive licenses and disk footprints are recorded in the inventory, including native-library notices to preserve for later deployment packaging.
- Browser artifacts use 1,332,489,890 bytes, within the approved 3 GiB budget; installed `node_modules` uses 516,527,933 bytes. These are disk sizes, not browser bundle sizes.
- Styling/fonts/motion, auth/admin/database/content and commerce are later milestones. No fake shop data, money calculation or security policy was invented to decorate M1.
- Console color-environment notices, Windows line-ending notices and sandbox global-ignore warnings are tool-environment messages, not browser errors or ignored test failures. Scoped execution escalation was used for approved network/cache/Git operations; no global configuration was changed.
- The owner's local preview remains running. It generated dev-mode type references in `next-env.d.ts`; that working change was preserved locally and was not included in the approved push or subsequent documentation commits.

## 7. Proposed next step

The owner accepted the successful GitHub run and this report on 2026-11-28. Await separate confirmation of the next task; proposed next is M2 planning for Paper & Pine tokens, fonts and responsive components. No merge, deployment or further milestone implementation starts automatically.

## 8. Docs updated

- [x] `PROGRESS.md`
- [x] `DECISIONS.md`
- [x] Approved M1 plan and Amendment 1
- [x] README, `07-integrations.md`, `DEPENDENCIES.md` and this report

## Admin/publishing/branding verification (when applicable)

- Admin Create/Upload/Draft/Preview/Publish: not implemented in M1, as planned.
- Public propagation without redeploy and media/audit records: not applicable; no database/storage connection.
- Permission-negative tests: future privileged routes return 404; this is not a completed permissions implementation.
- Visual tokens/fonts: unchanged and deferred to M2; no custom design constants introduced. Mobile/keyboard/reduced-motion behavior of the semantic shell passed the browser checks.
- No SQL/CSV/data-entry/deployment was needed for the local scaffold. The future merchant workflow remains admin-first.

**Owner sign-off:** `Accepted`, received 2026-11-28. M1 is accepted.
