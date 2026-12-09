# Manual catalog deployment

This release is for admin-managed products, photos, categories, collections, stock, homepage, menus, settings and pages, with public browsing. Accounts, carts, checkout, payments, coupons, gifts and live messages are closed for this launch. The Next.js frontend and backend run together on Netlify; PostgreSQL and private image storage run on Supabase. No separate backend server is required.

The preparation results and remaining host checks are recorded in [the release report](reports/2026-12-08-catalog-launch.md). The agent has not created production resources, supplied production credentials, pushed Git or deployed. Complete the steps below yourself. Never copy the development database, development credentials or technical test products into production.

## 1. Use the prepared release

In PowerShell:

```powershell
Set-Location G:\GoodyVerse\.local\catalog-release
git branch --show-current
git status --short --branch
```

The branch must be `feat/catalog-launch`. The original `G:\GoodyVerse` workspace holds unfinished M9 changes; do not deploy or stage that workspace. The final report identifies the prepared commit. Keep `.env*`, `.local`, `.next` and `.netlify` out of Git. Only `.env.example` is a public template.

For another computer, clone the repository after you push this release branch, check out that exact branch/commit, use Node 22.18.0/npm 11.6.1, and run `npm ci` then `npm run db:generate`. Private local artifacts do not travel with Git.

## 2. Create your empty hosting targets

Recheck both accounts' current Free limits first. Do not enable paid upgrades, automatic credit purchases or paid domains. Free service can pause when its quota is exhausted; it is not an uptime guarantee.

1. In Supabase, select your intended organization and create a **new** project named `goody-verse-prod`, region **Singapore / ap-southeast-1**, on Free. Use supported PostgreSQL 17 or 18. Save its new database password privately. Do not modify `goody-verse-dev` or the unrelated project. If Free creation is unavailable, stop and review the account limits.
2. Wait for the new project's health checks. Copy its project reference and its **Session pooler** host from the project's Connect dialog. The migration connection is port **5432**, database `postgres`, user `postgres.<NEW_PROJECT_REF>`. Copy the complete URI privately, including the password; do not paste it in chat. The runtime uses the same verified pooler host on **6543** and a separate restricted role.
3. Create an empty Netlify project before connecting Git, so you can record its ID and default HTTPS address first. The pinned CLI supports this owner-operated command:

   ```powershell
   npx --no-install netlify login
   npx --no-install netlify sites:create --name YOUR_AVAILABLE_SITE_NAME --disable-linking
   ```

   Select your verified Free team. Do not use `--with-ci` yet. Choose another available name if needed. This step creates a hosting project; it does not publish the app.

4. In that Netlify project's configuration, copy its **Project/Site ID** UUID and assigned `https://YOUR_NAME.netlify.app` address. Use the final name before continuing; changing it later requires updating the allowlist and rebuilding.
5. Edit `deploy/catalog-target.json`: fill only `siteId`, `appOrigin`, `supabaseProjectId`, `poolerHost`; retain `region` and all seven `migrationHashes`. Use the exact canonical HTTPS origin with **no trailing slash**. Never put a password or API key in this public file. Blank or mismatched targets fail closed.

## 3. Prepare private operator inputs

Download the current database CA certificate from the project's connection/TLS documentation into `.local/tls/supabase-ca.crt`. The previously verified official public CA URL was `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`; confirm it still matches the project's official instructions. Certificate and hostname verification stay enabled.

Create a new operator file with independent generated keys. This command refuses to overwrite an existing file and prints no values:

