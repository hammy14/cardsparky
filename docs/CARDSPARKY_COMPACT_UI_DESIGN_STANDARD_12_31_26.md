# CardSparky Task #2843 — Compact UI Design Standard

**Project 148 · Task 2843 · 12/31/26**  
**Status:** source audit and design proposal only  
**Scope:** React/Vite frontend under `src/`  
**Change boundary:** this document is the only repository artifact created. No application code, CSS, database, tracker, build, or deployment files were changed.

---

## 1. Decision

CardSparky should use one component system with two intentional density contexts:

1. **Customer context:** calm, readable, and touch-friendly. Customer dashboards, Learn Hub, marketplace, onboarding, checkout, and ordinary forms default to comfortable spacing and 36px controls on precise pointers. Controls become at least 44px on touch/mobile.
2. **Workbench context:** compact and scan-efficient. Admin Research and other high-volume editing surfaces default to 32px controls and compact table rows on precise pointers. They keep 12–14px functional text, strong grouping, sticky context, and 44px touch targets when the input device is coarse.

Density follows the task, not only the user's role. `IndividualCards` and eBay Inventory are customer-facing workbenches; they may use the workbench components but should default to **comfortable** for customers. Admin Research defaults to **compact**. A saved user density choice overrides the default.

The standard preserves the CardSparky identity:

- Keep the canonical logo geometry and fixed fills in `src/components/CardSparkyLogo.jsx:1-24`.
- Keep brand navy `#1b2a6b`, hover navy `#141f52`, and accent amber `#f59e0b` from `src/styles/global.css:13-23`.
- Keep Plus Jakarta Sans for headings and Inter for interface/body text (`src/styles/global.css:1,137-145,168-171`).
- Use navy, rather than amber with white text, for primary actions. Amber remains the signature highlight and promotional accent, with dark foreground text when used as a fill.

This is a consolidation, not a redesign of the logo or palette.

---

## 2. Audit method and limits

The audit used static searches and direct source review. Counts are source occurrences, not runtime instances. Conditional branches, loops, repeated class strings, comments, imports, tests, and dead code can make runtime counts differ. CSS measurements include all 79 source stylesheets whether a feature is visible in a particular session.

No browser was launched and no rendered dimensions were measured. Target sizes, wrapping, focus behavior, contrast in composited states, and screenshot differences remain implementation-time validation items.

### 2.1 Reproduction contract

All searches start at `src/`. The following rules define the reported units so a future rerun can compare like with like:

- **Files and lines:** JavaScript totals include files ending in `.js` or `.jsx`; stylesheet totals include `.css`. File paths come from `find`. Line totals are `wc -l` newline records over those files, not a language parser's logical-line count. This produces 347 JS/JSX files and 86,866 lines, plus 79 CSS files and 33,410 lines.
- **JSX elements and attributes:** element counts search `.jsx` files only, case-sensitively, for literal opening tags matching `<button\b`, `<input\b`, `<select\b`, `<textarea\b`, `<label\b`, `<form\b`, or `<table\b`. They do not count wrapper components such as `<Button>`. `htmlFor=`, `role="dialog"`, and `aria-modal` are separate literal source searches. A file reach is the number of distinct `.jsx` paths with at least one match.
- **Inline styles and class tokens:** `style={{` is an exact case-sensitive string in `.jsx`. Button-token counts are raw `.jsx` source matches with class-token boundaries `(?<![A-Za-z0-9_-])TOKEN(?![A-Za-z0-9_-])`; they are not parsed JSX class lists and can include non-rendered source. Each match is one occurrence, even when several tokens appear on one element.
- **Selector blocks and lexemes:** an exact base-selector block is one line-anchored CSS rule opener matching `(?m)^\s*\.btn\s*\{` or `(?m)^\s*\.form-group\s*\{`. This block unit excludes selector lists, pseudo-classes, compounds, and modifiers such as `.btn:hover` and `.btn--primary`. File reach separately deduplicates matching `.css` paths. The broader vocabulary count extracts `\.[A-Za-z_][A-Za-z0-9_-]*` from `.css`, then deduplicates case-sensitively; it is a lexical approximation rather than a parsed selector AST.
- **CSS literals:** custom-property use counts each case-sensitive `.css` match of `var\(--[A-Za-z0-9_-]+`. Hex counts use case-insensitive `#[0-9a-f]{3,8}\b` in `.css` and `.jsx`; distinct CSS values are lowercased before deduplication. In `.css`, focus counts exact `:focus-visible` strings, outline resets match case-insensitive `outline\s*:\s*(?:none|0)\b`, transitions match case-insensitive `transition\s*:\s*all\b`, and reduced motion counts case-insensitive `prefers-reduced-motion` strings. Each source match is one occurrence, not a computed-style or runtime measurement.
- **Media queries and breakpoints:** a media block is a literal `@media` occurrence in `.css`. Width conditions are only literal `min-width: Npx` or `max-width: Npx` features inside the text between `@media` and its opening `{`. In regex terms, each media prelude is scanned case-insensitively with `\b(?:min|max)-width\s*:\s*([0-9]+)px\b`. Each matching feature is one condition; integer pixel values are deduplicated for the distinct-value count. This excludes ordinary `min-width`/`max-width` declarations, non-pixel units, and range syntax.
- **Modal candidate inventory:** a case-insensitive raw content search for `modal` in `.jsx` returns 26 distinct files. This intentionally noisy candidate set includes a test, consumers/importers, and comment-only or naming mentions; it does not claim 26 modal implementations or rendered dialogs. No curated 21-file count is used. The five literal `role="dialog"` and three literal `aria-modal` occurrences are independent semantic counts.

### 2.2 Measured inventory

| Area | Current source measurement | Reach |
|---|---:|---:|
| JavaScript/JSX | 347 files, 86,866 newline records | whole frontend and services |
| CSS | 79 files, 33,410 newline records | whole frontend |
| `<button>` | 767 occurrences | 159 JSX files |
| `<input>` | 334 occurrences | 74 JSX files |
| `<select>` / `<textarea>` | 85 / 20 occurrences | 45 / 15 JSX files |
| `<label>` | 334 occurrences | 65 JSX files; only 37 literal `htmlFor=` occurrences |
| `<form>` | 26 occurrences | 22 JSX files |
| `<table>` | 62 occurrences | 43 JSX files |
| exact `style={{` | 2,104 occurrences | 128 JSX files |
| CSS custom-property use | 6,651 `var(--...)` occurrences | strong token adoption mixed with local CSS |
| raw color literals | 1,179 CSS hex occurrences; 252 JSX hex occurrences | 197 distinct case-normalized CSS hex values |
| media queries | 103 literal `@media` blocks | 65 CSS files |
| width breakpoints | 97 literal pixel width conditions; 13 distinct values | 66 conditions use 768px |
| exact `.btn` base-selector blocks | 33 blocks | 25 CSS files |
| exact `.form-group` base-selector blocks | 14 blocks | 14 CSS files |
| dialog semantics | 5 literal `role="dialog"`; 3 literal `aria-modal` | raw `modal` search reaches 26 noisy JSX candidates |
| focus/motion | 15 `:focus-visible`; 47 outline resets; 201 `transition: all`; 1 reduced-motion block | broad interaction surface |

