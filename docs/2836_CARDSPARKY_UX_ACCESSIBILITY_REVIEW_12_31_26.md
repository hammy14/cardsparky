# CardSparky Task #2836 — Responsive UI/UX, Accessibility, Navigation & Design-System Audit (12/31/26)

Project Tracker task **#2836** (Spike). Read-only, code-based audit of the React + Vite
frontend under `src/`. **No application code, CSS, or config was changed** — this document
is the only artifact produced. Findings are grounded in source with `file:line` citations;
contrast ratios are computed from the actual color tokens (math shown). Anything that
cannot be verified from source alone is labelled **[assumption]**.

Builds on and does not duplicate the existing docs:
`CARDSPARKY_BUTTON_AUDIT_12_27_26.md`, `MYCARDS_REVIEW_12_27_26.md`,
`EBAY_MANAGER_REVIEW_12_27_26.md`, `PLATFORM_REVIEW_FINDINGS_12242026.md`,
`UX_IMPROVEMENTS_SUMMARY.md`. Where those already raised something, this report references
and extends rather than repeats.

---

## 1. Executive summary

CardSparky is a large single-page app (18 top-level tabs in `ALL_TABS`,
`src/context/AuthContext.jsx:11-30`) with a genuinely strong foundation in places: a
documented token layer in `src/styles/global.css:1-90`, a skip link and scoped
`:focus-visible` ring added for the redesign chrome (`global.css:160-175`), shared
`EmptyState` / `Skeleton` / `Toast` primitives, and a well-built Learn Hub. The redesign
shell (sidebar areas, command palette, header menus in `src/components/shell/Shell.jsx`)
is the most polished and most accessible part of the product.

The problem the task asks about — "feels pieced together rather than one product" — is real
and traceable to three structural causes:

1. **Two design systems coexist mid-migration.** A new `.btn`/`.btn--*` system
   (`global.css:1735-1755`) was added per the button audit, but the legacy `btn-save` /
   `btn-cancel` and many one-off button classes were never migrated (task 2699 is still open).
   The two "primary" buttons are even different colors — and the legacy one fails contrast.
2. **Styling is half tokenized, half ad-hoc.** A current literal search finds 2,104
   `style={{` occurrences in JSX. This is a source-token count, not a count of distinct
   rendered elements, but it shows how often local styling bypasses the shared token layer.
3. **Responsive and accessibility rules were retrofitted piecemeal.** Across 79 CSS files,
   the current source contains 103 media blocks, 97 width conditions, 13 distinct pixel
   breakpoint values, and 65 `max-width:768px` blocks. Dedicated mobile components remain
   unimported. Focus styling also uses several reset and replacement strategies that require
   rendered keyboard testing rather than a conclusion from selector counts alone.

**Headline accessibility risks (WCAG 2.1 AA, plus WCAG 2.2 AA where noted):** the verified
primary call-to-action, muted-text, and status-color contrast failures are broad. Static source
also identifies focus, keyboard-operability, and target-size risks, but those require rendered
testing before they can be called application-wide failures.

Issue counts: **0 Critical, 6 High, 9 Medium, 2 Low.** These severities rank UX and
accessibility impact within this report; they do not imply credential compromise, data loss, or
the security impact normally associated with a Critical rating. See §8 for the ranked table.

---

## 2. Information architecture & navigation

### 2.1 How navigation is wired
- Top-level navigation is tab state in `src/App.jsx:76-119`, not a router; the active tab is
  mirrored into `?tab=` on the URL (`App.jsx:88-104`). There is no React Router, so there are
  no real URLs per view, no browser-history back/forward between tabs, and deep links work
  only through the single `?tab=` param. **[assumption: no router]** confirmed by absence of
  any `react-router` import across `src/`.
- The sidebar is driven by `getNavAreas()` → `NAV_AREAS` (`AuthContext.jsx:172-189`), rendered
  by `MainLayout` as an accordion of 5 primary areas + an admin-only Research area
  (`src/components/MainLayout.jsx:33-71`).
