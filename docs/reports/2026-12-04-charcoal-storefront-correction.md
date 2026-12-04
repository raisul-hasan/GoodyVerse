# Report: Charcoal storefront correction - in progress

**Plan:** docs/plans/2026-12-04-charcoal-storefront-correction.md

**Branch:** feat/charcoal-storefront-correction

**Date:** 2026-12-05 (Asia/Dhaka)

**Status:** Non-theme functional step verified. The correction is not complete or ready for acceptance. Separate theme-token approval is still pending.

## 1. What was done

- Recorded the approved plan and the owner's rejection of the previous visual delivery. Created the correction branch from 944c262; preserved original milestone boundaries.
- Created a feature map for all 11 screenshot references, including actual missing commerce/customer/marketing dependencies.
- Added a real Sale listing and nine-result public pages. The Sale query uses live published active options and the existing sole price function, with consistent price/format/stock filtering and sorting. A cheaper full-price edition cannot falsely become the displayed sale price; inactive/private discounts cannot leak.
- Added backward-compatible homepage eyebrow and secondary-action fields to guarded forms, private preview and public rendering. Old JSON revisions read with empty defaults and remain immutable. New fields publish/audit through existing services.
- No palette/preset/selector files have been changed or created. The pending theme gate does not imply visual completion. Desktop/sidebar/product/footer reconstruction, both presets and final reference comparison remain outstanding.

## 2. Files changed

- Approved correction plan, feature map, this interim report, PROGRESS and DECISIONS.
- Existing catalog schemas/public read service, ProductCard/CatalogResults/filter copy, new `/sale` page and its proxy entrypoint.
- Existing CMS schema/publication/editor/private preview/home renderer.
- Unit, integration and browser fixtures/tests for changed behavior.

## 3. Deviations from the plan

None. Work is limited to approved non-theme parts while the explicitly required separate AGENTS section 1.7 theme approval remains pending. No auth, roles, permissions, money calculation, schema, dependency or resource-policy change.

Apply the design skills within the owner's repository/runtime/file scope: use existing local app and real form-driven fixtures, without new scaffolding, dependencies, generated production artwork or deployment. The final approved report will contain the visual QA comparison instead of creating an unlisted root report file. No design pass is claimed during this functional checkpoint.

## 4. Test results

```text
Strict typecheck: exit 0
Production build: exit 0
Lint: exit 0
Formatting: All matched files use Prettier code style!
Unit: 158 passed / 9 files
Integration: 59 passed / 7 files
Focused browser verification: 6 passed (1.3m) - Chromium desktop, Firefox mobile, WebKit mobile
```

A new exact permission-message assertion initially used incorrect wording. The guard correctly denied the staff account; the assertion now matches the existing exact denial message, and all DB tests pass. No guard/test was bypassed or weakened.

## 5. How the owner can check this checkpoint

After the current compiled preview is refreshed, `/sale` lists only genuine published compare-at reductions. An empty result is legitimate until real products have such prices. In `/admin/content/homepage`, use Section eyebrow, Secondary button label and Secondary button destination; save/private-preview/publish. Saved edits remain private until publication.

This checkpoint does not demonstrate the requested final charcoal design. Do not accept the design based on these functional checks.

## 6. Known issues and shortcuts

The color/token gate remains pending. The earlier working app is not Accepted, and its visual presentation was rejected. Future client changeability remains an approved plan requirement, not implemented yet. Real development merchant records have not been seeded or changed by these tests; technical fixtures use the isolated database/storage. Existing native Windows WebKit SameSite inspection annotation remains exactly scoped; no other test exception is introduced.

## 7. Proposed next step

Receive the separate theme approval, then implement the approved presets and reference-led layout corrections. Complete full browser/visual QA before requesting ACCEPTED. No further milestone or production deployment starts automatically.

## 8. Docs updated

- Correction plan and all-11-reference feature map.
- PROGRESS and DECISIONS preserve the owner rejection, approval boundary and remaining work.
- This is an interim report, not the final acceptance request.