The stylesheet vocabulary contains about 2,531 unique class-like selector lexemes under the method above. Only 16 are BEM-style modifiers/elements using `--` or `__`; examples include `.btn--primary`, `.kpi-card--hero`, and `.opp-table--compact`. Most selectors use unscoped kebab-case. This is why generic names such as `.btn` and `.form-group` collide.

### 2.3 Existing strengths to keep

- The root spacing, type, color, radius, and shadow tokens are a useful base (`src/styles/global.css:3-74`).
- Light/dark semantic remapping already exists (`src/styles/global.css:94-133`).
- The shell includes a skip link and a main-content target (`src/components/MainLayout.jsx:68-71,114-122`).
- The shared table has sticky headers, tabular numbers, density variants, and an overflow wrapper (`src/styles/global.css:173-174,520-575`).
- `IndividualCards` already renders a dedicated mobile list rather than forcing its desktop grid onto a phone (`src/pages/mycards/IndividualCards.jsx:1107-1146`).
- A semantic button direction already exists in `.btn` plus BEM modifiers (`src/styles/global.css:1729-1758`). The migration stopped before replacing legacy and feature-local systems.
- The global reduced-motion rule correctly collapses animation durations (`src/styles/mobile.css:644-651`), although its location and coverage should become part of the core layer.

---

## 3. Source findings

### 3.1 Buttons and action hierarchy

The source contains 767 button elements, but no shared React `Button` or `IconButton` primitive. Literal class-token occurrences show the incomplete migration:

| Token | Source occurrences | Current meaning |
|---|---:|---|
| `btn-cancel` | 73 | cancel, clear, refresh, export, import, map, sort, navigation |
| `btn-save` | 57 | save, search, apply, import, create, and other primary actions |
| `btn-primary` | 73 | feature-local primary style |
| `btn-secondary` | 61 | feature-local secondary style |
| `btn--primary` | 11 | new semantic BEM variant |
| `btn--secondary` | 14 | new semantic BEM variant |
| `btn--ghost` | 7 | new semantic BEM variant |
| `btn--danger` | 0 | defined but not adopted |
| `btn--sm` | 32 | new size modifier |

These are token occurrences, not unique rendered controls. They still demonstrate that legacy and local systems dominate the new one.

Concrete conflicts:

- Legacy `.btn-save` uses amber with white text and custom lift/shadow behavior (`src/styles/global.css:668-680`). The newer primary uses accessible brand navy (`src/styles/global.css:1745-1746`).
- The exact base selector `.btn` opens 33 rule blocks across 25 CSS files. eBay Inventory alone gives it 10×16px padding and then defines local blue, gray, cyan, and red variants (`src/components/ebay/InventoryManager.css:27-90`). Import order can therefore alter a generic button outside its intended feature.
- Set Finder locally forces 30px-high actions and overrides semantic state inline (`src/pages/research/SetFinder.jsx:435-467`).
- Individual Cards uses 26–28px controls and `minHeight: 0` inline (`src/pages/mycards/IndividualCards.jsx:1030-1056`), while globally imported `mobile.css` applies at least 44×44px and 16px text to all buttons and links at every viewport (`src/styles/mobile.css:35-44`; import order at `src/main.jsx:6-7`).
- Icon controls vary from 28px circles to padding-only targets (`src/styles/global.css:488-494,646-653,857-863`).

**Conclusion:** semantic intent, size, and interaction state must be independent component props. A class named after the current label, such as `save`, `cancel`, or `refresh`, cannot be the style API.

### 3.2 Spacing and density

The root 4/8/12/16/24/32/48 scale is sound (`src/styles/global.css:3-11`), but implementation mixes it with many raw values. Common declarations include 20px, 10px, 12px, 15px, 30px, 0.5rem, 0.75rem, and 1rem alongside `--sp-*`. The current source also references undefined `--sp-5`.

Three density mechanisms overlap:

1. Shared `.table-density-compact|comfortable|spacious` rules (`src/styles/global.css:572-575`).
2. A `DensityToggle` whose choices rely on icon glyphs plus `title`, without a labeled group, `aria-pressed`, or radio semantics (`src/components/DensityToggle.jsx:1-18`).
3. Per-screen inline dimensions, including 26px, 28px, and 30px controls in Individual Cards and Set Finder.

`IndividualCards` also needs an extra-specific `!important` override to counter the density rules (`src/styles/global.css:577-584`). This indicates that density is being applied as competing declarations rather than inherited component tokens.

### 3.3 Typography

The core type scale is coherent but frequently bypassed:

- Core tokens span 11px to 28px (`src/styles/global.css:47-59`).
- CSS contains at least 60 distinct literal/tokenized `font-size` values. The most frequent literals are 0.9rem, 14px, 1.1rem, 1rem, 0.85rem, 1.8rem, and 1.5rem.
- Table headers use 10px uppercase text (`src/styles/global.css:56-59,524`), below the proposed 11px workbench minimum.
- The mobile stylesheet changes body text from 14px to 15px at 768px and 16px at 992px and independently changes heading sizes (`src/styles/mobile.css:60-88,533-585`). This competes with the root typography rather than adapting a shared scale.
- Inline workbench text falls to 0.72rem, about 11.5px (`src/pages/mycards/IndividualCards.jsx:1035-1056`).

### 3.4 Tables

The shared `.opp-table` is the strongest starting point, but table systems remain fragmented:

- The shared table uses 24px horizontal cell padding by default and offers three densities (`src/styles/global.css:520-575`).
- Set Finder uses `.opp-table--compact` plus a custom two-row record layout (`src/pages/research/SetFinder.jsx:524-621`; rules at `src/styles/global.css:535-545`).
- Individual Cards adds sticky columns, inline widths, density, selection, column resizing, custom mobile cards, and a 65vh viewport (`src/pages/mycards/IndividualCards.jsx:1104-1166`).
- eBay Inventory has an unrelated table with 12×16px cells and hard-coded colors (`src/components/ebay/InventoryManager.css:151-218`) and merely tightens padding on mobile (`src/components/ebay/InventoryManager.css:418-458`).
- The shared mobile fallback forces `.opp-table` to at least 600px twice (`src/styles/global.css:1080-1101,1299-1314`).

Admin data editing should stay table-like on desktop. Customer tables should present only decision-relevant columns by default and use a deliberate mobile list/card alternative when horizontal comparison is not essential.

### 3.5 Cards and surfaces

Card-like classes are numerous and unrelated: `info-card`, `summary-card`, `stat-card`, `tip-card`, `overview-card`, `metric-card`, `home-card`, `kpi-card`, `resource-card`, and many feature-prefixed variants. Examples range from the shared KPI (`src/styles/global.css:396-429`) to home cards (`src/styles/global.css:830-855`) and eBay stat cards (`src/components/ebay/InventoryManager.css:328-356`).

The main inconsistencies are:

- different padding and radius systems;
- hover lift on cards that are not always interactive;
- shadows used as default borders in some features and as hover emphasis in others;
- status color encoded in whole-card fills without common contrast pairs;
- headings and metadata with local type sizes.

### 3.6 Forms

There are 334 inputs, 85 selects, 20 textareas, and 26 forms. There is no shared field primitive. Generic `.form-group` is defined in 14 stylesheets, including checkout, shipping, alerts, eBay managers, and investment pages.

