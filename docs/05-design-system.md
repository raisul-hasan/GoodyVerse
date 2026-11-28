# 05. Design system — Goody Verse / Paper & Pine (selected starter direction)

**Status: OWNER-REQUESTED STARTER DIRECTION, CLIENT-CHANGEABLE.** The owner asked the agent kit to choose a suitable minimal palette and matching typography now. Build using this preset unless the owner approves a replacement. It is deliberately easy to change later for the client. The 11 dark desktop screenshots are references for information hierarchy, **not** color, final typography, imagery or mobile layout. See `docs/12-visual-direction-and-motion.md`.

## 1. Brand personality

**Implementation status, 2026-11-28:** The working-app batch has implemented the exact central starter tokens/fonts and an initial responsive shell/control workshop. Thirty-five actual token contrast pairs and initial three-browser 360px/desktop/reduced-motion/font checks pass. The complete M2 component list and database-driven storefront remain unfinished; this is partial coverage, not milestone acceptance. See the [interim report](reports/2026-11-28-working-app.md).

A warm, modern independent bookshop: paper, ink, quiet shelves, careful craftsmanship. Premium without looking expensive or old-fashioned; welcoming to readers and stationery shoppers. **Editorial minimalism**: generous whitespace, beautifully photographed covers, understated rules, restrained contrast and small moments of delight. Do not imitate a generic fashion shop or use large blocks of dark gray. One light theme by default; dark mode is not a v1 requirement unless the client approves it later.

## 2. Brand tokens — single theme source

Implement in **`src/styles/tokens.css`**, referenced by Tailwind semantic utilities. Never scatter hex values, font names, radii, spacing or animation constants throughout components. Implement `src/config/brand.ts` for business-visible label/tagline and safe global branding; define font imports **once** in `src/config/fonts.ts` (or an equivalent root-level font module). Client revisions require editing the theme token values and font module only, plus an approval-gated plan. Add a contrast-validation script and design-system playground.

### Starter colors

| Semantic CSS variable | Value | Application |
|---|---|---|
| `--color-bg` | `#F8F7F2` | warm paper page background |
| `--color-bg-section` | `#F0EEE6` | alternate section, subtle hero |
| `--color-surface` | `#FFFFFF` | cards, inputs and admin panels |
| `--color-surface-raised` | `#F3F4EE` | soft elevated/selected surface |
| `--color-border` | `#D1D7CD` | separators, quiet outlines; not a text color |
| `--color-text` | `#1E2923` | headings, core UI, body |
| `--color-text-muted` | `#526258` | descriptions, labels, meta text |
| `--color-accent` | `#245340` | forest-green primary actions and links |
| `--color-accent-hover` | `#1B4333` | darker action hover |
| `--color-accent-contrast` | `#FFFFFF` | text on primary actions |
| `--color-accent-soft` | `#E1EBE4` | subtle green selected chips (dark text) |
| `--color-sale` | `#914630` | warm terracotta sale notices, sparse |
| `--color-success` | `#266443` | success text on light surface |
| `--color-warning` | `#8D5A15` | warning text on light surface |
| `--color-danger` | `#A12F38` | destructive/error text on light surface |
| `--color-overlay` | `rgb(16 27 20 / 55%)` | modal backdrop only |

**Verified example contrast ratios:** primary text on page 14.02:1; muted text on page 6.03:1; muted on alternate section 5.57:1; white on primary button 8.80:1. These are for the pairs stated, **not** a blanket guarantee for every combination. Test every actual foreground/background pair (WCAG AA 4.5:1 normal text, 3:1 large text; UI component boundaries/focus states 3:1 where applicable). Do not use pale sage for body text or rely on low-contrast borders as text.

### Typefaces (chosen now)

- **Display: Fraunces (variable serif)** — literary, distinctive, readable. H1/H2, collection titles, short editorial pull quotes. Prefer moderate optical sizing and weight 500–600; avoid overusing italics.
- **Body/UI: DM Sans (variable sans serif)** — contemporary and clear for navigation, filters, forms, admin, descriptions and prices; use weights 400/500/600/700.
- Load via `next/font/google` **once**, self-hosted by Next.js build; assign CSS font variables (`--font-display` and `--font-body`) to semantic typography styles. Define fallback serif and system-ui stacks. Use `font-display: swap` equivalent and sensible subsets/weights.
- Use `font-variant-numeric: tabular-nums` for prices, counts, stock and tables.
- Suggested sizes: 14px meta, 16px body, 18px emphasis; fluid headings via `clamp()` (mobile H1 around 32–38px, desktop around 56–64px). Body line-height 1.55–1.7; heading 1.12–1.25. Avoid tiny gray text.
- To change the client palette/fonts, **do not rewrite pages**; update the central token/font module, run contrast and visual tests, and obtain approval for design-token changes. A future admin-facing theme editor is optional, not assumed as a requirement.

