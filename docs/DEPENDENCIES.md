# Dependency inventory — M1 metadata preflight

## Working-app installation status — 2026-11-28

**Latest verified state:** Owner approved working-app Amendment 1; the scoped Effect **3.22.1** override is installed. `npm install` reported `changed 1 package, and audited 725 packages in 5s`; subsequent `npm audit --audit-level=high` reports **found 0 vulnerabilities**. Prisma CLI/client remain **7.10.1**. Configuration import/defineConfig and CLI checks pass, as do native Argon2id hash/verify and Sharp decode/re-encode. Historical vulnerability findings below describe the pre-fix tree, not the current audit result.

Installed node_modules footprint is **840,303,542 bytes** (below 1.5 GiB). The lockfile contains 724 dependency records and none lack a declared license: MIT 566; Apache-2.0 59; LGPL-3.0-or-later 10; Apache-2.0 AND LGPL-3.0-or-later AND MIT 1; Apache-2.0 AND LGPL-3.0-or-later 3; BlueOak-1.0.0 3; ISC 43; 0BSD 7; MIT and ISC 1; Python-2.0 1; MPL-2.0 13; CC-BY-4.0 1; BSD-2-Clause 8; BSD-3-Clause 4; EPL-2.0 1; CC0-1.0 1; Unlicense 2. The new EPL-2.0 entry is **elkjs 0.11.1** in Prisma's Studio tooling; its license was inspected. `@visx/vendor` declares MIT and ISC. Preserve vendor notices and review redistribution obligations before deployment packaging; no vendor source is copied into app components or deployed here.

Fraunces and DM Sans official OFL notices are saved in `design/brand/licenses`. Two initially preloaded Latin WOFF2 artifacts measured **36,980 and 36,560 bytes** (**73,540 total**, below 200 KiB); browser tests verify both real fonts load from local app requests, without third-party browser requests. Full real-DB/Storage/publishing verification remains pending.

The owner approved the exact packages in [the working-app plan](plans/2026-11-28-working-app.md) and separately approved their scoped downloads/setup. Runtime install completed with `added 181 packages` and an initially clean audit. Development install completed with `added 146 packages, and audited 725 packages`. No forced peer override, pruning or automatic audit fix was used.

Before Amendment 1, the expanded audit failed with **3 high-severity entries**, all from [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), propagating from `effect@3.20.0` through `@prisma/config@7.10.1` to `prisma@7.10.1`. The config pins Effect exactly. The patched same-major release is **3.22.1**, MIT, **27,163,807 registry unpacked bytes**; the subsequently approved installation/result is recorded above. Metadata showed Effect 4.1.7 and Prisma CLI 8.0.0-rc.36 as latest; neither is approved for installation. npm's forced Prisma 6.12.0 downgrade is not applied.

Work stopped for amendment approval at that point, with 76 unit/lint/type checks passing. The later approved fix and expanded verification are recorded above and in the interim report. The full database/admin/publishing batch remains unfinished. The M1 historical clean audit below applies to its earlier dependency tree, not the later working-app installation.

Checked 2026-11-27 using read-only `npm view` metadata from the npm registry. The owner approved Plan Amendment 1 on 2026-11-28; installation now proceeds with the exact releases below. These are registry-reported package unpacked sizes, not compressed downloads, browser bundle sizes or complete dependency trees.