```powershell
@'
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {randomBytes} from "node:crypto";
import {checkedCatalogTarget} from "./src/config/catalog-release.ts";
const target=checkedCatalogTarget();
let text=readFileSync(".env.example","utf8");
const values={APP_ENV:"production",LAUNCH_MODE:"catalog",NEXT_PUBLIC_BASE_URL:target.appOrigin,BETTER_AUTH_URL:target.appOrigin,NEXT_PUBLIC_UPLOAD_TRANSPORT:"signed",NETLIFY_SITE_ID:target.siteId,SUPABASE_PROJECT_ID:target.supabaseProjectId,SUPABASE_URL:`https://${target.supabaseProjectId}.supabase.co`,DATABASE_CA_CERT_BASE64:readFileSync(".local/tls/supabase-ca.crt").toString("base64")};
for(const name of ["BETTER_AUTH_SECRET","ADMIN_2FA_ENCRYPTION_KEY","RECOVERY_CODE_PEPPER","RATE_LIMIT_PEPPER","HOST_REQUEST_GUARD_KEY","CRON_SECRET","CATALOG_BACKUP_KEY"])values[name]=randomBytes(32).toString("base64");
const runtime=new URL(`postgresql://${target.poolerHost}:6543/postgres`);
runtime.username=`goody_verse_runtime.${target.supabaseProjectId}`;
runtime.password=randomBytes(32).toString("base64url");values.DATABASE_URL=runtime.toString();
for(const [name,value] of Object.entries(values))text=text.replace(new RegExp(`^${name}=.*$`,"m"),()=>`${name}=${value}`);
mkdirSync(".local",{recursive:true});writeFileSync(".local/catalog-production.env",text,{flag:"wx",mode:0o600});
console.log("Private operator template created. Fill the remaining fields in your editor; do not print it.");
'@ | node --import tsx --input-type=module
```

Privately fill these fields in that file:

| Field                      | Value                                                                                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DIRECT_URL`               | New production project's complete Session pooler URI on 5432; privileged `postgres.<ref>` user. Never upload this to Netlify.                            |
| `SUPABASE_SECRET_KEY`      | Secret key from **this new production project**, Settings / API Keys / Secret keys. Never a publishable key, development key or `NEXT_PUBLIC_` variable. |
| `BOOTSTRAP_ADMIN_NAME`     | Your real administrator name. Local operator only.                                                                                                       |
| `BOOTSTRAP_ADMIN_EMAIL`    | Your administrator email. Local operator only.                                                                                                           |
| `BOOTSTRAP_ADMIN_PASSWORD` | A new private password, 12–128 characters. Local operator only.                                                                                          |

Keep all three feature flags false, email disabled, providers sandbox and cleanup false. Do not add `TEST_STORAGE_MODE`. Keep `CATALOG_BACKUP_KEY` separate from the app's six keys, and keep an offline copy of that key away from exported backups. Losing it makes those backups unrecoverable.

Restrict the operator file to your Windows user. Repeat for any private copy you create:

```powershell
$operatorFile = Join-Path (Get-Location) '.local/catalog-production.env'
$operatorAcl = Get-Acl -LiteralPath $operatorFile
$operatorAcl.SetAccessRuleProtection($true, $false)
$operatorUser = [Security.Principal.WindowsIdentity]::GetCurrent().User
$operatorRule = New-Object Security.AccessControl.FileSystemAccessRule($operatorUser, 'FullControl', 'Allow')
$operatorAcl.AddAccessRule($operatorRule)
Set-Acl -LiteralPath $operatorFile -AclObject $operatorAcl
```

## 4. Initialize production yourself

Use a fresh terminal. Replace the public confirmation placeholders below with the exact IDs from the manifest. Commands load only the named private operator file; no secret appears in command arguments or output.

```powershell
node --env-file=.local/catalog-production.env --conditions react-server --import tsx scripts/check-catalog-release.ts
node --env-file=.local/catalog-production.env --conditions react-server --import tsx scripts/setup-catalog-production.ts --confirm-project YOUR_PROJECT_REF --confirm-site YOUR_SITE_UUID
node --env-file=.local/catalog-production.env --conditions react-server --import tsx scripts/migrate-catalog-production.ts --confirm-project YOUR_PROJECT_REF --confirm-site YOUR_SITE_UUID
node --env-file=.local/catalog-production.env --conditions react-server --import tsx scripts/bootstrap-catalog-admin.ts --confirm-project YOUR_PROJECT_REF --confirm-site YOUR_SITE_UUID
```

