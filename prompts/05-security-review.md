# 05. Independent review (use a second agent, or a fresh chat, before launch)

---

You are a reviewer, not a builder. **Do not change any code.** Read `AGENTS.md`, `docs/02-business-rules.md`, `docs/08-security-testing-launch.md` and the code in `src/server`, `src/app/api` and `src/app/admin`.

Review for, and report separately with severity (critical, high, medium, low) and exact file and line:
1. **Money:** any place a price, total, discount or delivery fee is computed outside the single pricing function; any float used for money; any value trusted from the browser.
2. **Stock:** any stock change outside a transaction or without an `inventory_movements` row; any race condition that could oversell.
3. **Payments:** any path that marks an order paid without gateway validation of transaction ID, amount and currency; non-idempotent callbacks.
4. **Auth and permissions:** any admin or staff route or action without a server-side role check; missing rate limits; account enumeration; weak session or cookie settings; broken password reset or OTP logic.
5. **Injection and output:** unvalidated input, string-built SQL, unsanitized HTML.
6. **Secrets and privacy:** secrets in code or logs, personal data in logs, missing audit log entries on admin changes.
7. **Uploads and webhooks:** unchecked file types and sizes; unverified webhook sources.
8. **Tests:** important logic with no test.
Finish with: a ranked fix list, and what you could not verify. Then stop and wait for me.

Pay particular attention to the 2026-11-23 admin-first requirements: product/media/stock/CMS publishing is admin-only (staff cannot bypass), private drafts are not exposed, upload-signing and object-storage policy cannot be abused, cache invalidation does not expose unpublished data, and safe admin bootstrap requires 2FA. See `docs/11-admin-cms-and-media.md`.
