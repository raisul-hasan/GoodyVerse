# 02. How to reply (for you, the owner)

| You want to... | Reply with |
|---|---|
| Let the agent do the plan it showed you | `APPROVED` |
| Approve with small changes | `APPROVED WITH CHANGES: use X instead of Y, skip Z` |
| Say the plan is wrong | Explain what to change in plain words. The agent must rewrite the plan and ask again. |
| Confirm the finished work is good | `ACCEPTED` |
| Say the finished work needs fixes | Describe what you saw. The agent writes a small fix plan and waits for `APPROVED`. |
| Stop everything immediately | `STOP` |
| Move to the next task | After `ACCEPTED`, say: `Next: <task or milestone>` |

Things that are deliberately **not** enough: "ok", "go ahead", "yes", "sure", a thumbs-up. The agent is told to ask again.

## What to check before you reply APPROVED
- Does the plan do only what I asked, and nothing extra?
- Does it list every file and every new package?
- Does it touch money, stock, login, permissions, the database or live services? If yes, read it slowly.
- Does it say how I can check the result?
- Is there a way back if it goes wrong (rollback)?
- Does it ask me about anything I have not decided yet?

## What to check before you reply ACCEPTED
- Did you follow the "how to check it by hand" steps yourself, on your phone too?
- Did the agent show real test results (not "should pass")?
- Is `docs/PROGRESS.md` updated?
- Is the code committed on a branch (not directly on `main`)?
