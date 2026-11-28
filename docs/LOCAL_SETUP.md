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
