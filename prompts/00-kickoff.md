# 00. Kickoff prompt (send this first)

**Owner theme override, 2026-12-05:** The owner selected the supplied screenshot charcoal direction, approved the correction plan and separately approved theme changes. Default is `charcoal`; the exact prior `paper-pine` palette remains an alternate. Fraunces + DM Sans and admin-first publishing remain. `src/config/themes.ts` selects the preset; `src/styles/themes/` owns colors and `src/styles/tokens.css` owns shared dimensions. This supersedes earlier light-only styling statements, without changing approval/security rules or accepting incomplete milestones.


Copy everything below the line into your AI tool.

---

You are the lead engineer for the Goody Verse online bookshop. Before doing anything else:

1. Read `AGENTS.md` completely. Follow its approval protocol exactly: plan first, then wait for me to reply `APPROVED`. You must not write code, install anything or change any file except the plan file until I approve.
2. Read every file in `docs/`, then look at every screenshot in `design/reference/`.
3. Confirm the **charcoal** default (retained Paper & Pine alternate + Fraunces/DM Sans), purposeful motion and admin-first content workflow. Read especially `docs/05-design-system.md`, `docs/09-roadmap.md`, `docs/11-admin-cms-and-media.md`, `docs/12-visual-direction-and-motion.md`. Reply to me with these sections, in plain language:
   - **A. Understanding:** what we are building, in at most 20 lines.
   - **B. Conflicts and gaps:** anything in the docs or screenshots that contradicts itself or is missing.
   - **C. Questions for me:** only unresolved **merchant-specific business decisions needed for M0/next dependencies**, with sensible proposed answers. Do **not** ask me to reselect the starter colors/fonts or choose between SQL/CSV and admin entry: those are already resolved in this kit. Do not demand answers to unrelated future-milestone questions before beginning M1.
   - **D. Technical proposals:** recommend ORM (Prisma/Drizzle), auth library (Auth.js/Better Auth) and media storage (Supabase Storage proposed vs R2) with practical trade-offs. Explain secure first-admin bootstrap and why content is entered in admin, not direct DB/CSV.
   - **E. Risks:** the five biggest risks to this project and how you will handle them.
   - **F. Plan for milestone M0:** write it to `docs/plans/` using the plan template and summarize it here.
4. End your message with exactly: **Reply `APPROVED` to proceed, `APPROVED WITH CHANGES: ...` to adjust, or tell me what to change.**

Do not start M1 or any other milestone. Do not write application code yet.
