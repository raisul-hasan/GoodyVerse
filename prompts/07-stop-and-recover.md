# 07. If an agent did something you did not approve

1. Send: `STOP`
2. Then send:

---

Do not change anything else. Tell me: (a) exactly what you did that was not in the approved plan, (b) every file and command involved, (c) whether any data, database, secret or external service was affected, (d) the safest way to undo it. Write the undo steps as a plan in `docs/plans/` and wait for my `APPROVED` before running anything.

3. Look at the changes yourself with `git status` and `git diff`. If unsure, `git stash` or switch back to `main`; nothing on `main` should have changed because agents may not commit there.