Setup requires an empty application target and creates only its marked restricted runtime role and two private buckets. Migrations use an ignored canonical LF bundle so Windows and Linux use the same seven reviewed SQL hashes. There must be **50 application tables with RLS**, excluding Prisma history. The runtime cannot create schema/roles or rewrite audit/history. Initial migration refuses a nonempty target; if a command fails, inspect its state privately before retrying. Never reset or clear a database to make a command pass.

Bootstrap creates exactly the first administrator and refuses a second bootstrap. It never resets an account or grants completed 2FA. Remove the three bootstrap values from the private operator file after successful setup. The administrator must enroll an authenticator at first sign-in.

The processed bucket is `goody-verse-media`, private, WebP only, 6,000,000 bytes/object. Quarantine is `goody-verse-quarantine`, private, JPEG/PNG/WebP, 10,000,000 bytes/object. Do not add public Storage policies or expose `goody_verse` to browser/Data API roles.

## 5. Configure Netlify production variables

Before connecting Git, disable automatic Deploy Previews, branch deploys and untrusted fork builds in the intended Netlify project's settings. In its environment settings, set the following values for **Production only**, using the matching operator-file values. Free plans may expose all scopes; paid per-scope settings are not required. Check context restrictions carefully: deploy previews, forks and branch deploys must receive no production credentials. Do not rely on a repository command alone to protect secrets from untrusted builds.

| Variables                                                                                                   | Production value                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ENV`, `LAUNCH_MODE`                                                                                    | `production`, `catalog`                                                                                                                |
| `AWS_LAMBDA_JS_RUNTIME`                                                                                     | `nodejs22.x`, set in the Netlify UI; verify the deployed functions use Node 22                                                            |
| `NEXT_PUBLIC_BASE_URL`, `BETTER_AUTH_URL`                                                                   | Manifest's exact canonical HTTPS origin                                                                                                |
| `NEXT_PUBLIC_UPLOAD_TRANSPORT`                                                                              | `signed`                                                                                                                               |
| `NETLIFY_SITE_ID`, `SUPABASE_PROJECT_ID`, `SUPABASE_URL`                                                    | Manifest IDs and `https://<ref>.supabase.co`                                                                                           |
| `DATABASE_URL`                                                                                              | Generated restricted `goody_verse_runtime.<ref>` URI on 6543                                                                           |
| `DATABASE_CA_CERT_BASE64`                                                                                   | Base64 official database CA                                                                                                            |
| `SUPABASE_STORAGE_BUCKET`, `SUPABASE_QUARANTINE_BUCKET`                                                     | The two exact bucket names above                                                                                                       |
| `SUPABASE_SECRET_KEY`                                                                                       | New production storage secret, server-only                                                                                             |
| Six app security keys                                                                                       | `BETTER_AUTH_SECRET`, `ADMIN_2FA_ENCRYPTION_KEY`, `RECOVERY_CODE_PEPPER`, `RATE_LIMIT_PEPPER`, `HOST_REQUEST_GUARD_KEY`, `CRON_SECRET` |
| `CUSTOMER_AUTH_ENABLED`, `SHOPPING_ENABLED`, `CHECKOUT_ENABLED`                                             | Each `false`                                                                                                                           |
| `AUTH_EMAIL_MODE`                                                                                           | `disabled`                                                                                                                             |
| `PAYMENT_MODE`, `SMS_MODE`, `COURIER_MODE`                                                                  | Each `sandbox`                                                                                                                         |
| `MEDIA_QUARANTINE_CLEANUP_ENABLED`                                                                          | Initially `false`                                                                                                                      |
| `NEXT_TELEMETRY_DISABLED`, `CHECKPOINT_DISABLE`, `PRISMA_HIDE_UPDATE_MESSAGE`, `NETLIFY_TELEMETRY_DISABLED` | Each `1`                                                                                                                               |

