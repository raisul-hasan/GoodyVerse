# Plan: 2026-11-23-m1-scaffold-tooling

**Date:** 2026-11-23
**Milestone:** M1
**Branch:** feat/m1-scaffold-tooling
**Status:** DRAFT (waiting for owner confirmation on task 1 start)

## 1. Goal

Set up the Goody Verse Next.js App Router project scaffold with strict TypeScript, Tailwind CSS, CI/lint/test configuration, and environment variable schema. This is the foundation for all subsequent milestones. No application business logic yet — just tooling, configuration, and project structure.

## 2. Scope

### In scope:
- Initialize new Next.js 14 App Router project with TypeScript strict mode
- Configure Tailwind CSS v3/v4 with design tokens from `docs/05-design-system.md`
- Set up ESLint and Prettier with project conventions
- Install and configure Vitest for unit testing
- Install and configure Playwright for end-to-end testing
- Create `.env.example` with required variable names (already exists, verify/extend)
- Set up GitHub Actions CI workflow (lint, typecheck, test)
- Create branch discipline: `main` protected, work on `feat/<slug>` branches
- Set up staging/production environment separation (Vercel preview deployments)
- Create `src/` folder structure per `docs/03-architecture.md`
- Add `config/brand.ts` and `config/fonts.ts` central modules

### Out of scope (will NOT be done in M1):
- No application business logic (pricing, auth, catalog, checkout)
- No database schema or Prisma migrations yet (M3)
- No admin panel or auth flows (M5+)
- No storefront pages or product data
- No external service integrations (payment, SMS, courier - M12+)
- No component libraries beyond basic Tailwind utilities

## 3. Files

### Create:
- `src/app/` — Next.js App Router structure: `(shop)`, `(account)`, `admin`, `api`, `(auth)`
- `src/components/ui/` — Basic UI components (Button, Input, etc. — skeleton only, no business logic)
- `src/styles/tokens.css` — Paper & Pine design tokens (CSS variables)
- `src/config/brand.ts` — Brand label/tagline, configurable later
- `src/config/fonts.ts` — Fraunces + DM Sans font imports (Next/font-google)
- `src/lib/` — Helper functions (money formatting, phone normalization, slug generation)
- `src/server/` — Server function stubs (auth, catalog, pricing, cart — placeholders)
- `tests/` — Vitest and Playwright test directories
- `.github/workflows/ci.yml` — GitHub Actions CI workflow
- `src/middleware.ts` — Next.js middleware for route protection
- `next.config.mjs` — Next.js configuration with TS, TS images, caching
- `tailwind.config.ts` — Tailwind configuration with custom variants and colors
- `eslint.config.mjs` — ESLint configuration with TypeScript and Tailwind plugins
- `prettierrc.json` — Prettier configuration

### Change:
- `package.json` — Add dev dependencies (vitest, @playwright/test, eslint, prettier, etc.)
- `tsconfig.json` — TypeScript strict configuration
- `.env.example` — Verify/extend variable names

### Delete: (none)

## 4. Database changes

**None** — M1 has no database changes. Prisma schema and migrations will be designed in M3. M1 only sets up the tooling that will run migrations later.

Conventions documented for later use:
- IDs: UUID
- Timestamps: UTC `timestamptz`
- Money: integer `_poisha`
- Enum/checked statuses

## 5. Dependencies

**New dev dependencies to install** (after owner approval):

| Package | Why | License | Size |
|---|---|---|---|
| `vitest` | Unit testing framework | MIT | ~50MB |
| `@playwright/test` | End-to-end testing | MIT | ~100MB |
| `@types/node` | Node.js types for TS | MIT | ~10MB |
| `@types/react` | React types | MIT | ~5MB |
| `@types/react-dom` | React DOM types | MIT | ~5MB |
| `eslint` | Linter | MIT | ~30MB |
| `eslint-plugin-react` | React rules for ESLint | MIT | ~5MB |
| `eslint-plugin-tailwindcss` | Tailwind rules for ESLint | MIT | ~5MB |
| `prettier` | Code formatter | MIT | ~30MB |
| `typescript` | TypeScript compiler (strict mode) | Apache-2.0 | ~70MB |
| `next` | Next.js App Router framework | MIT | ~70MB |
| `react` | React library | MIT | ~100MB |
| `react-dom` | React DOM | MIT | ~100MB |
| `tailwindcss` | Tailwind CSS | MIT | ~30MB |

