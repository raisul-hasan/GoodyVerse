# Plan: <short title>

**Date:** YYYY-MM-DD
**Milestone:** M?
**Branch:** feat/<slug>
**Status:** DRAFT (waiting for owner approval)

## 1. Goal
(One or two sentences, in plain language.)

## 2. Scope
**In scope:**
-

**Out of scope (will NOT be done):**
-

## 3. Files
**Create:**
-
**Change:**
-
**Delete:** (none unless approved)
-

## 4. Database changes
(Tables, columns, indexes, constraints, migration names. "None" if none. Say which environment each migration will run on.)

## 5. Dependencies
| Package | Why | License | Size |
|---|---|---|---|
| (none) | | | |

## 6. Commands that will be run
-

## 7. Environment variables and secrets needed
(Names only, never values.)

## 8. External services touched
(Sandbox or live? Sending anything to real people? "None" if none.)

## 9. Risks and how they are handled
-

## 10. Test plan
- Unit:
- Integration:
- End-to-end:
- Manual checks for the owner:

## 11. Acceptance criteria
- [ ]

## 12. Rollback
(How to undo this if it goes wrong.)

## 13. Open questions and assumptions
-

## 14. Owner decision
- [ ] APPROVED   - [ ] APPROVED WITH CHANGES: ____   - [ ] REJECTED

## 15. Admin-first content and visual impact (required for relevant tasks)
- Does this change a catalog/CMS/media **creation, draft, preview, publish or revalidation** workflow? Which admin routes and public routes are connected?
- What exact **admin-only** authorization, 2FA, role-negative and audit checks will be tested?
- Does any media file go to object storage with a DB media reference? Are draft assets private and cleanup rules safe?
- Does this require a design-token/font change (separate explicit approval)? Is reduced-motion and mobile checked?
- Can owner accomplish this change using the admin UI without SQL/CSV/deployment once implemented?