Static source finds 334 `<label>` occurrences but only 37 literal `htmlFor=` attributes. This does **not** mean only 37 labels are associated; labels that wrap their controls are valid. It does identify a review boundary. Confirmed unassociated adjacent labels exist in Set Finder filters (`src/pages/research/SetFinder.jsx:483-515`) and eBay Inventory's create form (`src/components/ebay/InventoryManager.jsx:341-428`).

No literal `aria-invalid=` or `aria-describedby=` usage was found. Feedback Form shows a better label/id pattern for title and comment (`src/components/FeedbackForm.jsx:174-200`), but its top-level error is not linked to invalid fields (`src/components/FeedbackForm.jsx:122-147`).

Current controls also differ in border width, radius, focus treatment, height, and error placement. The shared modal fields remove the outline and only change border color (`src/styles/global.css:660-667`).

### 3.7 Modals, drawers, and menus

A case-insensitive raw content search for `modal` reaches 26 JSX files. That reproducible candidate set intentionally retains search noise such as a test, consumers/importers, and comment-only or naming mentions; it is not a count of 26 implementations. Within the source, only five literal dialogs declare `role="dialog"`, and only three literal occurrences declare `aria-modal`. Reviewed implementations include:

- shared `.modal` CSS with a 440px width and animation (`src/styles/global.css:655-667`);
- Search Modal with a local 600px shell and an undefined `--shadow-xl` token (`src/components/AddCards/SearchModal.css:1-25`);
- Card Pricing Modal with dialog semantics and Escape handling but a fully inline shell (`src/components/CardPricingModal.jsx:48-95`);
- Duplicate Warning Modal with neither dialog semantics nor an accessible name on its close icon (`src/components/AddCards/DuplicateWarningModal.jsx:21-33`);
- My Cards Import Modal with an inline overlay and no dialog semantics (`src/components/MyCardsImportModal.jsx:112-126`).

No reviewed local modal provides a reusable focus trap, initial focus contract, or focus return contract. Overlay click-to-close is implemented inconsistently. Z-index values are local.

### 3.8 Responsive behavior

The 97 width conditions use 13 pixel values: 480, 520, 560, 640, 768, 900, 992, 1000, 1024, 1100, 1199, 1200, and 1400. Sixty-six use 768px; eleven use 1024px. The concentration suggests a de facto system, but one-off values prevent predictable behavior.

The breakpoint custom properties in `src/styles/mobile.css:4-19` are documentation only. Native CSS custom properties cannot be used in ordinary `@media` conditions, and the project has no custom-media processor configured in `package.json`. The actual media rules repeat literals (`src/styles/mobile.css:533-616`).

At 768px the shell turns the accordion sidebar into a horizontally scrolling row (`src/styles/global.css:1080-1090`) rather than a dedicated mobile navigation model. At the same breakpoint shared tables become 600px overflow regions (`src/styles/global.css:1099-1101`). Individual Cards has a better explicit mobile list (`src/pages/mycards/IndividualCards.jsx:1110-1144`).

### 3.9 Tokens, raw values, and inline styles

Token use is substantial: 6,651 `var(--...)` occurrences. The problem is incomplete governance:

- 2,104 exact `style={{` occurrences across 128 JSX files bypass reusable states, media queries, pseudo-classes, and reduced-motion handling.
- The largest sources are Individual Cards (116 style attributes by line), Home Page (113), Add Cards (105), Card Details Drawer (73), and Set Finder (71).
- CSS has 197 distinct hard-coded hex values. eBay Inventory alone uses a separate blue/gray system (`src/components/ebay/InventoryManager.css:13-20,46-89,130-178`).
- Ten used custom properties have no source definition: `--bg-hover`, `--bg-soft`, `--bg-tertiary`, `--blue-dark`, `--blue-light`, `--gray-300`, `--red-dark`, `--shadow-xl`, `--sp-5`, and `--toast-duration`. Some call sites supply fallbacks; others do not. Search Modal's `--shadow-xl` does not (`src/components/AddCards/SearchModal.css:15-24`).
- Compatibility aliases document earlier token drift (`src/styles/global.css:76-91`).

Inline styles should remain legal only for values that are truly data-derived, such as measured column width or chart coordinates. They should pass values through CSS custom properties instead of specifying full visual recipes.

### 3.10 Accessibility

**Positive baseline**

- Skip link, landmark structure, `aria-current`, and nav labels exist in the shell (`src/components/MainLayout.jsx:11-23,68-122`).
- The global focus rule covers inputs, selects, textareas, and button keyboard focus (`src/styles/global.css:764-769`).
- Individual Cards gives its mobile row action icons accessible labels (`src/pages/mycards/IndividualCards.jsx:1136-1140`).

**Required corrections**

- Light-theme `--text-muted` resolves to `#94a3b8`; it is used for 10px table headers and other small text (`src/styles/global.css:40-45,56-59,69-74,524`). Prior source-based contrast calculation is about 2.56:1 on white, below WCAG AA for normal text and UI boundaries.
- Legacy `.btn-save` is white on amber `#f59e0b`, about 2.15:1 (`src/styles/global.css:671-677`). Brand navy with white is about 13.21:1 and should become the primary action.
- The focus ring uses amber (`src/styles/global.css:764-769`). Amber on white is below the 3:1 non-text contrast target; use a dedicated focus color in light mode while preserving amber as an inner accent if desired.
- Forty-seven outline resets and only 15 `:focus-visible` selectors indicate inconsistent replacement strategies. Shared table filters only change border color after removing the outline (`src/styles/global.css:496-502`).
- Global mobile targets are 44px, but multiple workbench inline styles explicitly set 26–30px. The standard must distinguish visual control size from minimum touch hit area.
- Search results are clickable `<div>` elements (`src/components/AddCards/SearchModal.jsx:77-88`) despite implementing arrow/Enter handling on the overlay. A listbox/option or button pattern would expose semantics.
- Dialog semantics and focus management are inconsistent, as described in §3.7.
- The one reduced-motion block is good (`src/styles/mobile.css:644-651`), but 201 `transition: all` declarations and animations such as page slide, shimmer, modal scale, and hover lift need the same central policy (`src/styles/global.css:748-777`).
- The canonical logo SVG has no internal title (`src/components/CardSparkyLogo.jsx:6-25`). In the top bar it sits next to visible “CardSparky” text (`src/App.jsx:128-133`) and should be marked decorative there. If used without adjacent brand text, the component should accept an accessible label.

---

## 4. The compact UI standard

### 4.1 Context and density contract

Use one root context and one density attribute:

```html
<div data-ui-context="customer" data-ui-density="comfortable">…</div>
<div data-ui-context="workbench" data-ui-density="compact">…</div>
```

| Contract | Customer | Workbench |
|---|---|---|
| Default body text | 15px / 1.55 | 14px / 1.4 |
| Default control | `md`, 36px | `sm`, 32px |
| Default table row | comfortable, 44px target | compact, 32px visual row |
| Section gap | 24px | 16px |
| Card padding | 16–20px | 12–16px |
| Information priority | guidance and next action | throughput and comparison |
| Primary actions | one per section | one per toolbar/action group |
| Coarse pointer/mobile | CardSparky product target: all interactive controls and icon targets ≥44×44px | same; density must not shrink touch targets |

`data-ui-density` changes component tokens, not arbitrary descendants. It must not reduce prose size, focus-ring width, icon hit area on touch, or modal safety spacing.

### 4.2 Proposed token layer