| Direct package | Exact release | License | Unpacked bytes | Scope / state |
|---|---|---|---:|---|
| next | 16.4.6 | MIT | 192293410 | Runtime; approved pin |
| react | 19.3.1 | MIT | 178663 | Runtime; approved pin |
| react-dom | 19.3.1 | MIT | 8067632 | Runtime; React peer ^19.3.1 |
| zod | 4.6.7 | MIT | 6148944 | Runtime; resolved within approved family |
| server-only | 0.0.1 | MIT | 611 | Runtime; approved pin |
| typescript | 6.0.3 | Apache-2.0 | 24346827 | Development; approved Amendment 1 |
| @types/node | 22.20.7 | MIT | 2439812 | Development; matches runtime major |
| @types/react | 19.3.3 | MIT | 408472 | Development |
| @types/react-dom | 19.3.0 | MIT | 32862 | Development; @types/react peer ^19.3.0 |
| tailwindcss | 4.3.5 | MIT | 787200 | Development; approved pin |
| @tailwindcss/postcss | 4.3.5 | MIT | 101328 | Development; matches Tailwind |
| postcss | 8.5.34 | MIT | 221407 | Development; satisfies Vite dependency ^8.5.33 |
| eslint | 9.39.5 | MIT | 3008896 | Development; compatible stable selection |
| eslint-config-next | 16.4.6 | MIT | 22082 | Development; matches Next |
| prettier | 3.10.1 | MIT | 11442158 | Development |
| eslint-config-prettier | 10.1.9 | MIT | 59099 | Development; ESLint peer >=7 |
| vitest | 5.1.2 | MIT | 2903430 | Development; approved pin |
| vite | 8.4.0 | MIT | 2497515 | Development; required Vitest peer |
| @playwright/test | 1.65.1 | Apache-2.0 | 28542 | Development; browser/core downloads additional |

## Compatibility evidence

- Node 22.18.0 and npm 11.6.1 are installed; no runtime/global tool was changed.
- Next 16.4.6 requires Node >=20.9.0 and accepts React/React DOM ^19; React DOM 19.3.1 requires React ^19.3.1.
- Vitest 5.1.2 requires Node ^22.12.0, ^24 or >=26, with Vite ^6.4, ^7 or ^8. Vite 8.4.0 accepts Node >=22.12.0. The selected runtime satisfies these constraints.
- Next's lint config declares `typescript-eslint@^8.56.0`; observed latest within that family is 8.74.0, supporting TypeScript `>=4.8.4 <6.1.0`. The approved TypeScript 7.0.2 pin therefore fails preflight. Proposed TypeScript 6.0.3 meets the range and its Node requirement is >=14.17.
- Observed `eslint-plugin-react@7.37.5` accepts ESLint ^9.7 but not 10. ESLint 9.39.5 meets that peer range and the Next lint config's >=9 requirement. Its engine accepts the installed runtime.
- TypeScript 7.0.2 metadata was verified (Apache-2.0; 2,497,498 unpacked bytes for its wrapper); that release will not be installed without resolving the peer incompatibility. Plan Amendment 1 explicitly proposes the earlier supported compiler and its larger footprint.

## Installation and local verification — 2026-11-28

- Installation: `added 478 packages, and audited 485 packages in 2m`; no peer overrides or audit fixes were used. All 19 direct dependencies match the exact manifest versions.
- `npm audit --audit-level=high`: **found 0 vulnerabilities**.
- Lockfile: 485 package records including the root; the 484 dependency records have declared licenses. The license inventory is MIT (386), Apache-2.0 (38), LGPL-3.0-or-later (10), Apache-2.0 AND LGPL-3.0-or-later AND MIT (1), Apache-2.0 AND LGPL-3.0-or-later (3), BlueOak-1.0.0 (3), 0BSD (2), ISC (16), Python-2.0 (1), MPL-2.0 (13), CC-BY-4.0 (1), BSD-2-Clause (7), BSD-3-Clause (2), CC0-1.0 (1). This includes platform-optional records, not just installed packages. Preserve vendor notices and review redistribution obligations when packaging for deployment; there is no deployment in M1.
- Local `npm ls --depth=0` reports all selected direct versions. It also labels optional `@emnapi/runtime@1.11.3` and `@img/sharp-wasm32@0.35.5` as extraneous. Both are present in the lockfile; their licenses are MIT and Apache-2.0 AND LGPL-3.0-or-later AND MIT respectively. They are not unapproved direct dependencies. No pruning/deletion was performed.
- Measured installed `node_modules`: **516,527,933 bytes**. This is disk footprint, not browser JavaScript.
- Downloaded browser artifacts: Chromium 1255, Chromium headless shell 1255, Firefox 1572, WebKit 2388, FFmpeg 1013 and Winldd 1007. Their measured combined disk footprint is **1,332,489,890 bytes**, below the approved 3 GiB ceiling.
- Lint, formatting, strict type-check with library declaration checks, production build, 14 unit tests and 24 built-app browser tests pass. The real development smoke and invalid-startup redaction checks also pass. See the M1 report for the actual summaries.
- Installer warning: ESLint 9.39.5 is deprecated/out of support upstream. This exact version was approved because the selected React plugin's peer range does not accept ESLint 10. No advisory was reported by the audit; re-evaluate the toolchain before upgrades/production hardening. No rule or audit was disabled.
- GitHub CI ran after the owner's separate feature-push approval: [run 46072496982](https://github.com/raisul-hasan/GoodyVerse/actions/runs/46072496982) completed successfully for `ac746d63bcbd0f71c9c2ff8d126d8c7c14be2156`. Remote clean install, audit, lint, format, type-check, unit, build and browser checks all passed. No main push, merge or deployment occurred.

