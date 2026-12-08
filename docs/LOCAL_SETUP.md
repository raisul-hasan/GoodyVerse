# Local setup — working-app batch in progress

## Isolated catalog release, 2026-12-08

Use `G:/GoodyVerse/.local/catalog-release` on `feat/catalog-launch`. Never run its 50-table client against the root's 55432/58-table database or deploy the unfinished M9 workspace. The release's owned PostgreSQL 18 test cluster is `127.0.0.1:55433`, with `goody_verse_catalog_test` and `goody_verse_catalog_shadow`. Existing databases/owner credentials are preserved; there is no reset command.

After private local inputs and TLS artifacts are prepared under the approved scope:

```powershell
npm run db:setup:test
npm run db:check:test
npm run db:generate
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
```

Build each browser profile with its matching public URL. For the original local-feature suites:

```powershell
$env:APP_ENV='local'
$env:APP_BUILD_TARGET='check'
$env:NEXT_PUBLIC_BASE_URL='https://127.0.0.1:3100'
$env:BETTER_AUTH_URL='https://127.0.0.1:3100'
$env:TEST_STORAGE_MODE='fake'
npm run build
npm run test:e2e
npm run test:commerce
```

The unchanged component suite uses the development server on port 3200. Keep it on the same owned test database with this explicit local profile; production and other origins are rejected. Restore the prior public URL/storage flag afterward:

```powershell
$componentOriginBefore=$env:NEXT_PUBLIC_BASE_URL
$componentStorageBefore=$env:TEST_STORAGE_MODE
try {
  $env:NEXT_PUBLIC_BASE_URL='http://127.0.0.1:3200'
  $env:TEST_STORAGE_MODE='fake'
  npm run test:components
} finally {
  $env:NEXT_PUBLIC_BASE_URL=$componentOriginBefore
  $env:TEST_STORAGE_MODE=$componentStorageBefore
}
```

For the signed-upload catalog profile, in a separate terminal after stopping only the owned test preview:

```powershell
$env:APP_ENV='local'
$env:APP_BUILD_TARGET='catalog-check'
$env:LAUNCH_MODE='catalog'
$env:NEXT_PUBLIC_BASE_URL='https://127.0.0.1:3100'
$env:NEXT_PUBLIC_UPLOAD_TRANSPORT='signed'
$env:BETTER_AUTH_URL='https://127.0.0.1:3100'
$env:TEST_STORAGE_MODE='fake'
$env:CUSTOMER_AUTH_ENABLED='false'
$env:SHOPPING_ENABLED='false'
$env:CHECKOUT_ENABLED='false'
$env:AUTH_EMAIL_MODE='disabled'
npm run build
npm run test:catalog
```

To view that already-built profile, set `TEST_STORAGE_MODE=fake` and `BETTER_AUTH_URL=https://127.0.0.1:3100` in this same local test terminal, then run `npm run preview:https` and open `https://127.0.0.1:3100/shop`. It contains technical fixtures, not merchant inventory. Browser tests create fresh private fixture sign-ins; they do not reset the owner's development administrator. The original root owner's preview remains at `https://127.0.0.1:3000`.

Do not run different profile builds/type generation simultaneously: Next writes one generated `next-env.d.ts`. Each profile otherwise keeps its build cache and strict generated-validator configuration separate. Never stage generated `next-env.d.ts` changes. Fake mode is forbidden in production. Production operators use [CATALOG_DEPLOYMENT.md](CATALOG_DEPLOYMENT.md), never the historical local activation commands below.

Historical development instructions follow below. Admin/catalog/CMS functionality is implemented; the current bounded release is catalog-only and still requires the owner-run production setup/host verification described in CATALOG_DEPLOYMENT.md.

## Current preview

Use the pinned Node 22.18.0/npm 11.6.1 toolchain. Dependencies are installed on the current checkout. From `G:\GoodyVerse`:

```powershell
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open `http://127.0.0.1:3000/` for the preparation screen and `http://127.0.0.1:3000/dev/components` for the development-only control workshop. Its examples do not create merchant records. Try text inputs, tabs, the disclosure and dialog/drawer/sheet; Escape closes overlays and restores focus. The production build rejects the workshop before streaming, with HTTP 404.

No authentication endpoints or password-entry flow is exposed yet. The later implemented admin preview will use local HTTPS and Secure cookies as required by the plan; do not turn this temporary HTTP preview into an insecure login setup.

## Current checks

```powershell
npm run lint
npm run format:check
npm run typecheck
npm run test:unit
npm run check:contrast
npm run build
npm run test:e2e
npm run test:components
npm audit --audit-level=high
```