The names below are the target API. Keep existing `--brand`, `--accent`, and other aliases during migration, then retire aliases only when usage reaches zero.

```css
:root {
  /* Frozen brand values */
  --cs-brand: #1b2a6b;
  --cs-brand-hover: #141f52;
  --cs-accent: #f59e0b;
  --cs-on-brand: #ffffff;
  --cs-on-accent: #18181b;

  /* Surfaces and text */
  --cs-bg: #f8fafc;
  --cs-surface: #ffffff;
  --cs-surface-subtle: #f1f5f9;
  --cs-text: #18181b;
  --cs-text-muted: #5b6472;
  --cs-border: #d7dee8;
  --cs-border-strong: #94a3b8;
  --cs-focus: var(--cs-brand);

  /* Status pairs: tint is not the text color */
  --cs-success-text: #047857;
  --cs-success-bg: #ecfdf5;
  --cs-warning-text: #92400e;
  --cs-warning-bg: #fffbeb;
  --cs-danger-text: #b91c1c;
  --cs-danger-bg: #fef2f2;
  --cs-info-text: #1b2a6b;
  --cs-info-bg: #eef2ff;

  /* 4px spacing grid, including the currently missing 20px step */
  --cs-space-0: 0;
  --cs-space-1: 4px;
  --cs-space-2: 8px;
  --cs-space-3: 12px;
  --cs-space-4: 16px;
  --cs-space-5: 20px;
  --cs-space-6: 24px;
  --cs-space-8: 32px;
  --cs-space-10: 40px;
  --cs-space-12: 48px;

  /* Type */
  --cs-font-ui: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
  --cs-font-heading: 'Plus Jakarta Sans', var(--cs-font-ui);
  --cs-font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --cs-text-xs: 11px;
  --cs-text-sm: 12px;
  --cs-text-md: 14px;
  --cs-text-body: 15px;
  --cs-text-lg: 16px;
  --cs-text-xl: 20px;
  --cs-text-2xl: 24px;
  --cs-text-3xl: 30px;

  /* Shape and elevation */
  --cs-radius-sm: 6px;
  --cs-radius-md: 8px;
  --cs-radius-lg: 12px;
  --cs-radius-pill: 999px;
  --cs-shadow-sm: 0 1px 3px rgb(15 23 42 / 8%);
  --cs-shadow-md: 0 8px 24px rgb(15 23 42 / 12%);
  --cs-shadow-overlay: 0 20px 60px rgb(0 0 0 / 28%);

  /* Component dimensions */
  --cs-control-xs: 28px;
  --cs-control-sm: 32px;
  --cs-control-md: 36px;
  --cs-control-lg: 44px;
  --cs-touch-target: 44px;
  --cs-table-row-compact: 32px;
  --cs-table-row-comfortable: 44px;
  --cs-table-row-spacious: 52px;

  /* Layering */
  --cs-z-sticky: 20;
  --cs-z-menu: 100;
  --cs-z-overlay: 500;
  --cs-z-toast: 600;
}
```

Dark mode remaps surface, text, border, focus, and status pairs without changing the logo or brand navy/amber. Existing dark values at `src/styles/global.css:94-133` are the starting point.

Use `@layer reset, tokens, base, components, utilities, legacy;` so temporary legacy selectors cannot silently override components.

### 4.3 Typography

| Style | Customer | Workbench | Use |
|---|---:|---:|---|
| Display | 30/36, 800 | 24/30, 800 | rare hero only |
| Page title | 24/30, 800 | 20/26, 750 | one `h1` per view |
| Section title | 20/26, 700 | 16/22, 700 | cards, table sections |
| Subheading | 16/22, 700 | 14/20, 700 | field groups |
| Body | 15/23, 400 | 14/20, 400 | default content |
| Label/control | 13/18, 600 | 12/16, 600 | labels, buttons |
| Metadata | 12/17, 500 | 11/15, 500 | timestamps, badges |
| Table header | 12/16, 700 | 11/14, 700 | uppercase optional |
| Numeric data | 14/20 tabular | 12–13/18 tabular | prices, counts, IDs |

Rules:

- Headings remain Plus Jakarta Sans; UI and body remain Inter.
- Do not use text below 11px. Do not use 11px for instructions, errors, or required information.
- Use JetBrains Mono only for identifiers, card numbers where alignment helps, import previews, and machine-like data.
- Use `font-variant-numeric: tabular-nums` for currencies, quantities, percentages, dates, and KPIs.
- Do not make muted text lower contrast to create hierarchy. Use size, weight, spacing, and placement first.

### 4.4 Spacing and layout

- All component spacing must use the 4px token grid.
- Customer page inset: 24–32px desktop, 16px mobile.
- Workbench inset: 16–24px desktop, 12–16px mobile.
- Customer section gap: 24px; workbench section gap: 16px.
- Toolbar gap: 8px; field grid gap: 12px; card grid gap: 16px.
- Maximum readable prose width: 72ch. Do not constrain data tables to prose width.
- A visual group gets one boundary: border, background, or spacing. Do not combine a strong border, shadow, and tinted background unless it is an overlay or critical state.
- Use flex/grid `gap`; avoid child margins for component internals.

### 4.5 Buttons

#### Variants

| Variant | Appearance | Use | Do not use |
|---|---|---|---|
| `primary` | brand navy fill, white text | the section's main commit/create/apply action | every action in a toolbar |
| `secondary` | surface fill, standard border, normal text | cancel, back, supporting action | tab selection |
| `ghost` | transparent, no resting border | low-emphasis toolbar action | destructive actions without confirmation |
| `danger` | danger text/border; filled only for final destructive confirmation | delete, revoke, void | ordinary validation errors |
| `accent` | amber fill, dark text | rare promotional/upgrade CTA | save/submit default |
| `inverse` | translucent/white treatment | controls on navy hero surfaces | normal light surfaces |

Loading, selected, disabled, and destructive are states, not additional visual brands. “Success” is feedback after an action, not normally a persistent button variant.

#### Sizes

| Size | Height | Text | Horizontal padding | Icon-only square | Use |
|---|---:|---:|---:|---:|---|
| `xs` | 28px | 11px | 8px | 28px | desktop table micro-actions only |
| `sm` | 32px | 12px | 10px | 32px | workbench toolbars and rows |
| `md` | 36px | 13px | 14px | 36px | customer default and forms |
| `lg` | 44px | 14px | 18px | 44px | prominent/mobile actions |

Rules:

- Default customer size is `md`; default workbench size is `sm`.
- On `pointer: coarse` or below 768px, CardSparky's product target is at least 44×44px for interactive hit targets. An `xs` or `sm` visual glyph may sit inside a 44px button; do not use negative spacing to fake the target. This product target is stricter than the WCAG 2.2 SC 2.5.8 compliance floor described in §4.13.
- Every icon-only button requires a nonempty accessible `label`. `title` is optional supplemental help, not the accessible name.
- Decorative icons use `aria-hidden="true"`; loading buttons expose `aria-busy="true"` and retain stable width.
- Buttons use `type="button"` unless they intentionally submit a form.
- One primary action per action group. Destructive actions sit apart from the primary path.
- Focus uses a 2px `--cs-focus` outline plus 2px offset. Never rely on color fill alone for pressed/selected state.

### 4.6 Tabs, segmented controls, and toggles

Tabs and actions must look different. The existing `.segmented` direction (`src/styles/global.css:1760-1769`) is the starting point.