### Layout and shape

- Mobile-first **360px**, then 640, 768, 1024 and 1280px. Main container maximum 1240px; side padding 16px mobile, 24px tablet, 32px desktop. No horizontal overflow.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96px. Editorial section spacing: roughly 56–96px, adjusted responsively.
- Radius: 6px inputs/buttons, 10–12px card/media, 999px pills. Borders 1px, exceptionally soft shadows, no heavy glassmorphism or gradients everywhere.
- Product photography is the star: book covers 2:3; stationery 1:1 or 4:5 where suitable; no colorized placeholders on production.
- Header: lightweight light-paper background, subtle bottom rule, restrained active-state underline, mobile drawer; quiet footer in `--color-bg-section` with correct business details from admin settings.

## 3. Components to build once (M2)

Button (primary/outline/ghost/destructive), IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, QuantityStepper, SearchInput, Badge, Price, ProductCard, RatingStars, Breadcrumbs, Pagination, Tabs, Accordion, Dialog, Drawer, BottomSheet, Dropdown, Toast, Skeleton, EmptyState, ErrorState, Spinner, Countdown, OrderTimeline, AdminDataTable, FormField, FileUpload/MediaPicker, ImageWithFallback, Header, MobileMenu, Footer, CartDrawer, ContentSection. Each component needs hover, focus-visible, active, disabled, loading, errors when applicable; readable feedback and keyboard use. Maintain a development-only `/dev/components` showcase; unavailable in production.

## 4. Page direction

- **Home:** small announcement bar if active; slim editorial hero with Fraunces headline, warm paper, one well-composed book/stationery visual; featured categories; new arrivals; collections; useful brand story; trusted reviews if real; newsletter. Content and order from admin CMS.
- **Shop/product:** calm white/cream background, generous cover spacing, clear price and stock, simple filters, readable variant selector, prominent green Add to Cart. Avoid overpowering badges and excessive card hover behavior.
- **Category/collections:** blend understated typography and admin-uploaded photography. Use a responsive tile layout (not the existing gray letter circles).
- **Cart/checkout:** confidence-building layout, clear progress, no animation that distracts from totals or inputs; display pricing from server.
- **Account:** quieter utility layout using same brand tokens.
- **Admin:** functional, high-density, keyboard-accessible and consistent. Same typography and palette, but prioritize tables, form readability, validation and state over storefront decoration.

## 5. Mobile and accessibility

- Two product columns at 360px **only when card readability allows**; otherwise use one. Responsive 3/4 desktop; bottom-sheet filters; sticky product purchase bar without covering content.
- 44x44px minimum practical touch targets. Forms with labels, correct input modes, field-level errors, visible focus, clear empty/loading/offline/error states and stable layout.
- Modals restore focus; Escape closes non-critical dialogs; skip-to-content link; live announcements for cart updates; images have meaningful alt, decorative images empty alt.
- Honor OS reduced-motion preference everywhere. **No autoplay background video, scroll-jacking, perpetual floating books, or constantly flipping countdown digits.**

## 6. Motion system — intentional, not everywhere

Use lightweight CSS for hover/focus; Motion (Framer Motion) only when it materially improves comprehension. Prefer `transform` and `opacity`, avoid layout thrashing; exceptions for native expanded/collapsed accessibility behavior must not break usability. Reuse durations `--motion-fast:120ms`, `--motion-base:200ms`, `--motion-slow:320ms`, `--ease-out:cubic-bezier(0.22,1,0.36,1)`. Read `docs/12-visual-direction-and-motion.md` for the complete interaction matrix.

**Priority effects:** hero enter-once reveal; discreet product-card hover on hover-capable devices; cart addition feedback; drawer and modal entrances; filter transition; save-to-favorites feedback; checkout success acknowledgment. Avoid per-item scroll animations on every grid, auto-triggered flying objects, auto-number-rolling, dancing logos, flashy timers and slowing checkout. No essential information may be revealed *only* by animation.

- Reduced motion: remove parallax, translating entrances, scaling and staged sequences; use instantaneous state changes or a simple low-motion opacity swap when appropriate.
- Loading: stable skeleton geometry and accessible labels; do not rely on incessant shimmer.
- Animate at most a few elements at once, cancel off-screen work; benchmark on a low-end Android on slow data; prevent cumulative layout shift.

## 7. Brand consistency checklist

- [ ] Starter palette and fonts selected above; owner may replace them for the client under an approved plan
- [ ] Central tokens/font imports are the only source of brand styling; no scattered hex/font names
- [ ] Contrast validated on every theme pair and interaction state
- [ ] Mobile-first responsive pages and admin forms
- [ ] Product/category/homepage images managed by admin; no production mock data
- [ ] Motion purposeful, optional, reduced-motion safe and never blocks purchase
- [ ] Screenshot references used for content hierarchy, not dark styling