## Working-app storage declaration compatibility — 2026-11-29

Importing the exact approved Supabase JS SDK into strict TypeScript 6 source exposed an upstream `PublicKeyCredentialFuture<T>`/DOM WebAuthn `toJSON` declaration conflict in `@supabase/auth-js`. The existing `skipLibCheck=false`, compiler version and security/test checks remain unchanged. No package was changed, patched, overridden or removed for this issue. The private Storage adapter uses standard server-side `fetch` for the provider's existing HTTP object API, retaining the planned interface, project/key boundary and no-overwrite behavior. The SDK stays pinned/installed; the app does not use SDK browser authentication. The exact opaque-key `apikey` approach passed an authenticated read-only bucket metadata check; upload/download workflow smoke remains pending.

Behavior checked against installed `@supabase/storage-js` source and [private downloads](https://supabase.com/docs/guides/storage/serving/downloads), [standard uploads](https://supabase.com/docs/guides/storage/uploads/standard-uploads) and [API keys](https://supabase.com/docs/guides/getting-started/api-keys). The adapter never sends opaque secret keys as user Bearer tokens, follows redirects, returns provider errors or exposes private URLs to browsers.

## CI source pins

**Verified working-app Amendment 3, 2026-11-29:** Owner approved and installed exact development dependency `bun-types@1.4.5` (MIT; registry unpacked size 5,829,987 bytes). Better Auth core 1.7.28 references its optional `bun:sqlite` type even with PostgreSQL; only the official SQLite declaration is mapped. Scoped overrides preserve @types/node 22.20.7 and undici-types 6.21.0. The lockfile adds only the root entry and bun-types record (12 lines). Audit: 0 vulnerabilities. Measured installed dependencies: 847,282,414 bytes, below the 1.5 GiB budget. Strict/isolatedModules/skipLibCheck=false remain enabled; no Bun runtime, SQLite database, local stub or suppression. Lint/format/type-check/build, 148 units and 34 DB tests pass. The separate Windows WebKit cookie-reporting failures leave checkpoint 2 browser verification incomplete.

Verified against the official release/commit pages on 2026-11-28: [checkout v4.2.2](https://github.com/actions/checkout/commit/11bd71901bbe5b1630ceea73d27597364c9af683) and [setup-node v4.4.0](https://github.com/actions/setup-node/commit/49933ea5288caeca8642d1e84afbd3f7d6820020). The workflow uses these immutable SHAs with read-only contents permission and no persisted checkout credential. It activates npm 11.6.1 on the disposable runner to match the approved local package-manager version; the bundled npm in Node 22.18.0 is older. No local global tool was changed.