- **Tabs** change the displayed panel. Use `role="tablist"`, `role="tab"`, `aria-selected`, roving focus, and connected tab panels.
- **Segmented controls** change a value or view mode. Use a radio group for mutually exclusive choices or buttons with `aria-pressed` for independent toggles.
- **Buttons** perform an action. “Apply,” “Export,” and “Delete” never use the selected-tab treatment.
- The density control is a labeled radio group with Compact, Comfortable, and Spacious accessible names. Icons may supplement, not replace, names.

### 4.7 Forms

A field consists of label, control, optional help, and optional error:

- Customer field control: 36px desktop, 44px mobile.
- Workbench field control: 32px desktop, 44px on coarse pointers.
- Label: 12–13px, weight 600, normal case. Required state appears in text or accessible annotation, not color alone.
- Help and errors: at least 12px. Error text uses `--cs-danger-text`; tinted background is optional.
- Every control gets an `id` and a programmatic label. Use `htmlFor`, wrapping label, `aria-label`, or `aria-labelledby` as appropriate.
- Help/error IDs feed `aria-describedby`; invalid controls set `aria-invalid="true"`.
- Do not use placeholders as labels.
- Keep validation next to the affected field and provide a focusable error summary for multi-field submit failures.
- Preserve user input after an error. Disable submit only while a request is actually in flight or when a reason is visible.
- Inputs use a 1px resting border and 2px focus outline. Focus must not shift layout.
- Numeric fields are right-aligned only when they are table-like values; ordinary form fields remain left-aligned.

### 4.8 Cards

Use one `Card` component with `padding`, `tone`, and `interactive` options.

| Context | Padding | Radius | Elevation |
|---|---:|---:|---|
| Customer default | 16–20px | 12px | border + optional small shadow |
| Workbench panel | 12–16px | 8px | border, normally no shadow |
| KPI | 12–16px | 8–12px | border; tabular value |
| Interactive card | same as context | same | hover/focus border or shadow |

- Only interactive cards lift or change border on hover.
- Interactive cards must be links/buttons or contain an explicit primary link. Do not put `onClick` on a neutral `<div>`.
- One card should not contain multiple unrelated primary actions.
- KPI labels use accessible muted text; values use tabular numbers.
- Status uses a small badge/stripe and text, not an entire saturated card.

### 4.9 Tables and data grids

`DataTable` is the standard shell. It owns the toolbar, density, scroll region, loading/empty/error states, sticky header, pagination, and responsive mode.

#### Density

| Density | Visual row | Cell padding | Text | Default |
|---|---:|---:|---:|---|
| Compact | 32px min | 4px 8px | 12–13px | admin workbench |
| Comfortable | 44px min | 8px 12px | 13–14px | customer table |
| Spacious | 52px min | 12px 16px | 14px | optional accessibility preference |

- Header height is at least the row height; header text is 11–12px and passes 4.5:1.
- Text columns align left. Numeric columns align right. Status is centered only when compact and labeled. Actions align right.
- Use tabular numbers and fixed currency precision.
- Sort buttons expose `aria-sort`; selection exposes a visible selected state and announced count.
- Editable cells show an affordance before hover and provide save/error state without losing focus.
- Keep one key column sticky only when needed. Do not freeze enough columns to leave an unusable viewport.
- The overflow wrapper receives an accessible name and keyboard focus only when overflow exists.
- Density preference persists per user and table family. Admin defaults compact; customer defaults comfortable.

#### Mobile modes

Each table declares one of these modes:

1. `stack`: customer records become labeled list/cards. Use when row reading matters more than cross-row comparison. Individual Cards is the reference direction (`src/pages/mycards/IndividualCards.jsx:1110-1144`).
2. `scroll`: preserve a comparison table in an explicitly labeled horizontal region. Keep the key column and actions discoverable.
3. `priority`: hide nonessential columns behind a details expander. Column priority is explicit, never based on `nth-child` alone.

Admin editing grids normally use `scroll` or `priority`; converting many editable cells into tall cards can reduce throughput. On mobile, consider a row details/edit sheet rather than rendering every editor inline.

### 4.10 Modals, drawers, menus, and popovers

Use one portal-based `Dialog` primitive.

| Size | Max width | Use |
|---|---:|---|
| `xs` | 360px | confirmation |
| `sm` | 480px | short form |
| `md` | 640px | search/import/details |
| `lg` | 960px | complex review/workflow |

Dialog rules:

- `role="dialog"`, `aria-modal="true"`, and an accessible title are mandatory.
- Focus moves to the first meaningful control or the dialog container, remains trapped, and returns to the opener.
- Escape closes unless a destructive/in-flight operation makes closing unsafe. If unsafe, explain why.
- Backdrop close is allowed only for non-destructive dialogs and uses the same close path.
- Header, scrollable body, and footer use consistent 16–24px spacing. The body is capped at `min(80dvh, available space)`.
- Close is an `IconButton` with label “Close.”
- Mobile dialogs at ≤480px become a bottom sheet for short tasks or a full-height dialog for complex tasks. Use `100dvh`, safe-area padding, and a sticky footer.
- Menus use menu behavior only when they implement menu keyboard semantics. Otherwise use a popover containing ordinary buttons/links.
- Z-index comes from the layer tokens; local values such as 1,000, 2,000, and 5,000 are prohibited.

### 4.11 Responsive standard

Use four mobile-first cutovers:

| Name | Width | Intent |
|---|---:|---|
| base | 0–479px | phone |
| `sm` | 480px | large phone/small split layouts |
| `md` | 768px | tablet, shell/navigation change |
| `lg` | 1024px | desktop workbench |
| `xl` | 1280px | wide data layout |

Use the literal values in CSS media queries. Mirror them in one JavaScript `BREAKPOINTS` export for `matchMedia`. CSS variables may document these values but cannot drive native media queries.

Prefer container queries for reusable card and toolbar internals after browser support is confirmed. A component should react to its available width rather than assuming the viewport equals its container.

#### Mobile rules

- Replace the flattened horizontal sidebar with one deliberate mobile navigation pattern: drawer or bottom navigation plus “More.” Keep `NAV_AREAS` hierarchy.
- Page inset is 16px; workbench inset may be 12px. Avoid double-padding from `.page-transition` and page components.
- Primary form actions may become full width; secondary actions remain grouped below or beside when space permits.
- Toolbars wrap into named groups. Overflow low-priority actions into a “More actions” popover rather than creating several rows of tiny buttons.
- Inputs use at least 16px text on iOS to avoid zoom, without changing the whole desktop typography scale.
- CardSparky's mobile/coarse-pointer product target is 44×44px for interactive hit areas. Checkboxes/radios may have smaller visible marks inside 44×44px labels. Any documented product-policy exception must still be evaluated separately against the WCAG 2.2 SC 2.5.8 floor in §4.13.
- Customer cards become one column. Admin metric cards may use two columns only if values do not truncate.
- No page-level horizontal scroll. Only explicit data/table regions may scroll horizontally.
- Dialogs respect safe-area insets and visible virtual-keyboard space.
- Hover-only actions must remain visible or have a persistent menu trigger.

### 4.12 Focus, contrast, motion, and semantics