- Access control is tier-based: `TAB_MIN_TIER` (`AuthContext.jsx:51-58`) plus
  `ADMIN_ONLY_TABS` (`AuthContext.jsx:73`). Above-tier tabs render as locked/greyed and route
  to upgrade — a good, discoverable upsell pattern (`MainLayout.jsx:14-26`).

### 2.2 Findings
- **Two nav models in the codebase.** `NAV_GROUPS` + `getNavGroups()` (`AuthContext.jsx:106-139`)
  and `NAV_AREAS` + `getNavAreas()` (`AuthContext.jsx:144-189`) both exist and are both
  exported, but only `getNavAreas` is used by `App.jsx:120`. `MainLayout` still carries
  `tabs` and `navGroups` rendering branches (`MainLayout.jsx:3,96-110`). Dead paths like this
  are where "pieced together" starts. *(Low — L2)*
- **18 tabs, ~11 surfaced.** `ALL_TABS` defines 18 destinations, but `NAV_AREAS` only surfaces
  Dashboard, Collection (Cards/Wishlist/Portfolio), Explore (Set Explorer/Search/Analysis),
  Sell (eBay/Marketplace), Learn, and admin Research. `cart`, `checkout`, `shipping`,
  `notifications`, `premium`, `community`, `tools` are reachable only via the header account
  menu (`Shell.jsx:115-138`), the alerts bell, or in-page buttons — not the sidebar. This is a
  reasonable IA choice, but it means several paid features (Shipping is Premier-tier) have no
  persistent nav entry and depend on the user remembering a contextual path. *(Low — L1)*
- **Cognitive load inside tabs is high.** My Cards nests its own 5-button sub-tab bar
  (`App.jsx:36-70`), Research nests a deep sub-tab tour, Learn Hub has category sub-tabs. The
  app is three levels deep (area → tab → sub-tab) with three different sub-nav visual
  treatments (`.sub-tabs` in `global.css:338-352`, the redesign `.segmented` control, and
  inline-styled toggles). One consistent sub-nav control is needed. *(see D-S §3)*

---

## 3. Design-system consistency

### 3.1 Tokens — the good part
`global.css:1-90` defines a coherent spacing scale (`--sp-1…--sp-12`), type scale, brand/accent,
grays, radius and shadow. Dark mode remaps them at `global.css:92-134`. This is a solid base.

### 3.2 Where it breaks down

**Two "primary" buttons, different colors, one failing contrast.**
- New system: `.btn--primary { background: var(--brand); color:#fff }` (`global.css:1745`) →
  #1b2a6b on white = **13.21:1** (passes).
- Legacy system: `.btn-save { background: var(--accent) …; color:white }`
  (`global.css:671-677`) → #f59e0b on white = **2.15:1** (fails; see §5). `btn-save` is used as
  a generic primary-action class. The current JSX contains **57 literal `btn-save` tokens**;
  this token count does not equal 57 rendered buttons because conditional render paths and
  repeated class strings are not resolved by the search.
  So the main action button is one color in redesigned areas (navy, accessible) and another in
  the rest of the app (amber, inaccessible). *(High H1 / High H5)*

**Long tail of button classes.** Stylesheets expose both `.btn-secondary` and
`.btn--secondary`, plus one-offs such as `btn-track`, `btn-icon`, `btn-small`, `btn-sm`,
`btn-remove`, `btn-info`, `btn-download`, `btn-void`, `btn-generate`, and
`btn-create-batch`. The prior substring-based class counts are not retained because they mix
selector definitions, references, and repeated tokens. A selector-aware CSS/JSX inventory is
needed for a migration count. The BEM/non-BEM split remains an active foot-gun and is the
condition `CARDSPARKY_BUTTON_AUDIT_12_27_26.md` proposed to fix; the migration (task 2699) has
not run. *(High H5)*

**2,104 literal inline-style occurrences.** A literal search for `style={{` across current
JSX returns **2,104**. This measures one syntax form, not distinct style objects or rendered
elements, and it can miss styles passed through variables or written with different spacing.
Even with that limitation, the volume shows that local styles frequently bypass the token
layer and can cause theme, spacing, and color drift. *(High H6)*