Do **not** upload the whole operator file. Never set `DIRECT_URL`, bootstrap inputs, backup key, test URLs, fake storage mode, customer preview secrets or local paths on Netlify. Leave `NODE_ENV` to the build/runtime. `SITE_ID` and `URL` are Netlify's reserved runtime values; do not set them yourself. Build configuration pins Node/npm and the Next adapter. The build command is `npm run build:catalog`, publish directory `.next`; builds never migrate, bootstrap or seed products.

Netlify's runtime override belongs in its UI/API environment settings, not `netlify.toml`. Its eligible default follows the build Node version, with a fallback when that runtime is unavailable. Confirm Node 22 in the deployed function details. Free functions use the provider's default region, which differs from the Singapore database; verify cold sign-in, multi-variant saves, publication and large-image processing on the real host before launch. Do not enable a paid region setting for this Free release. See [Netlify function runtime and region configuration](https://docs.netlify.com/build/functions/configuration/), rechecked 2026-12-09.

## 6. Push and connect the release branch

The prepared source branch was pushed to GitHub at your explicit request on 2026-12-09. It is visible at https://github.com/raisul-hasan/GoodyVerse/tree/feat/catalog-launch. The commands below still apply after you enter and review your real public production target values; push that configuration update before connecting Netlify. GitHub check results must still be reviewed.

After reviewing the prepared commit, commit only your public manifest changes and push the release branch yourself:

```powershell
git add -- deploy/catalog-target.json
git commit -m "chore: configure production catalog target"
git push -u origin feat/catalog-launch
```

Check that GitHub's independent Linux jobs all pass. The agent's Windows results do not prove Linux native/provider behavior. If any job fails, keep the failure and fix it before publication; do not disable a job or increase limits to conceal it.

In the already created Netlify project's continuous deployment settings, connect `raisul-hasan/GoodyVerse` and select `feat/catalog-launch` as the production branch. Confirm the root, pinned build command, publish directory and environment contexts before triggering the first deploy. Do not attach the unfinished root branch. A fresh clone/build should reproduce the lockfile. Review the build log and generated functions; do not accept unsupported middleware/native-addon warnings.

## 7. Check the real hosted app before sharing it

Use the manifest URL in a private browser window and on your phone:

1. `/`, `/shop`, `/search`, `/category` and `/collections` load with honest empty states before products exist. No technical fixtures, invented shop facts or fake sales figures appear.
2. A guest visiting `/admin` reaches `/sign-in/admin`. Complete your password step, authenticator enrollment, and a fresh second-factor sign-in; keep recovery codes privately. Never put recovery codes in screenshots or support messages.
3. Unauthenticated `/api/admin/media/prepare`, `/api/admin/media/complete` and `/api/internal/request-guard` calls fail. A forged Origin or forwarding/IP proof cannot bypass sign-in, 2FA or rate limits. Raw generated function URLs must retain the same protections. Verify these on the host; local proof is not a host guarantee.
4. `/cart`, `/favorites`, `/checkout`, `/account`, public `/sign-in`, customer/order APIs and unavailable admin operations are closed. `/dev/components`, fake staging, private mail/debug paths and production admin signup are unavailable. The private buckets cannot be browsed publicly.
5. Check nonce/CSP/security and private cache headers. Admin uploads may connect only to the exact verified signed-quarantine prefix. No public storage read redirect should bypass publication checks.
6. In `/admin/catalog`, enter and publish a real category and, for books, a real author. In `/admin/products/new`, enter the real product, metadata, description and a priced variant. Upload a real JPEG/PNG/WebP, including a photo larger than 4.5 MB and at most 10 MB. Add alt text. Save, preview, post real stock through Inventory, and publish deliberately.
7. A separate guest sees the product on Shop/search/category/product pages and its real image. Edit and save: the public version must stay unchanged until you publish again. Publish and verify the change immediately without redeploy. Archive a test publication only if you intend to remove it from browsing; do not erase history.
8. Enter your real homepage copy, menus, footer/contact settings, banners, pages and collections through `/admin`. Check 360px, desktop, keyboard, image loading, empty/error states and reduced motion. Charcoal remains the default; the exact Paper & Pine alternate is retained centrally for a later approved client switch.

Keep the initial `noindex` behavior until real content and SEO are separately reviewed. This is a catalog launch, not permission to take orders or advertise online payments.

## 8. Enable narrow cleanup after host verification

Initially the hourly scheduled relay is inert. After verifying the real private upload flow and that the scheduled function has Netlify's **Scheduled** badge, verify direct URL invocation of `/.netlify/functions/media-quarantine-cleanup` is denied by the provider. Scheduled functions cannot be invoked through a public URL; their dashboard **Run now** action is the supported manual check.

Only then set `MEDIA_QUARANTINE_CLEANUP_ENABLED=true` in Production and redeploy to apply it. Run the scheduled function from the dashboard and verify its private signed relay. It can remove at most five DB-owned expired raw keys/run, after the provider's two-hour capability lifetime plus recorded margin and five-minute grace. It retains intent tombstones and audit records. Processed/publication/history objects have no deletion API. If verification fails, keep cleanup false and review it; do not make a generic public cleanup endpoint.

## 9. Back up and verify recovery

Use the private operator file after removing bootstrap inputs:

```powershell
node --env-file=.local/catalog-production.env --conditions react-server --import tsx scripts/backup-catalog.ts --confirm-project YOUR_PROJECT_REF --confirm-site YOUR_SITE_UUID
```

This creates a new encrypted `.gvbackup` under `.local/catalog-backups`, containing a custom PostgreSQL application dump and exact processed image bytes with fingerprints. No plaintext dump is written. Exports are bounded to 256 MiB of encoded payload; if exceeded, the tool fails without publishing a partial backup or removing an older one. Review a larger streaming backup design before exceeding that bound. Keep encrypted copies on another drive and the independent key separately. Also securely preserve the six app keys and configuration separately: the database/image export does not contain environment variables, and existing authenticator secrets require the original encryption key. No automatic retention deletion is performed.

For a recovery drill, use the owned **local** cluster, a local env file containing its test connection and the matching backup key, then:

```powershell
node --env-file=.env.local --conditions react-server --import tsx scripts/restore-catalog-backup.ts --file .local/catalog-backups/YOUR_BACKUP.gvbackup --new-local-database
```

The tool creates a new uniquely named local database and isolated media directory, verifies authentication/fingerprints and 50 RLS tables, and never overwrites an existing target. For a production-data drill, protect the local artifacts as real customer/admin data. Production restore is deliberately not automated: review the exact fresh recovery target, role/Storage recreation, credentials, public origin, backup age and cutover before any hosted recovery.

Optional daily backup registration is yours to perform after a successful manual export/recovery drill. First inspect the dry run:

```powershell
powershell -NoProfile -File scripts/schedule-catalog-backup.ps1
powershell -NoProfile -File scripts/schedule-catalog-backup.ps1 -Register -OperatorEnvFile G:\GoodyVerse\.local\catalog-release\.local\catalog-production.env -ProjectId YOUR_PROJECT_REF -SiteId YOUR_SITE_UUID
```

The agent registers no task. The proposed task runs as your limited current user at 02:00 local PC time, catches up when available, refuses to replace an existing task, and requires this PC to be available with you signed in. Protect its private env file. This is not a managed continuous backup service.

## 10. Roll back safely

Retain the last known-good deployment/commit and seven migration identities. If the first deployment fails, leave it unpublished and fix the source/configuration. If a later deploy fails, use Netlify's reviewed previous deployment; database history and processed media remain. Keep catalog features closed and cleanup false while diagnosing. Do not reset a database, delete history, force-push, downgrade migrations or reset an administrator to make a build pass. Changing targets or secrets requires a coordinated configuration update/rebuild and a fresh smoke check.

## 11. Diagnose a hosted configuration rejection

The approved runtime diagnostic change preserves the exact hosted configuration checks. If one fails in the request proxy, it returns HTTP 503 with a short unavailable message and a fixed reference such as `GV-CFG-07-MISMATCH`. The same reference appears in `X-Goody-Verse-Config-Error` and in the Next.js Middleware Handler log as `[catalog-configuration] GV-CFG-07-MISMATCH`. No actual or expected environment values are returned or logged. The response retains CSP/security headers, noindex and private/no-store caching; it does not call the Node guard or proceed to application data.

The proxy reads a fixed allowlist of application settings through `Netlify.env.get` on Edge and through Node environment values locally. The same snapshot drives validation, the private-upload CSP source and the authenticated Node guard request. Missing hosted keys cannot fall back to stale Node application values. On Edge, provider identity comes exclusively from the required trusted `Netlify.context.site.id` and `Netlify.context.site.url`, as documented in the [Edge request context API](https://docs.netlify.com/build/edge-functions/api/). Application-env or Node-shim fields named `SITE_ID`/`URL` are not the Edge site authority and are not read there. Missing context, wrong site or wrong origin is denied even if those aliases match the configured target. The owner confirmed `GV-URL-HTTP`, then reported that the Edge-only correction allowed the homepage but navigation still failed. The shared validator now handles provider metadata consistently in Edge, Node configuration/auth/database/storage readers, the guard backend, build preflight and scheduled handler. The metadata URL must exactly equal the reviewed HTTP or HTTPS root, with optional root slash. Exact site ID/hostname remain pinned; no credentials, explicit ports (including :80), paths, queries, fragments, whitespace or alternate spelling are accepted. The reader retains raw trusted metadata, without a duplicate Edge transformation. Metadata is never a request destination. Configured public/auth/Supabase URLs, signed internal requests, CSP, sessions/cookies and origin protections remain HTTPS and unchanged. Missing hosted APP_ENV cannot select local mode. A throwing/unavailable host reader produces only `GV-CFG-22-UNAVAILABLE`. No new dashboard key or global environment mutation is needed. The owner still verifies the published runtime manually.

The reference identifies the first failed check. `MISSING` means undefined or empty for a required value (or empty for a present provider value); `MISMATCH` means a value does not exactly equal the approved configuration. `FORBIDDEN` means a prohibited input is present, even if empty. `INVALID` means the reviewed target schema or CA encoding is invalid. CA certificate validation by the separate build preflight remains unchanged. Other exceptions, including earlier general environment-schema failures, retain their existing handling.

A rejected provider URL also shows a fixed `Diagnostic` code in the page and `X-Goody-Verse-Config-Detail` header. The existing `GV-CFG-07-MISMATCH` reference and log record stay unchanged. These categories classify the first structural difference; they never print the actual URL or any of its components, and never permit a rejected configuration:

| Diagnostic | Meaning |
| --- | --- |
| `GV-URL-TYPE` | Provider metadata is not a string |
| `GV-URL-MALFORMED` | Metadata cannot be parsed as an absolute URL |
| `GV-URL-WHITESPACE` | Metadata contains whitespace |
| `GV-URL-CREDENTIALS` | URL contains user information |
| `GV-URL-HOST` | Hostname differs from the approved site |
| `GV-URL-HTTP` | Matching hostname uses HTTP with a disallowed metadata URL shape |
| `GV-URL-SCHEME` | Matching hostname uses another non-HTTPS scheme |
| `GV-URL-PORT` | URL contains an explicit port, including a default port |
| `GV-URL-PATH` | URL has a non-root path |
| `GV-URL-QUERY` | URL contains a query delimiter |
| `GV-URL-FRAGMENT` | URL contains a fragment delimiter |
| `GV-URL-SERIALIZATION` | Another noncanonical spelling differs from the accepted exact strings |

The owner supplied `GV-URL-HTTP`, confirming the metadata scheme category. The shared correction above supports the exact reviewed root metadata form in both Edge and Node without dashboard changes. Do not change configured HTTPS public/auth URLs to HTTP. Unsafe HTTP metadata remains rejected in both runtimes. If another error remains after the corrective commit is deployed, copy only its fixed reference/Diagnostic code. Earlier screenshot-confirmed production commit d5fe7dc still rejected the URL, and 3b528cc fixed only the Edge half; neither proved complete navigation on the host.

| Prefix | Check |
| --- | --- |
| `GV-CFG-00` | Public deployment target schema |
| `GV-CFG-01` | `APP_ENV` |
| `GV-CFG-02` | `LAUNCH_MODE` |
| `GV-CFG-03` | `NEXT_PUBLIC_BASE_URL` |
| `GV-CFG-04` | `BETTER_AUTH_URL` |
| `GV-CFG-05` | Configured `NETLIFY_SITE_ID` |
| `GV-CFG-06` | Trusted Edge context site ID (required), or reserved Node `SITE_ID` when present |
| `GV-CFG-07` | Trusted Edge context site URL (required), or reserved Node `URL` when present |
| `GV-CFG-08` | `SUPABASE_PROJECT_ID` |
| `GV-CFG-09` | `SUPABASE_URL` |
| `GV-CFG-10` | `SUPABASE_STORAGE_BUCKET` |
| `GV-CFG-11` | `SUPABASE_QUARANTINE_BUCKET` |
| `GV-CFG-12` | `NEXT_PUBLIC_UPLOAD_TRANSPORT` |
| `GV-CFG-13` | `CUSTOMER_AUTH_ENABLED` |
| `GV-CFG-14` | `SHOPPING_ENABLED` |
| `GV-CFG-15` | `CHECKOUT_ENABLED` |
| `GV-CFG-16` | `AUTH_EMAIL_MODE` |
| `GV-CFG-17` | `PAYMENT_MODE` |
| `GV-CFG-18` | `SMS_MODE` |
| `GV-CFG-19` | `COURIER_MODE` |
| `GV-CFG-20` | Prohibited `TEST_STORAGE_MODE` presence |
| `GV-CFG-21` | `DATABASE_CA_CERT_BASE64` presence/encoding |
| `GV-CFG-22` | Runtime application environment reader unavailable |

After reviewing a locally verified diagnostic commit, the owner alone may push the reviewed release branch and create a new production deployment. Open the manifest's canonical HTTPS origin and copy only the displayed reference code. Confirm that this is the new commit/deployment before interpreting the code. If the app still shows the old long configuration error without a reference, verify the published commit and retain its middleware error log. If the app now loads, report that observation rather than deliberately corrupting a real production key to test diagnostics. Never change `SITE_ID`/`URL`, remove a validation check, enable a feature or reset credentials to force a pass. Review the identified discrepancy before approving a corrective source or provider configuration change. A diagnostic deployment does not itself fix or prove the cause of the underlying mismatch.

## References checked during preparation

- [Netlify Next.js support](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Function limits](https://docs.netlify.com/build/functions/configuration/), [runtime environment variables](https://docs.netlify.com/build/functions/environment-variables/), [scheduled function invocation rules](https://docs.netlify.com/build/functions/scheduled-functions/)
- [Supabase Prisma/poolers](https://supabase.com/docs/guides/database/prisma), [private signed upload lifetime](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl)
- [Netlify current pricing](https://www.netlify.com/pricing/), [Supabase current pricing](https://supabase.com/pricing)