- Normal text contrast: at least 4.5:1. Large text: at least 3:1. Component boundaries, state indicators, and focus indicators: at least 3:1 against adjacent colors.
- Change light `--text-muted` to an accessible value such as proposed `#5b6472`; retain the already stronger dark-theme mapping after verification.
- Primary action is navy/white. Amber fill uses dark text. Status tokens use separate text and tint values.
- Apply one `:focus-visible` baseline to links, buttons, inputs, selects, textareas, summary elements, and custom widgets. Component rules may enhance it but not remove it.
- Do not use `outline: none` unless the same rule provides an equal or stronger visible replacement.
- Pressed, selected, error, success, and disabled states need more than color: text, icon, border, or shape must also change.
- Global reduced-motion policy disables nonessential translation, scale, shimmer, count-up, and progress animations. Essential state changes may use opacity with near-zero duration.
- Replace `transition: all` with named properties.
- Use native elements first. Clickable cards become links/buttons; search results become options/buttons; tabs and dialogs implement their complete keyboard patterns.
- Announce asynchronous results and save status with restrained `aria-live` regions. Avoid announcing every keystroke in dense editors.

### 4.13 Standards basis and target-size distinction

The accessibility requirements in this proposal use the following primary sources, all accessed **2026-12-31**:

- WCAG 2.2 SC 1.4.3, Contrast (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- WCAG 2.2 SC 1.4.4, Resize Text: https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html
- WCAG 2.2 SC 1.4.11, Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- WCAG 2.2 SC 2.4.7, Focus Visible: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
- WCAG 2.2 SC 2.5.8, Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- WAI-ARIA Authoring Practices Guide, Dialog (Modal) Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- CSS Media Queries Level 5, `prefers-reduced-motion`: https://drafts.csswg.org/mediaqueries-5/#prefers-reduced-motion

The **44×44 CSS pixel target on coarse pointers and mobile is CardSparky product policy**, not the WCAG 2.2 SC 2.5.8 minimum. SC 2.5.8's Level AA floor is a target of at least 24×24 CSS pixels, or an undersized target that satisfies its spacing rule, unless another listed exception applies. The listed exceptions cover equivalent controls, inline targets, user-agent-controlled sizing, and essential presentation. A documented exception to CardSparky's 44×44 policy is therefore not automatically a WCAG exception: the implementation must still satisfy the 24×24 minimum, the spacing rule, or another listed SC 2.5.8 exception.

The WAI-ARIA APG dialog pattern supplies implementation guidance for focus placement, contained tab order, Escape behavior, accessible naming, and focus return. It complements rather than replaces WCAG conformance checks. The CSS specification defines the `prefers-reduced-motion` media feature used by the motion policy.

---

## 5. Component API proposal

React props are the public API. `cs-*` BEM classes are an implementation detail.

```jsx
<Button
  variant="primary"          // primary | secondary | ghost | danger | accent | inverse
  size="md"                  // xs | sm | md | lg
  type="submit"
  loading={saving}
  iconStart={<SaveIcon />}
>
  Save card
</Button>

<IconButton
  label="Delete card"
  icon={<TrashIcon />}
  variant="danger"
  size="sm"
/>

<SegmentedControl
  label="View"
  value={view}
  options={[{ value: 'sets', label: 'Set Finder' }, { value: 'tcdb', label: 'TCDB' }]}
  onChange={setView}
/>

<Field
  id="set-year"
  label="Year"
  size="sm"
  help="Four-digit release year"
  error={errors.year}
  required
>
  <Input value={year} onChange={…} />
</Field>

<Card padding="md" tone="default">
  <Card.Header title="Collection value" action={…} />
  <Card.Body>…</Card.Body>
</Card>

<DataTable
  ariaLabel="Individual cards"
  columns={columns}
  rows={rows}
  density={density}
  defaultDensity="comfortable"
  mobileMode="stack"
  stickyHeader
  loading={loading}
  empty={<EmptyState … />}
/>

<Dialog
  open={open}
  onClose={close}
  title="Import cards"
  size="md"
  closeOnBackdrop={!saving}
  initialFocus="heading"
  footer={<DialogActions>…</DialogActions>}
>
  …
</Dialog>
```

Suggested implementation classes:

```text
.cs-btn
.cs-btn--primary       .cs-btn--sm
.cs-btn__icon          .cs-btn__spinner
.cs-field
.cs-field__label       .cs-field__help       .cs-field__error
.cs-card
.cs-card__header       .cs-card__body         .cs-card__footer
.cs-table
.cs-table__toolbar     .cs-table__scroll      .cs-table__cell
.cs-dialog
.cs-dialog__header     .cs-dialog__body       .cs-dialog__footer
.is-active             .is-selected           .is-loading
.u-visually-hidden     .u-tabular-nums
```

### Naming reconciliation

- New shared components use `cs-` plus BEM: block, `__element`, `--modifier`.
- Page/layout classes use a feature prefix, for example `research-toolbar` or `mycards-filter`, not generic `.toolbar` or `.header`.
- State uses `is-*`/`has-*`; JavaScript hooks use `data-*`, not visual classes.
- Utilities use `u-*` and remain very small.
- Do not create new unprefixed `.btn`, `.card`, `.modal`, `.form-group`, `.header`, `.actions`, `.active`, or `.selected` rules.
- Keep legacy non-BEM rules in `@layer legacy` during migration. Delete each compatibility rule only after source usage reaches zero and screenshots pass.

### Inline-style contract

Allowed:

```jsx
<div className="cs-table__column" style={{ '--cs-column-width': `${width}px` }} />
<Sparkline style={{ '--cs-point-x': x, '--cs-point-y': y }} />
```

Not allowed for new code:

```jsx
<button style={{ height: 26, padding: '0.15rem 0.5rem', color: 'var(--red)' }} />
```

Dynamic component state belongs in props, `data-state`, or `aria-*`. Responsive, hover, focus, theme, and reduced-motion styling belongs in CSS.

---

## 6. Before/after examples

### 6.1 Set Finder toolbar

**Before:** view controls and actions define height, padding, colors, selected state, and focus behavior inline (`src/pages/research/SetFinder.jsx:435-467`).

```jsx
<button
  className="btn-cancel"
  style={{ padding: '0.25rem 0.7rem', fontSize: '0.8rem', minHeight: 0, height: 30 }}
>
  🔎 Focus
</button>
```

**After:** the workbench scope supplies compact dimensions; semantics supply appearance.

```jsx
<WorkbenchToolbar aria-label="Set Finder actions">
  <SegmentedControl label="Source view" value={view} options={viewOptions} onChange={setView} />
  <Button variant="secondary" size="sm" pressed={focusMode} onClick={toggleFocus}>
    Focus
  </Button>
  <Button variant="primary" size="sm" onClick={addSet} iconStart={<AddIcon />}>
    Add set
  </Button>
  <Button variant="ghost" size="sm" onClick={openBulkImport}>
    Bulk add/update
  </Button>
</WorkbenchToolbar>
```

### 6.2 eBay Inventory row actions

**Before:** eBay defines a feature-local generic `.btn`, blue primary, cyan info, and red danger (`src/components/ebay/InventoryManager.css:27-90`) and consumes them in table rows (`src/components/ebay/InventoryManager.jsx:317-330`).

```jsx
<button className="btn btn-sm btn-info">Edit</button>
<button className="btn btn-sm btn-danger">Delete</button>
```

**After:** one API and no selector collision.

```jsx
<Button variant="ghost" size="xs" onClick={() => edit(item)}>Edit</Button>
<Button variant="danger" size="xs" onClick={() => confirmDelete(item)}>Delete</Button>
```

### 6.3 Search modal

**Before:** the overlay and result list lack dialog/listbox semantics; results are clickable divs (`src/components/AddCards/SearchModal.jsx:49-100`). Local CSS uses an undefined shadow token (`src/components/AddCards/SearchModal.css:15-24`).

**After:**

```jsx
<Dialog open={isOpen} onClose={onClose} title={title} size="md">
  <SearchResults
    role="listbox"
    ariaLabel="Price search results"
    items={results}
    activeIndex={selectedIndex}
    onSelect={handleSelect}
  />
  <DialogActions>
    <Button variant="secondary" onClick={onClose}>Close</Button>
  </DialogActions>
</Dialog>
```

### 6.4 Form field

**Before:** Set Finder presents a label and input without an `id`/`htmlFor` association (`src/pages/research/SetFinder.jsx:483-489`).

```jsx
<label>Search Set Name</label>
<input className="opp-search" placeholder="Search..." />
```

**After:**

```jsx
<Field id="set-search" label="Search set name" size="sm">
  <Input value={filters.fsearch} onChange={updateSearch} />
</Field>
```

### 6.5 Customer table on mobile

**Before:** the generic shared fallback forces tables to 600px (`src/styles/global.css:1099-1101`), while Individual Cards separately renders a more useful mobile list (`src/pages/mycards/IndividualCards.jsx:1110-1144`).

**After:** every table declares its mode. Customer records use `mobileMode="stack"`; admin comparison/edit grids use `mobileMode="scroll"` or `priority`. No generic table rule decides for all products.

---

## 7. Migration map

| Current selector/pattern | Target | Notes |
|---|---|---|
| `btn-save` | `<Button variant="primary">` | navy primary; action text remains contextual |
| `btn-cancel` used for cancel/back | `secondary` | keep neutral outline |
| `btn-cancel` used for refresh/export/columns | `ghost` | usually `sm` in toolbar |
| `btn-primary` / `btn-secondary` | semantic `Button` variants | remove feature-local generic definitions |
| `btn-info` | `secondary` or `ghost` | “info” is not an action intent |
| `btn-danger`, `btn-remove`, `btn-delete`, `btn-void` | `danger` | confirmation where destructive |
| `btn-sm`, `btn-small`, local padding overrides | `size="sm"` or `xs` | no inline height/padding |
| `icon-btn`, close buttons, row action icons | `IconButton` | accessible label mandatory |
| `tab-btn`, `sub-tab`, nav buttons | `Tabs` | only when switching panels |
| `toggle-btn`, view selectors, density | `SegmentedControl` / radio group | expose selected state semantically |
| `.opp-toolbar`, feature `.filters` | `Toolbar` | named groups and overflow policy |
| `.opp-table` and feature tables | `DataTable` shell | preserve specialized cell renderers |
| `.table-density-*` | `DataTable density` prop + inherited tokens | remove `!important` competition |
| `info-card`, `summary-card`, `stat-card`, `home-card` | `Card` composition | migrate by family, not global search/replace |
| `.modal`, `*-modal`, inline overlays | `Dialog` | focus, Escape, title, z-index centralized |
| `.panel`, drawers | `Drawer` built on overlay/focus primitive | side-specific motion and mobile full-screen |
| `.form-group`, `.modal-field`, inline fields | `Field` + controls | label/help/error association |
| raw status colors | semantic status tokens | separate foreground and tint |
| visual inline style | component prop/class | retain only data-derived CSS variables |
| unprefixed page classes | feature prefix | no one-shot rename without screenshot coverage |

Do not alias all old classes to new classes indefinitely. A temporary compatibility layer should carry an owner, removal phase, and zero-usage gate.

---

## 8. Linting and visual regression

### 8.1 Incremental lint policy

Add tools only during implementation; this audit changes no configuration.

1. **Token scanner:** fail new raw hex/rgb/hsl values outside token files, logo SVG, charts, and documented third-party brand exceptions.
2. **ESLint rule:** prohibit new object-literal `style={{…}}` except an allowlist of CSS custom properties and measured/graph geometry. Baseline current 2,104 occurrences and ratchet downward.
3. **Stylelint:** disallow `transition: all`, unknown custom properties, unscoped generic component selectors, and values outside spacing/type/radius tokens in component layers.
4. **Accessibility lint:** add `eslint-plugin-jsx-a11y`; require button type, accessible names on icon buttons, label/control association, and keyboard semantics.
5. **Component-boundary lint:** prohibit direct legacy classes in migrated directories.
6. **No big-bang gate:** existing debt is a checked-in baseline. CI fails only additions at first, then phases remove the baseline.

### 8.2 Component tests

Use Vitest and Testing Library already present in `package.json` for:

- Button variant/size/loading/disabled semantics;
- IconButton accessible-name requirement;
- Field `htmlFor`, `aria-describedby`, and `aria-invalid` wiring;
- Dialog initial focus, trap, Escape, backdrop policy, and focus return;
- Tabs/segmented keyboard behavior;
- DataTable sort, selection, density persistence, and loading/empty/error states.

### 8.3 Screenshot regression

Add Playwright during implementation. Use deterministic fixtures or mocked APIs; do not depend on production data.

**Reference pages**

- Login and global shell;
- Home dashboard and a content-heavy Learn page;
- Set Explorer/customer catalog;
- My Cards: Add Cards and Individual Cards;
- Admin Research: Set Finder and one bulk-edit view;
- eBay Inventory;
- Marketplace and checkout form;
- shared confirmation, search, import, and large workflow dialogs.

**Matrix**

- 375×812 phone, 768×1024 tablet, 1024×768 compact desktop, 1440×900 desktop;
- light and dark themes;
- customer comfortable and workbench compact densities;
- default, hover/focus, loading, empty, error, long text, and open overlay states;
- reduced motion and forced-colors smoke checks.

Logo regions use a zero-difference mask/tolerance because logo geometry and colors are frozen. Ordinary antialiasing may use a small pixel threshold; layout and color changes require explicit review.

### 8.4 Accessibility regression

- Automated axe scan on the reference matrix with no critical or serious violations.
- Keyboard script for skip link, shell, menus, tabs, tables, forms, and dialogs.
- Contrast check for every semantic token pair in light/dark themes.
- Manual screen-reader smoke test on one customer workflow and one admin workbench.
- Coarse-pointer target measurement at mobile sizes.

---

## 9. Phased implementation plan

Effort is a planning estimate for one engineer familiar with the codebase, including tests and review. Phases can overlap only after the primitive contracts stabilize.

### Phase 0 — Baseline and freeze (2–3 days)

- Record screenshots and accessibility results for the reference matrix.
- Add source-count scripts and ratchet baselines.
- Freeze logo snapshots and current brand token values.
- Catalogue the 33 exact `.btn` blocks across 25 CSS files and the 14 exact `.form-group` blocks across 14 CSS files by owning feature.
- Agree on customer/workbench scope assignment.

**Exit:** reproducible baseline, no visual changes.

### Phase 1 — Tokens and CSS layers (3–5 days)

- Add `cs-*` tokens, status pairs, dimensions, z-index, and dark mappings.
- Introduce CSS layers and legacy isolation.
- Add missing token definitions or remove unsafe fallbacks.
- Move reduced-motion policy into the core base layer.
- Keep current aliases for compatibility.

**Risk:** high visual reach because `global.css` and `mobile.css` load globally (`src/main.jsx:6-7`). Ship behind a root opt-in class/attribute first.

### Phase 2 — Core primitives (5–8 days)

- Implement Button, IconButton, Field, Card, Toolbar, Tabs/SegmentedControl, Dialog, Drawer, and DataTable shell.
- Add unit/accessibility tests and a development showcase route or fixture page.
- Do not migrate product screens until primitive screenshots pass.

### Phase 3 — Pilot slices (5–8 days)

- **Customer pilot:** one Home card family, Add Cards form, and one modal.
- **Admin pilot:** Set Finder toolbar and compact table shell.
- Validate density contexts, dark theme, touch sizing, and no brand drift.
- Adjust APIs before broad migration.

### Phase 4 — Buttons, forms, and overlays (8–12 days)

- Migrate 159 button-bearing JSX files by feature family.
- Prioritize 57 `btn-save`, 73 `btn-cancel`, and generic `.btn` collision sites.
- Migrate forms in 22 form-bearing files and high-use filter toolbars.
- Migrate modal/drawer candidates; add focus management.
- Delete feature-local generic rules only after each family is complete.

### Phase 5 — Tables, cards, and density (8–12 days)

- Move 43 table-bearing files onto the DataTable shell where appropriate.
- Preserve specialized cells and Individual Cards mobile list.
- Establish compact admin defaults and comfortable customer defaults.
- Migrate card families in visual-risk order: KPI/stat, home/content, commerce, education.
- Persist density choice and remove competing `!important` density rules.

### Phase 6 — Responsive and accessibility consolidation (6–10 days)

- Consolidate 13 breakpoint values to the standard set.
- Replace flattened mobile navigation.
- Remove global unconditional desktop effects from `mobile.css`.
- Resolve focus/contrast/status issues, clickable non-controls, mobile action overflow, and target sizes.
- Test reduced motion, forced colors, keyboard, and screen readers.

### Phase 7 — Enforcement and cleanup (4–6 days)

- Enable lint gates for all migrated code.
- Drive legacy class and inline-style baselines down by agreed thresholds.
- Remove zero-use aliases, selectors, and duplicated CSS.
- Run the complete screenshot/accessibility matrix and document accepted diffs.

**Estimated total:** 41–64 engineer-days, roughly 8–13 weeks for one engineer after review/QA availability. A smaller first release can stop after Phase 3 with the system proven but legacy screens still intact.

---

## 10. Acceptance criteria

### Brand

- [ ] `CardSparkyLogo` geometry and fixed colors are unchanged from `src/components/CardSparkyLogo.jsx:8-24`.
- [ ] Brand navy `#1b2a6b`, hover navy `#141f52`, and amber `#f59e0b` remain the identity colors.
- [ ] Plus Jakarta Sans and Inter remain the heading/UI families.
- [ ] Logo screenshots have zero intentional pixel difference.

### Buttons and controls

- [ ] New/migrated controls use the shared React API; no new feature-local `.btn` base definitions.
- [ ] Primary, secondary, ghost, danger, accent, and inverse intents match §4.5.
- [ ] `xs/sm/md/lg` computed heights are 28/32/36/44px on precise pointers.
- [ ] CardSparky's coarse-pointer/mobile product target is at least 44×44px for interactive hit areas.
- [ ] Every documented exception to the 44×44 product policy separately satisfies WCAG 2.2 SC 2.5.8 through a target of at least 24×24 CSS pixels, its spacing rule, or another listed exception.
- [ ] Every icon-only control has an accessible name.
- [ ] Tabs/toggles do not use action-button semantics or visuals.

### Spacing and type

- [ ] Migrated components use the 4px scale; no new one-off spacing/radius/type values.
- [ ] No functional text is below 11px; instructions/errors are at least 12px.
- [ ] Customer and workbench default density match §4.1.
- [ ] Long labels at 200% zoom do not clip or overlap.

### Tables, cards, forms, and dialogs

- [ ] Every migrated table declares density and mobile mode.
- [ ] Numeric table data uses tabular figures and appropriate alignment.
- [ ] Customer tables have a tested mobile presentation; workbench tables have a tested scroll/priority behavior.
- [ ] Only interactive cards receive interactive hover/focus treatment.
- [ ] Every form control has a programmatic label; field errors use `aria-invalid` and `aria-describedby`.
- [ ] Every dialog has a title, modal semantics, focus trap/return, Escape policy, bounded scrolling, and mobile behavior.

### Responsive and accessibility

- [ ] New CSS uses only 480/768/1024/1280 cutovers unless a documented component constraint requires otherwise.
- [ ] No viewport has page-level horizontal scrolling at the reference sizes.
- [ ] Text contrast is at least 4.5:1 and UI/focus contrast at least 3:1 for semantic token pairs.
- [ ] Keyboard focus is visible in light/dark themes and at 200% zoom.
- [ ] Reduced motion removes nonessential transform, scale, shimmer, and progress animation.
- [ ] Automated reference-page scans have no critical or serious axe violations.
- [ ] Customer and admin keyboard smoke workflows complete without a pointer.

### Governance

- [ ] No new raw color literals outside approved token/brand/chart exceptions.
- [ ] No new `transition: all`.
- [ ] No new inline visual recipes; allowed inline values are data-derived CSS custom properties.
- [ ] Legacy selector and inline-style counts do not increase.
- [ ] Screenshot changes are reviewed in all required themes, densities, and viewports.

---

## 11. Estimated blast radius

### This task

- **Repository impact:** one documentation file only.
- **Runtime impact:** none.
- **Database/tracker/deploy impact:** none.

### Future implementation

| Stream | Measured source reach | Visual risk |
|---|---:|---|
| Token/base/mobile changes | 79 CSS files; all routes through global imports | very high |
| Buttons | 767 elements in 159 JSX files; 33 exact `.btn` blocks across 25 CSS files | high |
| Inline-style extraction | 2,104 occurrences in 128 JSX files | high, best done incrementally |
| Forms | 334 inputs in 74 files; 26 forms in 22 files | medium-high |
| Tables | 62 tables in 43 files | high, data workflow risk |
| Modals/drawers | raw `modal` content search reaches 26 noisy JSX candidates; semantic counts remain 5 `role="dialog"` and 3 `aria-modal` | medium-high, focus/flow risk |
| Responsive consolidation | 103 media blocks in 65 CSS files | very high |
| Card families | broad, many feature-specific selectors | medium-high |
| Logo/brand | three logo placements; frozen | intentionally zero |

The reaches overlap and must not be added together. The highest-risk change is modifying global/mobile selectors before component scopes exist. The safest sequence is opt-in tokens/components, one customer pilot, one admin pilot, then feature-by-feature migration with screenshots.

---

## 12. Audit conclusion

CardSparky already contains the beginnings of the right system: brand and semantic tokens, a BEM button direction, table density, shell accessibility, and a successful mobile list for Individual Cards. The compact standard should finish that work rather than add another visual layer.

The central implementation rule is: **shared React components own semantics and state; scoped `cs-*` CSS owns appearance; context tokens own density; product screens provide content and data.** This removes the current competition between generic selectors, inline overrides, and global mobile rules while preserving the CardSparky logo, navy/amber identity, and existing workflows.