**Hard-coded hex colors off-palette.** JSX includes `#6b7280` (a gray that is not any defined
token), `#0271eb` (a blue that is not `--blue`/`--brand` #1b2a6b), `#22c55e`, `#c0392b`,
`#b45309`, and `#FF6B6B`. These create near-duplicate shades of the same semantic color.
*(High H6)*

**Token retrofitting leaves gaps.** `global.css:76-89` adds compatibility aliases
(`--text-primary`, `--bg-secondary`, `--radius-md`…) because older Learn Hub/Tools CSS
referenced tokens that were never defined — a documented retrofit. Separately,
`.btn--secondary:hover` references `var(--gray-300, #cbd2e0)` (`global.css:1749`) but
`--gray-300` is **not** defined in `:root` (only 50/100/200/400/600 exist), so it silently
falls back to a literal. Signs the token set is incomplete relative to its call sites.
*(Medium M9)*

---

## 4. Responsiveness

### 4.1 Breakpoint strategy is fragmented
- A static inventory across **79 CSS files** finds **103 media blocks**, **97 width
  conditions**, **13 distinct pixel breakpoint values**, and **65 `max-width:768px` blocks**.
  Examples occur at `global.css:1080,1299,1641` and `mobile.css:699`. The previous “60+
  distinct breakpoints” wording conflated repeated conditions with distinct values.
- These are source occurrences, not a measure of how many rules win in the rendered cascade.
  They nevertheless show repeated breakpoint logic with no shared breakpoint token set, which
  makes responsive behavior harder to change consistently. *(Medium M3)*

### 4.2 Dedicated mobile navigation components are not wired
- A complete set of mobile components exists — `MobileNavigation.jsx` (340 lines),
  `MobileSearch.jsx` (347), `MobileProfile.jsx` (280), plus `MobileWishlist`,
  `MobileCardScanner` — but **none are imported anywhere** in `src/`
  (`grep -rn "MobileNavigation|MobileSearch|MobileProfile" src/**/*.jsx` returns only their own
  declarations). ~1,300 lines of dead mobile UI. `useIsMobile` is imported in exactly one file
  (`pages/mycards/IndividualCards.jsx`).
- The actual mobile behavior is CSS-only: at ≤768px the vertical accordion sidebar is flattened
  to a horizontal-scrolling row (`global.css:1081-1090`). The `NAV_AREAS` accordion
  (area → expandable sub-items) was designed for a vertical rail; collapsed into a horizontal
  scroll strip it loses its grouping hierarchy and the expand/collapse affordance, and area
  buttons and sub-item buttons flatten into equal 60px pills (`global.css:1087`). There is no
  hamburger/drawer pattern despite the components to build one sitting unused. *(High H3)*

### 4.3 Dense tables on small screens
- The shared table (`.opp-table`) is forced to `min-width:600px` on mobile
  (`global.css:1100` and again `:1313`) inside an `overflow-x:auto` wrapper
  (`global.css:521`). The shared pattern therefore defaults to a horizontal-scroll region on
  phones unless a screen supplies a dedicated responsive override.
- **Individual Cards is an exception to the shared horizontal-scroll pattern.** At ≤768px,
  `mobile.css:694-718` hides its table header and turns its rows and cells into a stacked card
  layout. The desktop padding comment at `global.css:579-584` therefore does not prove that
  Individual Cards lacks a phone fallback. Other dense screens, including eBay Manager and
  Research tables, need viewport-by-viewport rendered validation; the confirmed source finding
  is limited to the shared `.opp-table` horizontal-scroll default. *(Medium M4; extends
  `EBAY_MANAGER_REVIEW_12_27_26.md` and `MYCARDS_REVIEW_12_27_26.md`)*

---

## 5. Accessibility (WCAG 2.1 AA and WCAG 2.2 AA where noted)

### 5.1 How the ratios were computed
Relative luminance per WCAG: for each sRGB channel `c∈[0,1]`,
`L = c/12.92 if c≤0.03928 else ((c+0.055)/1.055)^2.4`; channel luminance
`Y = 0.2126·R + 0.7152·G + 0.0722·B`; contrast
`(Y_light + 0.05)/(Y_dark + 0.05)`. Worked example for the accent CTA
(`#f59e0b` on `#ffffff`): R=245→0.896, G=158→0.351, B=11→0.0072;
`Y = 0.2126·0.896 + 0.7152·0.351 + 0.0722·0.0072 = 0.442`; white `Y=1.0`;
ratio = `(1.0+0.05)/(0.442+0.05) = 2.13` ≈ **2.15:1**. AA needs **4.5:1** (normal text) / **3:1**
(large text ≥18.66px bold or ≥24px, and UI components per 1.4.11).

### 5.2 Color contrast results (light theme, from the real tokens)

| Pair (token → where) | Computed | AA normal 4.5 | AA large/UI 3.0 |
|---|---:|:---:|:---:|
| `--accent` #f59e0b fill, white text — `.btn-save` (`global.css:671-677`) | **2.15:1** | ❌ | ❌ |
| `--accent` #f59e0b as text on white — `.affiliate-cta` etc. | **2.15:1** | ❌ | ❌ |
| `--text-muted` #94a3b8 on `--card` #fff (`global.css:73`) | **2.56:1** | ❌ | ❌ |
| `--text-muted` #94a3b8 on `--bg` #f8fafc | **2.45:1** | ❌ | ❌ |
| white on `--green` #10b981 — `.toast-success` (`global.css:719`) | **2.54:1** | ❌ | ❌ |
| white on `--red` #ef4444 — danger badges/toasts | **3.76:1** | ❌ | ✅ |
| `callout-warn` #eab308 text on white (`global.css:366`) | **1.92:1** | ❌ | ❌ |
| `callout-tip` #22c55e text on white (`global.css:364`) | **2.28:1** | ❌ | ❌ |
| `#0271eb` link-blue on white (hard-coded, 7×) | **4.60:1** | ✅ | ✅ |
| `#6b7280` on white (hard-coded gray, 18×) | **4.83:1** | ✅ | ✅ |
| `--gray-600` #475569 on white | **7.58:1** | ✅ | ✅ |
| `--brand` #1b2a6b on white — `.btn--primary` (`global.css:1745`) | **13.21:1** | ✅ | ✅ |
| topbar `#94a3b8` on brand #1b2a6b (`global.css:329`) | **5.15:1** | ✅ | ✅ |
| `--text` #18181b on `--bg` #f8fafc | **16.93:1** | ✅ | ✅ |

Dark theme spot-checks (pass): `--text` #e8eaf0 on #0f0f11 = **15.92:1**; `--text-muted`
#9aa0b4 on #1a1a1f = **6.65:1**; link #6699f2 on #1a1a1f = **6.11:1**. Dark mode is generally
healthier than light mode here.

**Interpretation.** Two of the failing tokens are extremely widespread:
- `--text-muted` is the default for table headers (`.opp-table th`, `global.css:524`, at 10px —
  `--table-header-size`), KPI labels (`.kpi-label`, `global.css:408`), page subtitles
  (`.page-header-subtitle`), empty-state body (`.empty-state-message`, `global.css:624`),
  search placeholders, and the new `.btn--ghost` text (`global.css:1751`). All of that
  secondary text is below 2.6:1. *(High H2)*
- `--accent` fill as the legacy primary CTA fails at 2.15:1. *(High H1)*
- Status colors (green success, amber warning, green tip) fail as fills/text, affecting
  toasts, badges and callouts — this is both 1.4.3 (text) and 1.4.11 (non-text/UI). *(High H4)*

### 5.3 Keyboard focus visibility
A current static inventory finds **15 `:focus-visible` selectors**, **48 `outline:none` or
`outline:0` declarations**, and **68 bare `:focus` selectors**. These are source occurrences,
not counts of unique controls or confirmed failures. The scoped chrome rule at
`global.css:161-175` does not by itself remove the browser's native indicator from controls
outside its allow-list. Reviewed resets also differ: `.opp-search:focus` and
`.opp-filter:focus` replace the outline with a border-color change (`global.css:499,502`),
while `.btn:focus-visible` supplies a box shadow (`global.css:1742`).

The supported finding is therefore narrower: CardSparky has no consistently applied,
documented focus-indicator baseline, and some reset/replacement combinations may be hard to
see. Source inspection alone does not establish that focus is invisible on most controls or
that WCAG 2.4.7 fails application-wide. Test representative pages with keyboard navigation,
axe, and browser accessibility tools, including light/dark themes and high-contrast settings,
before classifying individual selectors as failures. *(Medium M1)*

### 5.4 Semantics, ARIA, operability
- **Good:** skip link (`MainLayout.jsx:73`, styled `global.css:154-158`); `main` has
  `id`/`tabIndex` target (`MainLayout.jsx:114`); shell menus use `aria-haspopup`/`aria-expanded`/
  `role="menu"`/`role="menuitem"` and the command palette uses `role="dialog"`/`aria-modal`
  (`Shell.jsx:72-78,120-127,175-183`); `aria-current="page"` on nav; `aria-sort` on sortable
  headers (4×); `aria-live` regions (4×). This is a respectable baseline.
- A parser over complete JSX start tags finds **83 `<div>` candidates with `onClick`**. This is
  not a count of accessibility violations: it includes modal backdrops, propagation-only
  containers, conditional handlers, and controls that may already provide keyboard support.
  The former same-line grep count of 41 was method-dependent and incomplete. Manually classify
  the 83 candidates and test rendered behavior; only elements that act as controls without
  equivalent keyboard operation or semantics support a WCAG 2.1.1/4.1.2 finding. *(Medium M2)*
- **Menu keyboard pattern incomplete.** `AccountMenu`/`AlertsBell` declare `role="menu"` but
  implement no arrow-key roving focus or focus return; the `role="dialog"` command palette
  focuses its input but has no focus trap and no arrow navigation of results
  (`Shell.jsx:114-230`). Screen-reader/keyboard users get a menu role without menu behavior.
  *(Medium M7)*
- **Verified positives:** all **17 current `<img>` tags include `alt`**, so there is no
  missing-alt finding. Collapsed sidebar item and area buttons retain `aria-label`
  (`MainLayout.jsx:10-16,31-37`); their `title` values are supplemental rather than their only
  accessible names.

### 5.5 Target size (WCAG 2.2 SC 2.5.8 Target Size (Minimum))
WCAG 2.2 AA requires a target to be at least 24×24 CSS pixels or to have sufficient spacing or
an applicable exception; 44×44 remains a common mobile best-practice target.
- Mobile sidebar items set `min-width:60px` but only `padding: var(--sp-2) var(--sp-3)` (8/12px)
  with `--text-xs`, so their CSS suggests a rendered height below the 44px best-practice target
  (`global.css:1087`).
- `.icon-btn`, `.row-actions-btn`, `.row-hover-btn`, and `.sub-tab` (`padding:0.5rem 1rem`,
  `global.css:339-346`) are target-size review candidates. Confirm computed dimensions, spacing,
  overlap, and SC 2.5.8 exceptions in rendered mobile layouts before calling them failures.
  *(Medium M5)*

### 5.6 Motion
Many always-on animations: `.page-transition`/`.layout-main>*` run `fadeSlideUp`
(`global.css:749`), plus `scaleIn`, `slideIn`, `saveFlash`, `toastProgress`, count-up KPIs.
`prefers-reduced-motion` is honored in **one** place only (`mobile.css`, 1 block). Users who
request reduced motion still get the full animation set. Fails **2.3.3 Animation from
Interactions** (AAA) and misses the common AA courtesy. *(Medium M6)*

---

## 6. Empty / error / loading states & tours

- **Shared primitives exist and are good:** `EmptyState` (`src/components/EmptyState.jsx`) →
  `.empty-state` (`global.css:614-626`); `Skeleton`/`SkeletonTable`/`SkeletonKpis`
  (`src/components/Skeleton.jsx`, CSS `global.css:752+`); `Toast` with progress bar
  (`global.css:700-725`). Also a legacy trio `.opp-loading` / `.opp-error` / `.opp-empty`
  (`global.css:628-629`).
- **Inconsistency:** there are two empty/loading vocabularies — the new `EmptyState` component
  and the older `.opp-empty`/`.opp-loading`/`.opp-error` text blocks — and 85 files reference
  ad-hoc "loading"/"spinner" strings, so loading UI is not uniform (some skeleton, some plain
  "Loading…", e.g. `Shell.jsx:258`). The `.empty-state-message` uses the failing `--text-muted`
  (see §5.2). Error color `.opp-error` uses `--orange`. Recommend standardizing every list/table
  on `Skeleton*` (loading) + `EmptyState` (empty) + a single error component. *(feeds M-items)*
- **Per-row error surfacing** was already flagged for inline edits in
  `MYCARDS_REVIEW_12_27_26.md` (finding 6) — still relevant; errors surface as a top banner, not
  next to the failing row. Not re-counted here; carry that follow-up.
- **Tours:** the guided tour (`src/pages/research/ResearchTour.jsx`, a dependency-free spotlight
  engine driven by `data-tour` selectors) is **admin-only (Research)**. It has no focus
  management/focus trap, no `aria-live` narration of each step, no documented Escape-to-close,
  and does not check `prefers-reduced-motion` for its scroll/spotlight animation
  (`ResearchTour.jsx:14-55`). Customers get the lighter `OnboardingChecklist`
  (`Shell.jsx:233-275`) but no guided tour for the dense customer tables (My Cards, eBay
  Manager) where it would help most. *(Medium M8)*

---

## 7. Positive patterns worth standardizing on
- The redesign shell (`Shell.jsx`) is the accessibility/consistency high-water mark: proper ARIA,
  the new `.btn--*` buttons, `⌘K` palette, tier-aware locked nav. Make it the reference.
- Token layer, spacing scale, dark-mode remap, skip link, `aria-sort`/`aria-current`, density
  toggle (`DensityToggle.jsx`, `.table-density-*` in `global.css:482-485`), and the
  `EmptyState`/`Skeleton`/`Toast` primitives are all good — the gap is coverage, not absence.

---

## 8. Severity-ranked issues

Severity is based on user impact, reach, and confidence in the evidence. High marks a broad,
verified UX or WCAG problem; Medium includes narrower issues and source-indicated risks that
still need rendered validation; Low covers discoverability or maintainability concerns. No item
is rated Critical. These ratings are not comparable to security findings such as credential
compromise or data loss.

| # | Sev | Issue | Evidence | Recommended fix (recommendation only) |
|---|---|---|---|---|
| H1 | High | Legacy primary CTA contrast fails (white on `--accent` amber = 2.15:1) | `global.css:671-677` (`.btn-save`); 57 literal JSX tokens, not a runtime-instance count | Point legacy `.btn-save` at the existing accessible `.btn--primary` (brand #1b2a6b, 13.21:1), or if amber must stay, use dark text and/or darken the fill to reach 4.5:1. |
| H2 | High | `--text-muted` #94a3b8 is about 2.5:1 across widely used secondary text | token `global.css:73`; uses `:329,:408,:524,:624,:1751` | Darken the light-theme token (e.g. to `--gray-600` #475569 = 7.58:1, or ~#5b6472). Verify that the already-passing dark theme remains unchanged. |
| H3 | High | Dedicated mobile navigation is not wired; the sidebar accordion flattens to horizontal scroll | `global.css:1081-1090`; `MobileNavigation/Search/Profile` are unimported (~1,300 LOC) | Decide one mobile pattern. Wire the existing Mobile components or remove them and build a responsive drawer from `NAV_AREAS`. |
| H4 | High | Status colors fail contrast (success green 2.54:1, warning #eab308 1.92:1, tip 2.28:1; danger 3.76:1 fails normal text) | `global.css:364,366,719`; `--green`/`--red`/`--yellow` tokens | Define accessible status fill/text pairs. Use darker colors for text and retain tints only for backgrounds. Covers 1.4.3 and 1.4.11. |
| H5 | High | Two button systems and many one-off `btn-*` classes create inconsistent styling | `.btn-secondary` vs `.btn--secondary`; 57 literal JSX `btn-save` tokens; prior substring class totals withdrawn | Run task 2699 with a selector-aware inventory: map legacy classes to `.btn--primary/secondary/ghost/danger`, then remove confirmed-dead classes. |
| H6 | High | 2,104 literal `style={{` occurrences and off-palette colors bypass tokens | exact-literal JSX search; the count is syntax-based, not distinct rendered elements | Extract repeated inline styles into token-based classes/utilities; add lint rules against raw hex and new inline styles. |
| M1 | Medium | Focus-indicator styling is inconsistent; application-wide failure is not established | 15 `:focus-visible` selectors, 48 outline resets, 68 bare `:focus` selectors; mixed border/shadow replacements at `global.css:499,502,1742` | Run rendered keyboard/axe/browser checks first. Establish a global `:focus-visible` baseline and remove only resets that lack a conforming visible replacement. |
| M2 | Medium | 83 parsed clickable-div candidates require manual operability review | complete-start-tag parse; includes backdrops, propagation containers, conditional handlers, and keyboard-supported controls | Classify and test candidates. Convert confirmed controls to `<button>`, or provide appropriate semantics and equivalent keyboard operation. |
| M3 | Medium | Responsive logic is fragmented across repeated conditions and 13 pixel values | 79 CSS files; 103 media blocks; 97 width conditions; 65 `max-width:768px` blocks | Define a small shared breakpoint set and consolidate overlapping responsive rules after cascade testing. |
| M4 | Medium | Shared dense-table styling defaults to horizontal scroll on mobile; coverage varies by screen | `global.css:521,1100,1313`; Individual Cards already stacks at `mobile.css:694-718` | Test each dense table at target viewports. Add stacked/card layouts only where a dedicated fallback is absent; preserve the Individual Cards layout. |
| M5 | Medium | Several controls are target-size review candidates under WCAG 2.2 SC 2.5.8 | `global.css:1087`; `.icon-btn`, `.row-actions-btn`, `.sub-tab:339` | Measure rendered targets and spacing, account for SC 2.5.8 exceptions, and use 44×44 hit areas for primary mobile controls where practical. |
| M6 | Medium | Always-on animation is broad; `prefers-reduced-motion` is honored once | animations `global.css:749` etc.; one reduced-motion block in `mobile.css` | Add a global `@media (prefers-reduced-motion: reduce)` treatment for nonessential animation. |
| M7 | Medium | Menu/dialog roles lack the full keyboard pattern (no roving focus or focus trap) | `Shell.jsx:114-138,175-230` | Add arrow-key navigation and focus trap/return for the menus and command palette. |
| M8 | Medium | The admin tour lacks focus management/live narration/reduced-motion support; customer tables have no equivalent tour | `ResearchTour.jsx:14-55`; `OnboardingChecklist` at `Shell.jsx:233-275` | Add focus management, `aria-live` step narration, Escape behavior, and reduced-motion support; then evaluate a light My Cards/eBay tour. |
| M9 | Medium | Token gaps include compatibility aliases and undefined `--gray-300` fallback | `global.css:76-89,1749` | Complete the gray scale, audit `var(--x, fallback)` call sites, and retire aliases after fixing call sites. |
| L1 | Low | 7 of 18 tabs have no persistent sidebar entry (cart/checkout/shipping/notifications/premium/community/tools) | `AuthContext.jsx:11-30,144-166` vs `Shell.jsx:115-138` | Confirm each secondary destination has at least one discoverable persistent entry. |
| L2 | Low | Dead nav model (`NAV_GROUPS`/`getNavGroups`) and unused `MainLayout` render branches remain | `AuthContext.jsx:106-139`; `MainLayout.jsx:3,96-110` | Remove the unused nav model and render branches. |

---

## 9. Quick wins (low effort, high reach — recommendations only)

1. **Darken `--text-muted` (one token).** Change the light-theme value at `global.css:73`
   from #94a3b8 (2.56:1) to ~#5b6472 or reuse `--gray-600` #475569 (7.58:1). Instantly fixes
   contrast on table headers, KPI labels, subtitles, placeholders, empty-state text and ghost
   buttons across the whole app; dark theme already passes and is unaffected.
2. **Fix the primary CTA color (one rule).** Make legacy `.btn-save` (`global.css:671-677`) use
   the brand fill already proven accessible in `.btn--primary` (#1b2a6b, 13.21:1) — or add a
   dark text color to the amber. Removes the most visible AA failure on the app's main action.
3. **Define and verify a focus baseline.** Run a rendered keyboard pass on representative
   pages. Where native or replacement indicators are not sufficiently visible, add a global
   `*:focus-visible` baseline and remove only resets that do not provide a conforming visual
   replacement. This avoids assuming that every `outline:none` declaration is a failure.

The first two changes are small, reversible CSS edits. Focus remediation should follow rendered
validation so it does not overwrite component-specific indicators that already work.
Implementing these recommendations is out of scope for this spike.

---

## 10. Coherent design-system plan

Goal: one product, one system. Finish what the button audit and redesign shell started.

**1. Tokens (complete + enforce).**
- Add accessible status pairs (fill vs on-color/text) for success/warning/danger/info so §5.2
  failures can't recur; complete the gray scale (`--gray-300/500/700/…`); add breakpoint tokens.
- Retire the compatibility aliases (`global.css:76-89`) by fixing their call sites.
- Governance: lint rule forbidding raw hex and new inline `style={{}}` (addresses H6).

**2. Component primitives (consolidate onto the new system).**
- **Buttons:** run task 2699 — migrate every legacy `btn-*` to `.btn--primary/secondary/ghost/
  danger` + `.btn--sm`, delete the long tail and the BEM/non-BEM split. One primary color app-wide.
- **Sub-nav:** pick one control (the redesign `.segmented`) for all area/tab/sub-tab bars;
  retire `.sub-tabs` and inline toggle variants (reduces the 3-deep visual inconsistency in §2.2).
- **Table:** a single `Table`/`DataTable` wrapper (density toggle built in) with a defined
  mobile behavior. Preserve the existing Individual Cards stack and add stacked cards only to
  tables whose rendered layouts confirm that a fallback is absent (M4).
- **Forms:** one field component wrapping label+input+error+help with programmatic label
  association; standardizes the 439 inputs and the per-row error pattern from the My Cards review.
- **States:** mandate `Skeleton*` (loading), `EmptyState` (empty), one `ErrorState` (error) on
  every list/table; retire `.opp-loading/.opp-empty/.opp-error`.

**3. Accessibility baseline (make it structural, not per-component).**
- Test and then standardize focus indicators (M1); darken muted and status tokens (H2/H4); add
  global reduced-motion treatment (M6); validate target dimensions and spacing under WCAG 2.2
  SC 2.5.8 (M5); fix only the clickable-div candidates confirmed to lack keyboard operation
  (M2); and finish the menu/dialog keyboard patterns (M7). Add automated axe/Lighthouse checks
  in CI (`.github/workflows/a11y.yml` already exists — extend it to gate confirmed failures).

**4. Responsive & mobile (one pattern).**
- Consolidate to a small breakpoint set with tokens (M3). Decide the mobile nav once: either wire
  up the existing `Mobile*` components into a real drawer or delete them and build a responsive
  drawer from `NAV_AREAS` (H3). Preserve the Individual Cards stacked layout and add equivalent
  fallbacks only to dense tables that rendered viewport testing confirms still need them.

**5. Navigation & IA.**
- Remove the dead `NAV_GROUPS` model (L2). Ensure every one of the 18 tabs has a discoverable
  persistent path (L1). Consider adopting real routing so views have URLs and browser history —
  larger effort, flagged as a direction, not a quick win.

**Suggested sequencing:** quick wins (§9) → status-token + table/form/state primitives →
button migration (2699) → mobile-nav decision + responsive consolidation → routing (optional,
largest).

---

*End of audit. Recommendations only — no application code, CSS, or config was modified; the
Project Tracker was not touched.*