The component test server uses port 3200; the built-app browser server uses port 3100. Keep their cache targets separate. Next's generated caches live under `.next/preview`, `.next/components` and `.next/check`. Type checking includes the current check-target validator and all authored app/test source; stale development caches are excluded to prevent duplicate generated declarations. Keep strict mode, isolated modules and `skipLibCheck=false`.

The approved fonts are downloaded by the development/build server and served locally to browsers. Font-fetch/build steps need the approved network destinations to be reachable. Do not substitute fallback fonts as a successful brand verification or disable TLS validation. Vitest resolves the real `react-server` conditional export for server-only modules; the application build's browser-import guard remains active.

## Setup handoff recorded 2026-11-28

**Project now created:** `goody-verse-dev`, ID `nsbxedrbzdqikjowbusp`, Singapore, healthy PostgreSQL 17.12. Initial public tables are empty and the security advisor is clear. The owner selected the connected Free organization and the creation quote was zero monthly. Do not create a duplicate project.

**Current private setup:** ignored `.env.local` already exists with app-only secrets generated locally. Keep those values intact. Fill these two existing lines privately in your editor, never in chat:

- `DIRECT_URL`: open [this project's Connect dialog](https://supabase.com/dashboard/project/nsbxedrbzdqikjowbusp?showConnect=true), choose URI and **Session pooler**, port **5432**, and copy the complete connection URI. Replace any password placeholder with this new project's real database password. If unknown, set/reset the password for this project in Database Settings first. Password characters reserved in URLs must be percent-encoded.
- `SUPABASE_SECRET_KEY`: open [Settings → API Keys](https://supabase.com/dashboard/project/nsbxedrbzdqikjowbusp/settings/api-keys/), find **Secret keys**, reveal/copy the `sb_secret_...` key privately and put it after the existing equals sign. If none exists, create a secret key there. Do not substitute the publishable key or a personal access token. [Official API-key guide](https://supabase.com/docs/guides/getting-started/api-keys).

Save the file and tell the agent only that configuration is ready. Do not paste the file or any values into chat. Setup order and current state:

1. Completed: owner selected the connected Free organization `jgnudbpuruzzxppcbdko`; the creation quote was verified as 0 monthly on 2026-11-28. No unrelated paid action is authorized.
2. Completed: `goody-verse-dev` was created in Singapore as `nsbxedrbzdqikjowbusp` and verified healthy on PostgreSQL 17.12. The unrelated existing project stays untouched. Private Storage bucket creation is still pending.
3. Configure separate runtime/migration credentials and private Storage credentials through the approved private environment workflow. Do not paste passwords, secret API keys, 2FA secrets or recovery codes into chat, documentation or command-line arguments. Never print environment-file contents. Only `.env.example` and ignored `.env.local` are approved environment-file targets.
4. Complete/review the Prisma schema and forward migrations, dedicated test database setup and real private Storage adapter/access checks. No staging/production migrations, resets or shared-data cleanup.
5. Establish the first administrator privately using the non-production-only bootstrap and verified authenticator enrollment, then implement/test the guarded browser content-entry workflow. Do not reuse Git identity as an administrator or install a default password.

The detailed scope, exact dependency pins, separate setup approvals and approved Effect override are in [the working-app plan](plans/2026-11-28-working-app.md). Keep the original roadmap's unfinished requirements visible. The full batch has not been reported complete or accepted.

## Current setup — 2026-11-29

The earlier handoff above is historical. The owner has configured `DIRECT_URL` and `SUPABASE_SECRET_KEY`. The dedicated development project has a verified private media bucket and separate `goody_verse_runtime` login; its connection stays only in ignored `.env.local`. Database connections validate the approved public provider CA and hostname. The app never uses the migration login. Three reviewed app migrations are now applied to development/local test; no owner admin or merchant data exists in development yet.

**Storage verification, 2026-12-02:** The existing server adapter successfully uploaded and downloaded a normalized 70-byte technical WebP in this exact private bucket; hashes match. Duplicate overwrite, unauthenticated public/private downloads and unauthenticated upload are denied. One tiny private technical object and ignored `.local/storage-smoke/` evidence are retained; it is not a media-library/product record. No deletion or bucket-policy change was performed. Security advisor remains clear. The owner's bootstrap identity/password are still blank; this storage smoke does not create an administrator or complete owner enrollment. [Official private-bucket access model](https://supabase.com/docs/guides/storage/buckets/fundamentals).

Under approved Amendment 2, installed PostgreSQL 18 tools initialize a separate test instance at `.local/test-postgres/data`, listening only on `127.0.0.1:55432`. It is not a Windows service and does not alter the existing service. Setup/runtime passwords are generated privately. SCRAM, runtime role restrictions, wrong-password rejection and the task ownership marker have passed checks. The private folder permits only the setup identity and verified workspace owner. Do not print its password file, environment values or raw provider diagnostics.

From PowerShell in `G:\GoodyVerse`, start/reuse and verify only this task-owned instance:

```powershell
npm run db:setup:test
npm run db:check:test
```

If Windows refuses a restricted token inside the agent sandbox, the agent must request a scoped tool escalation to start the same verified local instance. Normal owner PowerShell can use the setup entry point. Do not weaken authentication, change the existing service or remove/reinitialize files to work around a startup error. After reboot, rerun setup to start the helper. PostgreSQL 18 local results do not stand in for planned PostgreSQL 17 CI/development checks.

`npm run db:check` verifies the cloud development identity/TLS connection; network-restricted environments require a scoped tool escalation. `npm run db:validate` and `npm run db:generate` validate/generate the client. Generated cluster/client files are ignored; authored source keeps strict checks.

The owner separately approved recreation of **only the disposable local `goody_verse_shadow` application schema** during generation. That fresh test and all three migrations passed. The cloud development database and `goody_verse_test` must not be reset. **21 database integration tests pass**; auth/browser publishing and real object upload/download workflow checks remain pending. `db:setup:test` includes ownership verification and forward migrations; `npm run db:migrate:test` reruns only forward migrations on an already configured instance. It preserves existing fixtures and never resets the database.

The next private input is `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (12–128 characters) in `.env.local`. Save privately and tell the agent only `Admin configured`. Do not infer the administrator from Git identity or paste credentials into chat. No owner account has been created yet.

## Secure-admin preview — checkpoint still under verification

**Current backend update, 2026-12-01:** Catalog draft/publication, transactional stock and private media services/HTTP pass strict checks/build, 156 units, 42 DB tests and 72 browser tests. Admin catalog/media forms, collections, CMS and public browsing remain unfinished. The owned local PostgreSQL setup now uses pg_ctl status and NUL handles to restart safely and exit normally; a separate check verified persistent ownership/SCRAM/runtime restrictions and retained records. Never manually remove PID/data files or reset the database. Browser fixtures use append-only ignored .local/test-media files; no real owner account or cloud image has been created.

The secure-admin checkpoint implements `/sign-in/admin`, private authenticator enrollment/verification, `/admin` and `/admin/audit`. The production build, strict checks, **148 units, 34 DB tests, 54 browser tests and 12 component checks pass**. Owner-approved Amendment 4 exempts only Windows WebKit's reproduced native SameSite comparison; actual cookie headers, all other native flags and full auth flows remain checked, with strict native SameSite on other platforms. A native cross-origin logout attempt is rejected with 403 and no session/assurance change. This does not verify Safari enforcement or unrun Linux CI. Catalog/media/CMS forms remain subsequent checkpoints within the approved batch.

After the checkpoint is verified and private owner inputs are ready, the approved development-only one-time command is `npm run admin:bootstrap`. It refuses test/fake mode, an unapproved project/runtime target or an existing administrator/setup event. It creates only an Argon2id credential, active admin, immutable setup marker and audit record in one transaction. It never prints credential values. Two-factor enrollment is still required before any admin access. Do not run this command as a generic seed or against production.

Local HTTPS uses already installed Git OpenSSL and ignored `.local/tls/localhost.crt` / `localhost.key`, with a 30-day loopback-only certificate. `npm run tls:local` creates/checks these artifacts without changing the Windows trust store; expired/mismatched files stop setup instead of being silently replaced. `npm run dev:https` serves **https://127.0.0.1:3000** using development persistence. The local self-signed certificate may trigger a browser interstitial; the agent does not disable provider TLS validation or install a trusted root. Do not use the plain HTTP backend for admin login. Open **https://127.0.0.1:3000/sign-in/admin**, sign in, scan the private QR with your own authenticator, verify and privately save the ten recovery codes. Do not share the QR, setup key or codes in chat/screenshots. This owner enrollment has not been performed.

Automated browser tests use the built HTTPS preview on port 3100 and only the isolated test database. Each run generates separate ignored app keys, archives them under `.local/test-auth-runs/` and updates the task-verified `.local/test-auth.json` pointer. They never use the owner's credential/factor or cloud merchant data. Traces can include fake test setup material and stay ignored/private. CI source prepares an equivalent short-lived local certificate; this feature's remote CI has not been run.