**Note**: `prisma` and `better-auth` will be installed in M3/M4, not M1. M1 only installs the base stack.

## 6. Commands that will be run

**These commands will be run after owner approval (ACT mode):**

1. `npm install -D typescript @types/node @types/react @types/react-dom`
2. `npm install -D vitest @playwright/test eslint prettier`
3. `npx create-next-app@latest . --typescript --tailwind --eslint --app --import-alias "~/*" --src-dir --import-map` — or manual scaffold if repo already exists
4. `npx tailwindcss init -p` — initialize Tailwind config
5. `npx eslint --init` — initialize ESLint config (choose TypeScript, framework = none, import source type = module)
6. `npx prettier --init` — initialize Prettier config
7. Create `src/styles/tokens.css` with Paper & Pine CSS variables
8. Create `src/config/brand.ts` and `src/config/fonts.ts`
9. Create `src/lib/money.ts`, `src/lib/phone.ts`, `src/lib/slug.ts`
10. Set up `src/middleware.ts` for basic route protection
11. Create GitHub Actions CI workflow file
12. Verify `npm run dev` starts local development server

## 7. Environment variables and secrets needed

**Verify/extend `.env.example`** (already exists in repo, check completeness):

Required names (already listed in existing `.env.example`):
- `DATABASE_URL` — PostgreSQL connection from Supabase
- `NEXT_PUBLIC_BASE_URL` — public URL for the site
- `AUTH_SECRET` — secret for session cookies
- `BETTER_AUTH_URL` — base URL for Better Auth routes
- `BETTER_AUTH_SECRET` — secret for Better Auth
- `SMS_PROVIDER` — e.g., `twilio` or `twilio-sandbox`
- `SMS_API_KEY` — API key from the chosen SMS provider
- `SMS_SENDER_ID` — sender ID for Bangladesh SMS
- `PAYMENT_MODE` — `sandbox` or `live` (default: `sandbox`)
- `SSLCOMMERZ_STORE_ID` — SSLCommerz store ID (sandbox mode)
- `SSLCOMMERZ_STORE_PASSWORD` — SSLCommerz store password (sandbox mode)
- `NEXT_PUBLIC_GA4_ID` — Google Analytics 4 measurement ID (optional)
- `NEXT_PUBLIC_META_PIXEL_ID` — Meta Pixel ID (optional)
- `META_CONVERSIONS_API_TOKEN` — Meta Conversions API token (optional)
- `STORAGE_PROVIDER` — `supabase` or `r2` (default: `supabase`)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_ANON_KEY` — Supabase anonymous key
- `CRON_SECRET` — secret for Vercel cron jobs
- `NODE_ENV` — development | staging | production
- `APP_ENV` — development | staging | production
- `TZ` — Asia/Dhaka

## 8. External services touched

- **None** — M1 is local development setup only
- GitHub Actions CI will run on every push to `feat/` branches and PRs
- No external API keys or secrets are required until M2+ milestones
- Preview deployments via Vercel will need separate approval later

## 9. Risks and how they are handled

| Risk | Impact | Mitigation |
|---|---|---|
| `npm install` fails due to version conflicts | Build environment broken, developer friction | Pin versions in package.json; run `npm audit fix`; use `--legacy-peer-deps` if needed |
| TypeScript strict mode errors block development | Developer productivity loss | Fix errors incrementally; no `@ts-ignore` without written reason in plan; review each error before suppressing |
| Tailwind CSS configuration conflicts with existing styles | UI styling broken, inconsistent design | Start with minimal config; add customs gradually; test on 360px mobile first |
| Vitest/Playwright not running on CI | Tests green locally but fail in CI | Configure GitHub Actions workflow with proper environment; test locally before committing |
| `.env.example` missing required variables | Development environment incomplete, secrets committed by mistake | Verify against architecture doc checklist; owner approval before committing any .env values |
| Branch name conflicts or `main` protection misconfiguration | Work blocked, accidental pushes to main | Enforce `feat/<slug>` branch discipline; require PR for all changes; use `git reset --soft` for recovery |

## 10. Test plan

**M1 has no business logic tests** (no application code yet). Test activities are:

- [ ] Verify `npm run dev` starts local development server without errors
- [ ] Verify `npm run build` produces a successful production build
- [ ] Verify `npm run lint` passes without errors
- [ ] Verify `npm run typecheck` (or `npx tsc --noEmit`) passes with zero errors
- [ ] Verify `npm test` (Vitest) runs without configuration errors
- [ ] Verify Playwright test setup (base URL, browser installation)
- [ ] Create a basic Vitest unit test that passes (e.g., money formatting function)
- [ ] Create a basic Playwright test that navigates to `/` and checks title

**Integration/E2E tests** with real business logic will begin in M4 (auth) and M6 (admin catalog), not M1.

## 11. Acceptance criteria

- [ ] CI green: `npm run lint`, `npm run typecheck`, and `npm test` all pass
- [ ] Basic project runs locally: `npm run dev` starts without errors
- [ ] `npm run build` completes successfully producing a production build
- [ ] `.env.example` has all required variable names documented
- [ ] Project structure follows `docs/03-architecture.md` conventions
- [ ] Branch discipline enforced: work on `feat/<slug>` branches only
- [ ] `src/config/brand.ts` and `src/config/fonts.ts` created with central token/font imports
- [ ] `src/styles/tokens.css` has Paper & Pine design tokens (CSS variables)
- [ ] Owner explicitly replies `APPROVED` to proceed from M1 to M2

## 12. Rollback

Rollback in M1 means: undo scaffold changes and revert to pre-M1 state.

Since M1 has no database changes and no business logic, rollback is:
- Delete any new files created in `src/` that are not in the original kit
- Revert `package.json` changes if dependencies cause issues
- Restore `tsconfig.json`, `tailwind.config.ts`, `eslint.config.mjs` to original states
- Reset `.env.example` if modified incorrectly
- Use `git checkout main -- .` for individual files if needed

All rollback steps are non-destructive to any real data (since there is none yet).

## 13. Open questions and assumptions

**Open questions (owner to answer during M1)**:
1. Does the project use `npm` or `pnpm` as package manager? (The kit doesn't specify; check existing `.npmrc` or `yarn.lock`)
2. Should `class-variance-authority` (cva) or similar Tailwind utility libraries be installed in M1 or later?
3. Should `zod` be installed in M1 (it's needed for server validation) or wait until M2/M3?
4. Should the project use `src/` directory structure or the older `pages/` structure? (Roadmap says App Router, so `src/` with App Router)
5. Does the owner want Preview deployments on Vercel for every `feat/` branch, or only on PRs?

**Technical assumptions (agent-chosen, owner can override)**:
- Package manager: `npm` (check existing lockfile; if using `pnpm` or `yarn`, adjust commands)
- Next.js: `^14.0.0` or later (App Router enabled by default)
- TypeScript: `^5.0.0` or later, strict mode enabled
- Tailwind CSS: `^3.4.0` or `^4.0.0` (check compatibility with Next.js version)
- Node.js: `^20.0.0` or later
- Vitest: `^^^` for unit tests, Playwright `^` for E2E
- ESL: `^` with TypeScript, React, Tailwind plugins
- Prettier: `^` for code formatting
- `src/` directory with App Router (as per roadmap)
- Central `config/brand.ts` and `config/fonts.ts` as per design system
- No `src/pages/` — use App Router `src/app/` only
- Database: PostgreSQL via Supabase (Singapore region) — schema in M3

## 14. Owner decision

APPROVED / APPROVED WITH CHANGES: ____ / REJECTED ____

(Owner to select one; if `APPROVED WITH CHANGES`, list the changes in plain language, then the plan will be updated and re-approved.)

## 15. Admin-first content and visual impact

- Does this change a catalog/CMS/media creation, draft, preview, publish or revalidation workflow? **No** — M1 is scaffolding/tooling only.
- What exact admin-only authorization, 2FA, role-negative and audit checks will be tested? **Not applicable yet** — will be defined in M5.
- Does any media file go to object storage with a DB media reference? **Not yet** — media pipeline designed in M3.
- Does this require a design-token/font change (separate explicit approval)? **No** — Paper & Pine tokens are the starter, unchanged.
- Can owner accomplish this change using the admin UI without SQL/CSV/deployment once implemented? **N/A** — this is a scaffolding milestone only.