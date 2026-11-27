# 12. Visual direction, client customization and purposeful motion

This supplements `docs/05-design-system.md`; that document is the **canonical source** for exact colors, fonts and tokens. This file explains how to apply the theme creatively without bloating the interface.

## A. Selected aesthetic: “Paper & Pine”

Picture an independent literary shop: a warm ivory paper canvas, crisp charcoal ink, forest-green actions, tiny terracotta sale accents, generous margins and well-lit book covers. Visually distinctive, calm and polished. Elegant **Fraunces** headings paired with functional **DM Sans** UI. Support both books and stationery with honest imagery — never obscure the product behind animation.

**Do:** editorial large typography, varied but consistent composition, subtle card surfaces, real cover photography, 1-pixel dividers, big readable buttons, intentional white space, meaningful product details, quiet selected states, soft focus outlines.

**Don't:** retain screenshot charcoal theme, scatter gradients, add neon or gold everywhere, create hover-only buying paths, animate every scroll card, add auto-playing video, show deceptive timers or fake social proof.

## B. Page visual recipes

- **Header:** paper background, forest-green active indicators, small wordmark, search and cart clearly visible; sticky only if measured to help navigation.
- **Hero:** 2-column on wide screens, stacked on mobile, literary headline and calm photographic composition; a single purposeful entry sequence.
- **Section headings:** Fraunces bold-medium with optional small uppercase DM Sans eyebrow; keep subheading short.
- **Product grid:** dominant covers, consistent crop strategy, short title/author lines and strong legible prices; sale badge terracotta; hover image barely scales on pointer devices.
- **Collections/categories:** admin-supplied photography with consistent card treatment and descriptive captions; categories should remain usable without images.
- **Cart/checkout:** visually simplified: no unnecessary scroll animations, prices and total prominent, shipping steps clear, reassurance only if accurate.
- **Admin:** clean green accent, minimal decoration, dense tables, obvious Create/Edit/Draft/Publish actions; evidence-based validation and confirmation before public changes.

## C. Motion hierarchy (only when it helps)

| Trigger | Recommended motion | Duration | Reduced-motion behavior | Value to customer |
|---|---|---|---|---|
| Initial hero first view | headline and image opacity + 8px rise once | 240–320ms | no travel; appear immediately | guides attention |
| Product card hover on pointer | 2px lift and very subtle image zoom up to 1.02 | 150–200ms | no scale | discoverability |
| Add to cart | button state changes to Added + cart count update; optional tiny icon pop | 120–200ms | instant text/state | confirms action |
| Favorite | heart fill and slight scale | 150ms | instant state | confirms saved item |
| Cart/menu/filter drawer | opacity and horizontal/vertical translate | 200–260ms | instant open | spatial relationship |
| Filters change | results fade lightly on response, no fake reorder | 120–180ms | instant results | communicates data update |
| Accordion/tab | focus-safe reveal, no forced scrolling | <=200ms | instant | keeps context |
| Form error | clear inline message and focus placement, **no shake** | none | same | accessibility |
| Checkout success | single gentle checkmark fade/scale once | 250ms | instant | completion |
| Order timeline update | newly confirmed state highlights once | 150ms | instant | status clarity |
| Sale countdown | accurate plain digits, **no flip every second** | none | same | readability |
| Admin saving/publishing | explicit spinner then saved/published status and toast | only as needed | same | trust |

Motion is never a substitute for text feedback or keyboard focus. Avoid page-transition effects that delay navigation or mask slow loading. Stagger only a small hero group; do **not** stagger 20 product cards while scrolling. No continuous decorative motion by default.

## D. Technical constraints

- CSS for simple transitions; import Motion selectively for complex interactions. No motion package everywhere merely because it is installed.
- Use `prefers-reduced-motion` from the operating system. Ensure keyboard and touch get all capabilities without hover.
- Composite animations (`transform`/`opacity`) where possible; avoid main-thread heavy blur, box-shadow, layout animations, long scroll reveal observers, and unbounded animation lists.
- Transitions should not shift layout (reserve space for prices, covers, checkout content). Do not delay or disable checkout buttons while a decorative animation plays.
- Test 360px phone, 768px tablet, 1280px desktop, low-power Android on slow connection. Measure speed and accessibility before approving polish.

## E. Changing the branding for the client later

1. Client specifies new primary/neutral palette and desired type personality, or asks for an options presentation. Owner approves one preset.
2. Agent drafts a **design-token change plan**. Include before/after values, exact token and font modules touched, contrast matrix, font loading impact, screenshots for mobile/desktop and rollback. Obtain `APPROVED` (design-token changes always require explicit approval).
3. Change **`src/styles/tokens.css`** and the centralized font definition (`src/config/fonts.ts` or agreed equivalent). No scattered class-level hex replacements. Keep semantic token names fixed.
4. Test 4.5:1/3:1 contrast, errors/success/sale badges, buttons, focus, checkout, admin tables, dark photos on light surfaces and CLS/font loads.
5. Present a preview and comparison to owner; wait for `ACCEPTED`. Previous theme remains restorable by Git.

An admin-operated **theme editor** is intentionally not required in v1, because the owner requested an easy way to change brand colors and fonts during development. It may be added later via a separate approved plan; never introduce open-ended client-selected CSS or unsanitized font URLs.

## F. Acceptance

- [ ] Home/Shop/Product/Category/Cart/Checkout feel like one coherent literary brand
- [ ] All data-driven imagery and sections can be changed via the admin CMS
- [ ] Palette and fonts can be switched centrally without page-by-page edits
- [ ] No continuous motion distracts from reading or buying
- [ ] Reduced-motion mode removes translations/scales; keyboard path remains complete
- [ ] Real mobile and desktop visual review passed, with measurable performance
