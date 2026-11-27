# DECISIONS (a dated log; agents and the owner add to it, nothing is deleted)

| Date | Decision | Why | Decided by |
|---|---|---|---|
| (date) | Stack: Next.js + TypeScript + Tailwind + PostgreSQL | See docs/03-architecture.md | Owner |

| 2026-11-23 | **Starter visual theme: Paper & Pine** (warm paper/forest-green/charcoal), **Fraunces** headings and **DM Sans** UI, centralized for future client changes; single light theme by default | Owner requested an appropriate minimal bookshop aesthetic, not a final client brand lock | Owner request / assistant starter selection |
| 2026-11-23 | **Admin-first catalog/CMS**: only administrator can create/edit/publish catalog, media, homepage, category, collection, page and merchandising data; persisted DB + object storage; public pages read published records | Owner explicitly requested adding items and all site information through admin, not manually filling the DB/CSV | Owner |
| 2026-11-23 | Motion is restrained and purposeful (feedback, transitions, accessibility), not forced everywhere | Owner requested compelling, attractive design with necessary motion | Owner request / design direction |
| 2026-11-23 | Roadmap reordered to deliver admin catalog/media/CMS before storefront; optional CSV is secondary; actual business terms still require owner confirmation | Ensure a working admin-to-public path before real product entry | Kit revision |

| 2026-11-23 | M0: Project foundation documented — business values, technical choices (Prisma ORM, Better Auth, Supabase Storage), environment variables, and plan file created | Owner onboarding and milestone start | Assistant |
