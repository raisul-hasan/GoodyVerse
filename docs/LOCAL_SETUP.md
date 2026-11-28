# Local setup — working-app batch in progress

The frontend foundation and isolated security helpers are implemented. Database-backed admin/product/CMS routes are **not ready yet**. This is not a production shop and cannot accept orders.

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

## Next required setup

1. Owner selects the Supabase organization. The connected organization `jgnudbpuruzzxppcbdko` is Free and the provider quoted 0 monthly for project creation on 2026-11-28. This is a quote, not a created project or a guarantee that unrelated paid actions are authorized.
2. Create only the approved zero-cost `goody-verse-dev` project in Singapore after that choice. Verify project health, identity, version and access settings. Leave the unrelated existing project untouched.
3. Configure separate runtime/migration credentials and private Storage credentials through the approved private environment workflow. Do not paste passwords, secret API keys, 2FA secrets or recovery codes into chat, documentation or command-line arguments. Never print environment-file contents. Only `.env.example` and ignored `.env.local` are approved environment-file targets.
4. Complete/review the Prisma schema and forward migrations, dedicated test database setup and real private Storage adapter/access checks. No staging/production migrations, resets or shared-data cleanup.
5. Establish the first administrator privately using the non-production-only bootstrap and verified authenticator enrollment, then implement/test the guarded browser content-entry workflow. Do not reuse Git identity as an administrator or install a default password.

The detailed scope, exact dependency pins, separate setup approvals and approved Effect override are in [the working-app plan](plans/2026-11-28-working-app.md). Keep the original roadmap's unfinished requirements visible. The full batch has not been reported complete or accepted.
