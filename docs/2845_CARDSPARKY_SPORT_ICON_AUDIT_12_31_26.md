# CardSparky Task #2845 — Sport/Category Icon Audit (12/31/26)

Project **148**, task **#2845**. Code-based audit of the 23 current catalog category
icons, every material interface context that renders them, and the secondary My Cards icon
map. This document is the only artifact produced. **No application code, assets, database,
tracker record, or deployment was changed.**

External accessibility, platform, and licensing claims use current primary sources listed in
§13. Every external source was accessed **2026-12-31**. Source material is paraphrased.

---

## 1. Decision

**Use a context-sensitive hybrid, not one treatment everywhere.**

1. **Replace native emoji with a curated, self-hosted SVG subset in customer browse and
   navigation surfaces** where a stable visual cue improves scanning: Home favorites/recent,
   Set Explorer category chips, Research's admin category picker, and the public catalog hub.
   Keep the visible category label beside every icon.
2. **Remove category icons from native selects, dense tables, analytics/report rows, and page
   headings.** Text is clearer there, saves horizontal space, prevents redundant screen-reader
   output, and avoids emoji inside `<option>` text.
3. **Resolve the nine specifically ambiguous categories deliberately:** use a curated boxing
   glove for Boxing; commission or draw small custom symbols, not illustrations, for UFC/MMA,
   Wrestling, Misc Sports, Multi Sport, Gaming, Magic, Non-Sports, and Funko. If a tested
   16–24px symbol cannot be recognized without its label, use text only. Pokémon and Yu-Gi-Oh
   also need custom, legally reviewed treatment because their current cues depend on brand
   associations.
4. **Retire `src/utils/sportImages.js` and its box fallback during migration.** It conflicts
   with the canonical map and does not cover all 23 categories. Consolidate metadata in one
   source of truth, but do not put React/SVG markup into server-imported configuration.
5. **Do not use league, promotion, game, team, character, mascot, card-back, or product logos.**
   Use generic category concepts and retain brand names only as taxonomy labels subject to
   normal legal review.

**Overall recommendation by audience**

| Context | Customer experience | Admin experience |
|---|---|---|
| Browse cards/chips and saved/recent shortcuts | **Replace** emoji with SVG; label always visible | **Replace** emoji with the same SVG subset; label always visible |
| Native selects and autocomplete option text | **Remove** icons; text only | **Remove** icons; text only |
| Dense result/analytics/completeness tables | **Remove** icons; text only | **Remove** icons; text only |
| Page/section headings | **Remove** category icons; heading text is sufficient | **Remove** category icons |
| Public catalog hub cards | **Replace** with SVG when the static pipeline can embed it accessibly | Same public output |
| Public per-category `<h1>` | **Remove** icon | Same public output |
| Unknown/unmapped category | **Text-only fallback**, never 📦 | **Text-only fallback**, plus a nonvisual data-quality warning if useful |

This preserves the scanning benefit where it is real and removes decoration where it becomes
noise. It also avoids forcing one weak metaphor to carry a taxonomy whose hardest categories
are abstract, mixed, or brand-defined.

---

## 2. What exists now

### 2.1 Canonical map: 23 entries

`src/config/sports.js:1-25` defines all 23 research/catalog categories and their emoji. It
also defines three groups totaling 8 Main Sports, 9 Other Sports, and 6 Gaming & Other
(`src/config/sports.js:27-31`). `SPORT_MAP`, labels, database names, and table allowlists are
derived from that object (`src/config/sports.js:34-41`). The same module is imported by the
browser, server, migrations, and prerender scripts, so changing its value shape requires care.

### 2.2 Conflicting secondary map

`src/utils/sportImages.js:6-23` contains a second map with **16 entries**, only **69.6%** of
the canonical 23. It omits Misc Sports, Multi Sport, Cricket, Rugby, Softball, Gaming, and
Non-Sports. `getSportImage()` falls back to 📦 (`src/utils/sportImages.js:25-27`). That fallback
means an unknown sport is presented as a package, which communicates inventory/shipping rather
than “category unavailable.”

The two maps disagree on five categories:

| Category | Canonical map | My Cards map | Effect |
|---|---:|---:|---|
| Boxing | 🥋 | 🥊 | Martial-arts uniform versus boxing glove |
| Pokémon | ⚡ | 🎮 | Brand-associated bolt versus generic video gaming |
| Magic | 🧙 | ✨ | Wizard versus sparkles |
| Yu-Gi-Oh | 👁️ | 🃏 | Eye versus joker card |
| Funko | 🧸 | 🎭 | Teddy bear versus theater masks |

The secondary map is used in one live render site, My Cards' All Card Summary
(`src/pages/mycards/AllCardSummary.jsx:5,218-221`). Its `getSportColor()` map is not imported
anywhere in current `src/`; it is dead metadata. If activated, hardcoded black, yellow, and
other colors (`src/utils/sportImages.js:29-49`) would also require light/dark contrast review.

There is also a compatibility boundary hidden by the label mismatch: the secondary map and
`src/constants/cardFields.js` use `YuGiOh`, while the canonical catalog label is `Yu-Gi-Oh`.
Before retiring the secondary map, normalize or alias both stored My Cards label forms to one
stable category key and test existing holdings under both forms. This is a compatibility
migration, not permission to rename product taxonomy as part of the visual icon work.

### 2.3 Rendering model and measured usage

The canonical emoji are rendered through **14 JSX expressions across 11 source files**, plus
**two public prerender templates**. The secondary map adds **one** live JSX expression. That is
**17 material render surfaces** in source/template terms, not 17 simultaneous icons.

Nine canonical surfaces can enumerate all 23 categories: Research picker, Set Explorer,
Advanced Search select, Set Catalog Sync, Set-card Importer, Release Calendar select, Custom
Reports select, Cross-Sport table, and Catalog Completeness table. The other surfaces are
conditional on selection, favorites/recent activity, search results, top-eight rank, or build
data.

Five surfaces put emoji directly in native `<option>` text. Nine surfaces put a raw emoji next
to a visible label in buttons, headings, charts, or tables. None of the category emoji spans
has `aria-hidden="true"`. No current category is icon-only.

Current generated output is narrower than template capacity: `dist/catalog/index.html:36`
contains only Baseball and Pokémon, and the only generated category pages are Baseball and
Pokémon. The generator can emit any of the 23 when its database has data and is reachable at
build time (`scripts/prerender-catalog.js:159-175,217-228`).

### 2.4 Complete context inventory

| # | Surface and audience | Current rendering and measurement | Source | Recommendation |
|---:|---|---|---|---|
| 1 | Home Favorites, customer/member | Conditional favorites; emoji at **1.5rem/24px** beside label and DB name | `src/pages/HomePage.jsx:95-125` | SVG 24px, decorative, retain label |
| 2 | Home Continue Where You Left Off, customer/member | Up to **6** recent categories; emoji at **1.5rem/24px** | `src/pages/HomePage.jsx:194-224` | SVG 24px, decorative, retain label |
| 3 | Research category picker, admin | All **23** in three grids; emoji **1.1rem/17.6px**, label 14.4px, DB 11.5px | `src/pages/research/ResearchPage.jsx:45-79` | SVG 20px; retain because it supports repeated admin scanning |
| 4 | Research category page heading, admin | One raw emoji in `<h2>`; no separate sizing/alignment rule | `src/pages/research/ResearchPage.jsx:32-40`; `src/pages/research/SportPage.jsx:63-68` | Text-only heading |
| 5 | Set Explorer category chips, customer | All **23**, grouped 8/9/6 and wrapping; 12.8px text, 6px gap, ~7.2px × 13.6px padding | `src/pages/research/SetExplorerPage.jsx:154-180` | SVG 18–20px; retain label; add selected semantics |
| 6 | Advanced Search category select, Premier customer | All **23** as emoji-prefixed native options | `src/pages/AdvancedSearchPage.jsx:77-82` | Text-only options |
| 7 | Advanced Search result table, Premier customer | Conditional result rows; unsized emoji in a **120px-min** Sport column | `src/pages/AdvancedSearchPage.jsx:141-162` | Text-only table cells |
| 8 | Release Calendar category select, customer tool | All **23** as emoji-prefixed native options | `src/pages/ReleaseCalendarPage.jsx:38-45` | Text-only options |
| 9 | Analysis Custom Reports select, Elite customer/admin | All **23** as emoji-prefixed native options | `src/pages/analysis/CustomReports.jsx:55-69` | Text-only options |
| 10 | Set Catalog Sync select, admin | All **23** as emoji-prefixed native options; component describes itself as admin tool | `src/pages/research/SetCatalogSync.jsx:5-15,50-68` | Text-only options |
| 11 | Set-card Importer select, dormant admin code | All **23** as emoji-prefixed native options; component has no importer/render caller in current `src/` | `src/pages/research/SetCardImporter.jsx:84-104` | Text-only before it is mounted; do not migrate dead UI first |
| 12 | Cross-Sport “Top Sports by Total Value,” Elite customer/admin | Top **8** rows; unsized emoji plus label in fixed **130px** region | `src/pages/analysis/CrossSportAnalytics.jsx:88-98` | Text-only; space belongs to label/value |
| 13 | Cross-Sport analytics table, Elite customer/admin | Up to all **23**; unsized emoji in 160px-min Sport column | `src/pages/analysis/CrossSportAnalytics.jsx:109-136` | Text-only table cells |
| 14 | Catalog Completeness table, Elite customer/admin | Up to all **23**; unsized emoji in 160px-min Sport column | `src/pages/analysis/SetCompletionTracker.jsx:120-157` | Text-only table cells |
| 15 | My Cards All Card Summary, customer | Conditional collection rows; legacy-map emoji **1.2rem/19.2px**; row itself has category `aria-label` | `src/pages/mycards/AllCardSummary.jsx:205-221` | Text-only table; retire legacy map |
| 16 | Public catalog hub | One icon per category with build data; currently **2** cards; raw emoji is part of `<strong>` text | `scripts/prerender-catalog.js:308-317`; `dist/catalog/index.html:35-37` | SVG 20–24px if static template gains a safe icon component; otherwise text only |
| 17 | Public per-category catalog heading | One raw emoji in `<h1>` per generated category page | `scripts/prerender-catalog.js:217-228`; `dist/catalog/baseball/index.html:37`; `dist/catalog/pokemon/index.html:37` | Text-only `<h1>` |

**Related but not category-icon contexts:** Wishlist imports only `SPORTS_LIST` and renders
text options (`src/components/Wishlist.jsx:19,354`); Add Cards and My Cards filters derive text
options from `ALL_SPORTS` (`src/constants/cardFields.js:61-80`). They should remain text-only.

---

## 3. Evaluation

### 3.1 Recognition and ambiguity

The direct ball/equipment icons for Baseball, Basketball, Football, Soccer, Hockey, Cricket,
Golf, Rugby, Softball, and Tennis have strong object-to-label correspondence. Racing and
Formula 1 are understandable with labels but overlap as adjacent motorsport concepts.

Recognition degrades where the category is an organization/brand, a broad bucket, or a card
market rather than a physical sport:

- **UFC:** 🥊 means boxing and duplicates the legacy Boxing glyph. The database is MMA
  (`tex7275_MMA`), while the visible label is the UFC promotion name
  (`src/config/sports.js:7`). A glove cannot distinguish MMA from Boxing.
- **Boxing:** canonical 🥋 is Unicode's martial-arts uniform concept, not boxing equipment, and
  directly conflicts with the legacy 🥊 mapping.
- **Wrestling:** 🤼 reads as amateur/Olympic grappling. Card collectors may expect professional
  wrestling, whose most useful generic cue is a ring/ropes, not two grapplers.
- **Misc Sports:** 🏅 means medal/award. It does not communicate “other categories.”
- **Multi Sport:** 🎽 means running shirt/athletics. It does not communicate a product spanning
  several sports.
- **Gaming:** 🎮 strongly suggests video games. The database/category meaning is not documented
  in the UI, so this may misclassify tabletop gaming or gaming-related cards.
- **Magic:** 🧙 means a wizard and can be read as fantasy generally. The inventory service calls
  the category “Magic: The Gathering” (`src/services/inventoryService.js:30`), but the canonical
  label is only “Magic.”
- **Non-Sports:** 🃏 means joker/playing card, not entertainment, historical, celebrity, or
  other non-sports trading cards.
- **Funko:** 🧸 means teddy bear; the legacy 🎭 means performing arts. Neither means vinyl
  figure/boxed collectible.

Pokémon and Yu-Gi-Oh have similar brand-defined ambiguity even though they were not singled out
in the task: ⚡ and 👁️ rely on brand associations rather than generic category meaning. They
should follow the same no-logo, label-always-visible rule.

### 3.2 Platform and OS rendering variance

All current category images are Unicode emoji rendered by the active OS/browser font stack;
CardSparky does not ship an emoji font (`src/styles/global.css:137-145`). Unicode states that
emoji shapes can vary significantly and that supported sequences can vary by platform [S1].
That matters here because style, fill, outline, apparent size, and baseline are controlled by
Apple/Google/Microsoft or another platform vendor rather than by CardSparky.

Two current values explicitly include variation selector U+FE0F (`🏎️`, `👁️`), while others
use code points whose default presentation can be emoji. The result may still be a color emoji,
text-like glyph, or unsupported/fallback glyph depending on platform/font support. This audit
did not run a screenshot matrix, so it does not claim a specific current browser failure.

**Assessment:** platform variance is acceptable for conversational decoration, but not for a
repeated product taxonomy. SVG fixes geometry, stroke/fill, baseline, and fallback ownership.

### 3.3 Brand consistency and information density

CardSparky's UI defines a navy/amber brand, rounded 10–16px radii, and Plus Jakarta Sans/Inter
typography (`src/styles/global.css:13-23,61-74,137-170`). Native emoji introduce an unrelated
multi-color, vendor-specific illustration system. The current category icons also range from
17.6px in Research, 19.2px in My Cards, 24px on Home, inherited table text around 13px, and
inherited heading size around 22px. There is no shared icon box or optical-alignment rule.

Icons improve scan speed in broad browse grids only when the concepts are distinguishable. In
five selects and four dense data/table contexts, all 23 colorful prefixes increase visual
noise and consume space without replacing the visible label. Shared tables deliberately become
at least 600px wide on mobile (`src/styles/global.css:1080-1104,1299-1319`), so table icons
make an already constrained first column worse.

### 3.4 Accessibility and screen-reader behavior

Every current category icon has adjacent visible text, so the icon is redundant rather than
the only category name. WCAG 2.2 requires decorative non-text content to be ignorable by
assistive technology [S2], and W3C's image guidance says an image already described by adjacent
text needs no repeated alternative [S6]. Current raw emoji text nodes are not explicitly
hidden in any of the inventoried category render sites. Exact spoken output depends on the
browser/assistive-technology combination and must be tested; source alone cannot establish the
announcement string.

The fix is straightforward for normal DOM contexts: put the icon in its own nonfocusable span
or SVG and set `aria-hidden="true"`. WAI-ARIA defines `aria-hidden` as controlling exposure to
accessibility APIs [S7]. Never put `aria-hidden` on the button, link, chip, heading, or table
cell itself because that would also hide useful descendants.

Native options are different. The emoji and label are one text string, for example
`{s.icon} {s.label}` (`src/pages/AdvancedSearchPage.jsx:81`). There is no child icon element to
hide independently. Text-only `<option>` content is the clean standard.

Set Explorer also indicates selection only by changing background and text color and has no
`aria-pressed`/selected state (`src/pages/research/SetExplorerPage.jsx:164-175`). WCAG says color
must not be the only visual means of distinguishing a state [S3]. Add `aria-pressed`, and add a
non-color cue such as a checkmark or 2px inset outline; the SVG remains decorative.

### 3.5 Color dependence and dark mode

Category identity is not currently color-only because every emoji is paired with a text label.
That is good and must remain true. However, multi-color emoji do not use `currentColor`, so the
manual dark theme cannot adjust their contrast. Unicode notes that emoji may need a contrasting
border to remain distinct on differently colored backgrounds [S1]. CardSparky does not supply
such an icon treatment.

The app switches dark mode through `data-theme` and remaps surface/text tokens
(`src/App.jsx:83-88`; `src/styles/global.css:94-133`). A monochrome SVG using `currentColor`
will follow those tokens. For selected blue chips, explicitly set icon and text to the same
verified white/current color. Meaningful graphics and component-state indicators should meet
3:1 against adjacent colors under WCAG 2.2 [S4]. Although the proposed adjacent text makes the
category SVG decorative, using 3:1 remains the safer product rule.

Do not revive `getSportColor()` as a category-identity system. It is unused, hardcoded, and
would create an extra light/dark/color-vision burden. Category labels and shapes, not hue,
should carry meaning.

### 3.6 Mobile

Set Explorer responsibly wraps chips rather than creating a horizontal icon strip
(`src/pages/research/SetExplorerPage.jsx:154-180`). At phone widths, however, 23 controls across
three groups become a long, visually dense block. Its group headings are only 0.62rem (~9.9px),
and several ambiguous emoji do not repay the density. Keep compact SVG only in these chips;
do not enlarge them into illustrations.

The chip's existing line height plus vertical padding appears likely to exceed the WCAG 2.2 AA
24×24 CSS-pixel minimum, but this must be measured in a browser. WCAG allows either a 24×24
pointer target or sufficient spacing [S5]; that rule is the compliance floor, not CardSparky's
product default. Adopt a shared CardSparky product target of **44px minimum height** for category
chips/cards on coarse pointers and mobile, including admin surfaces. Research's compact admin
grid may use a **36px minimum only in its precise-pointer layout**, provided every target still
satisfies WCAG 2.5.8's 24px minimum, spacing rule, or another listed exception.

At 320px CSS width, acceptance testing must verify: no page-level horizontal overflow; no icon
clipping; labels wrap or truncate predictably; selected state remains visible without color;
200% zoom does not overlap; and category controls retain their hit area. For the four table
contexts, text-only labels are the best mobile optimization.

---

## 4. Option comparison

| Option | Recognition | Cross-platform consistency | Accessibility | Brand fit | Density | Cost/risk | Decision |
|---|---|---|---|---|---|---|---|
| Retain native emoji | Good for literal sports; poor for abstract/brand buckets | **Poor**; vendor glyphs and support vary [S1] | Can work beside text, but current raw text can create redundant output; options cannot hide glyph separately | Poor; uncontrolled color/style | Noisy in tables/selects | Lowest implementation cost; continuing taxonomy debt | **Do not retain as the product system** |
| Curated SVG icon set | Good where a matching sport symbol exists | **High** when self-hosted and pinned | Strong; decorative SVG can be hidden, `currentColor` can adapt, dimensions are controlled | Strong if one family/weight is used | Good at 16–24px | Moderate; requires license inventory and custom gaps | **Primary choice for browse/navigation** |
| Custom illustrations | Potentially excellent at large sizes | High | Requires alt/hidden policy and small-size testing | Can be highly branded | Poor in chips/tables; detail disappears | Highest design, legal, maintenance, and QA cost | **Do not use illustrations; use custom 24px symbols only for gaps** |
| Text only | Highest semantic clarity | High | Best default | Neutral and consistent | Best in dense UI | Lowest visual implementation risk | **Primary choice for selects, tables, reports, headings, and fallback** |

### Preferred visual direction

Start with a small **Material Symbols Rounded** SVG subset because Google's official guide
identifies Material Symbols as Apache-2.0 licensed [S8] and the family has broad sports
coverage. Self-host only approved SVG paths; do not load the whole variable font or a remote
icon service. Use one optical size/fill policy and one viewBox.

Lucide is an acceptable alternative for generic UI concepts and is ISC licensed [S9], but it
has weaker sport-specific coverage, so mixing it ad hoc with a sports family would recreate
style drift. If Material Symbols cannot cover at least the direct sport categories with one
coherent style, commission the entire 23-symbol set instead of combining several unrelated
libraries.

---

## 5. Per-category recommendation matrix

“Browse” means Home, Set Explorer, Research picker, and public hub. “Dense/admin” means selects,
tables, reports, headings, and maintenance controls.

| # | Category | Current | Recognition / risk | Browse recommendation | Dense/admin recommendation | Disposition |
|---:|---|:---:|---|---|---|---|
| 1 | Baseball | ⚾ | High; literal equipment | Curated baseball symbol | Text only | **Replace** |
| 2 | Basketball | 🏀 | High | Curated basketball symbol | Text only | **Replace** |
| 3 | Football | 🏈 | High in U.S.; label resolves football-code ambiguity | Curated American-football symbol | Text only | **Replace** |
| 4 | Soccer | ⚽ | High | Curated soccer-ball symbol | Text only | **Replace** |
| 5 | Hockey | 🏒 | High | Curated hockey stick/puck symbol | Text only | **Replace** |
| 6 | UFC | 🥊 | **Low:** duplicates Boxing; promotion name while DB is MMA | Custom neutral octagon + opposing glove/figure cue; never UFC logo. Consider future visible label “MMA / UFC” after taxonomy review | Text only | **Replace urgently** |
| 7 | Wrestling | 🤼 | **Medium-low:** reads amateur/Olympic, not necessarily pro wrestling | Custom neutral ring/ropes symbol; no promotion logo or wrestler likeness | Text only | **Replace urgently** |
| 8 | Racing | 🏎️ | Medium-high; overlaps Formula 1 | Curated race-car/motorsport symbol | Text only | **Replace** |
| 9 | Misc Sports | 🏅 | **Low:** medal means award, not miscellaneous | Custom mixed-sports/grid symbol, or text only if it fails recognition testing | Text only | **Replace or remove** |
| 10 | Multi Sport | 🎽 | **Low:** running shirt means athletics | Custom stacked-card + multiple-ball/field-mark symbol; test against Misc Sports | Text only | **Replace or remove** |
| 11 | Boxing | 🥋 | **Incorrect:** martial-arts uniform; conflicts with legacy map | Curated boxing glove symbol, visually distinct from UFC/MMA | Text only | **Replace urgently** |
| 12 | Cricket | 🏏 | High | Curated bat/wicket symbol | Text only | **Replace** |
| 13 | Formula 1 | 🏁 | Medium-high with label; flag is generic motorsport | Curated checkered-flag symbol, distinct from Racing's car | Text only | **Replace** |
| 14 | Golf | ⛳ | High | Curated flag/club/ball symbol | Text only | **Replace** |
| 15 | Rugby | 🏉 | High with label | Curated rugby-ball symbol; do not reuse American-football path | Text only | **Replace** |
| 16 | Softball | 🥎 | Medium-high; close to Baseball at small monochrome size | Custom softball/seam symbol; label is mandatory | Text only | **Replace** |
| 17 | Tennis | 🎾 | High | Curated tennis-ball/racket symbol | Text only | **Replace** |
| 18 | Gaming | 🎮 | **Ambiguous scope:** clearly video gaming, possibly wrong for gaming cards | First define category scope. If digital gaming cards, custom card + controller; if broader tabletop, custom cards + token/die | Text only | **Replace after taxonomy decision** |
| 19 | Magic | 🧙 | **Low:** generic fantasy/person; legacy map also conflicts | Custom generic trading-card + sparkle symbol; no mana/Planeswalker/card-back mark. Keep full visible label where feasible | Text only | **Replace urgently** |
| 20 | Pokémon | ⚡ | Medium only through brand association; not a generic category symbol | Custom generic creature-card/paw symbol after legal review; no character, Poké Ball, logo, or card back | Text only | **Replace** |
| 21 | Non-Sports | 🃏 | **Low:** joker means playing cards | Custom trading-card + film/star/history cue; validate with entertainment-card collectors | Text only | **Replace urgently** |
| 22 | Yu-Gi-Oh | 👁️ | Low without brand association; legacy map conflicts | Custom generic duel/two-card symbol after legal review; no Eye/logo/character/card back | Text only | **Replace** |
| 23 | Funko | 🧸 | **Low:** teddy bear; legacy theater masks also wrong | Custom neutral boxed-figurine silhouette after legal review; avoid Funko crown/logo and distinctive character likenesses | Text only | **Replace urgently** |

### Required ambiguity test

Before approving symbols for the nine categories specifically named in the task—UFC, Boxing,
Wrestling, Misc Sports, Multi Sport, Gaming, Magic, Non-Sports, and Funko—show each unlabeled
at 24px to at least five collectors and five nonexpert users on light and dark surfaces.
Pokémon and Yu-Gi-Oh custom concepts should undergo the same test. Record the first
interpretation. A custom or curated symbol passes only if:

- at least **8/10** participants identify the intended broad category or a safe synonym;
- no more than **1/10** confuses UFC with Boxing, Misc Sports with Multi Sport, or Gaming with
  Magic/another TCG;
- all participants can still complete the labeled task, because labels remain primary.

If an icon fails, use text only rather than iterating toward a logo or overly detailed picture.

---

## 6. Accessible labeling standard

### 6.1 Labeled category control or content

The visible text is the accessible name. The icon is decorative.

```jsx
<button aria-pressed={selected}>
  <CategoryIcon categoryKey={key} aria-hidden="true" />
  <span>{category.label}</span>
</button>
```

SVG contract:

```jsx
<svg
  aria-hidden="true"
  focusable="false"
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="currentColor"
>
  …
</svg>
```

Rules:

1. Every category icon in this system is decorative because visible adjacent text is mandatory.
2. Set `aria-hidden="true"` on the icon element only. Add `focusable="false"` for defensive
   compatibility. Do not add `<title>` or `role="img"` to decorative SVG.
3. Never hide the parent button/link/heading/cell. Never make the SVG focusable or clickable.
4. Do not add an `aria-label` that repeats visible text unless the visible text cannot produce
   a correct control name. Prefer the native visible label.
5. For an icon-only control outside this category system, label the **control** with its action,
   for example `aria-label="Choose Baseball"`, and hide the icon. Do not label it merely
   “Baseball icon.”
6. Native `<option>` items are text only: `<option value="ufc">UFC</option>`.
7. Public static markup should use text only until the generator can emit inline decorative SVG
   with `aria-hidden="true"`; do not inject untrusted SVG strings.
8. Unknown keys render the visible raw category label and no icon. Log/measure unknown keys in
   development or admin telemetry, not in the customer's accessible name.

### 6.2 Selected-state standard

For Set Explorer-style single-select chips:

- set `aria-pressed="true|false"` or use a radio-group pattern if the control is formally a
  one-of-many input;
- use a checkmark, border, or weight change in addition to color;
- keep the category SVG `aria-hidden`;
- ensure focus indication and selected indication remain distinguishable in light, dark, forced
  colors, and 200% zoom.

---

## 7. Sizing, alignment, color, and fallback rules

### 7.1 Token sizes

| Token | CSS size | Use |
|---|---:|---|
| `--category-icon-sm` | 16px | Compact admin metadata only; not a touch target by itself |
| `--category-icon-md` | 20px | Chips and compact browse cards; default |
| `--category-icon-lg` | 24px | Home/public browse cards |
| `--category-icon-xl` | 28px | Reserved for empty states/large promotional browse; not headings by default |

Do not size category SVGs through inherited emoji `font-size`. Give the wrapper a fixed square.

### 7.2 Geometry and alignment

- One `viewBox="0 0 24 24"` for every icon.
- One family-wide treatment: either filled or outlined. If outlined, use the same nominal stroke
  (recommended 1.75–2 at 24px), round caps/joins, and optical padding.
- Wrapper: `inline-size` and `block-size` from the token; `display:inline-flex`;
  `align-items:center`; `justify-content:center`; `flex:0 0 auto`; `line-height:0`.
- In a text line, use `vertical-align:-0.125em`. In buttons/cards, use flex alignment and an
  8px gap rather than ad hoc margins.
- Do not stretch by setting only width or only height. Do not rasterize at CSS sizes.
- Test at 16, 20, 24, 32, 200% zoom, and device-pixel ratios 1 and 2. Fine details that vanish at
  16px must be removed, not sharpened with color.

### 7.3 Color and theme

- Default to one color via `currentColor`; category identity must not depend on hue.
- Neutral/unselected icon uses the same accessible text color as its label.
- Selected chip uses the same foreground as its label plus a non-color selected cue.
- Do not assign 23 category brand colors. Do not use gradients or multi-color illustrations in
  tables/chips.
- Verify at least 3:1 when the icon or selected-state graphic is necessary to recognize a
  component/state [S4], even though adjacent category text makes the category icon redundant.

### 7.4 Fallback

1. Prefer inline, compiled SVG components, eliminating network/image-load failure.
2. If the category key is missing or icon import fails, render **label only** without reserving a
   blank gap.
3. Do not fall back to emoji; that reintroduces platform variance and duplicate announcements.
4. Do not use 📦. If a generic visual is absolutely required in a browse grid, use the same
   licensed generic trading-cards SVG for all unknowns and keep the label.
5. Never infer a branded icon from user-entered category text.

---

## 8. Licensing and brand guidance

This section is implementation guidance, not legal advice.

### Curated set

- Material Symbols are offered under Apache License 2.0 [S8]. Pin the exact upstream version or
  commit; record each selected upstream icon name; store the Apache license and any applicable
  NOTICE/attribution material with third-party notices; mark modified files. Apache 2.0 does
  not grant trademark rights, as its own license states.
- Lucide is ISC licensed, with some listed Feather-derived icons under MIT; both require the
  applicable copyright/permission notice to remain in copies [S9]. If Lucide is used, preserve
  both notices where relevant.
- Do not copy a glyph from the OS emoji artwork into SVG. If a consistent emoji font were ever
  considered, Google's Noto Emoji repository currently uses SIL OFL 1.1 [S12], whose font and
  redistribution conditions must be preserved. Noto still does not solve this audit's
  ambiguity/density problem, so it is not recommended.

Maintain `THIRD_PARTY_NOTICES.md` (or the repository's chosen equivalent) with: library,
version/commit, icon names, files, modifications, license URL, local license path, and review
date. Recheck the upstream license before every icon-version update.

### Custom symbols

The U.S. Copyright Office explains that commissioned work-made-for-hire status applies only in
specified circumstances and requires an express written agreement for eligible commissioned
works [S10]. The design agreement should therefore include, with counsel's review:

- deliverables and editable vector source files;
- an express assignment of all needed copyright rights as a fallback, not only “work made for
  hire” wording;
- worldwide, perpetual rights to use, modify, sublicense, and distribute;
- creator warranty that work is original and does not copy an icon set, logo, character, card
  back, or product trade dress;
- disclosure/license of any third-party components;
- permission to create dark-mode, simplified, and animated derivatives if desired;
- delivery of a license/ownership manifest.

### Trademarks and category brands

USPTO guidance explains that confusingly similar marks on related goods/services can cause
customers to believe they share a source [S11]. Category icons should therefore be generic and
must not imply sponsorship. In particular:

- no UFC octagon/logo treatment copied from promotion branding;
- no Formula 1/F1 logo;
- no Pokémon characters, Poké Ball, logo, lightning-tail silhouette, or card back;
- no Magic mana/Planeswalker symbols or card back;
- no Yu-Gi-Oh logo, Eye/device mark, character, or card back;
- no Funko crown/logo, named character likeness, or copied box design;
- no league, team, manufacturer, or wrestling-promotion marks.

Run final custom concepts through brand/trademark clearance before release. The safest symbols
represent the generic activity or product format and rely on adjacent text for specificity.

---

## 9. Migration plan

No migration was performed as part of this task.

### Phase 0 — taxonomy and measurement

1. Confirm what `Gaming`, `Magic`, `Non-Sports`, `Misc Sports`, and `Multi Sport` contain with
   representative records and owners. Resolve whether the visible UFC label should become
   “MMA / UFC” and Magic should become “Magic: The Gathering.” Treat renames as a separate
   data/product task because labels may be stored or queried.
2. Instrument or query route analytics to rank the 17 surfaces. Do not use the dormant
   Set-card Importer as a launch blocker.
3. Capture baseline screenshots and accessibility-tree output on supported browser/OS pairs.

### Phase 1 — design and licensing

1. Choose one SVG family and pin a version/commit.
2. Produce a 23-row asset manifest mapping stable category keys to licensed asset names or
   custom source files.
3. Design custom 24px symbols for uncovered/ambiguous categories on the same grid/weight.
4. Run the §5 ambiguity test and legal review. Failed icons become text-only.
5. Add license/NOTICE files and the third-party manifest before assets enter production.

### Phase 2 — architecture

1. Keep serializable catalog metadata in `src/config/sports.js` because Node server and scripts
   import it (`server.js:26,2727-2792`; `scripts/prerender-catalog.js:26`). Store a stable
   `iconKey` string there, not JSX or imported SVG modules.
2. Define stable category keys at the My Cards boundary. Normalize or alias both stored
   `YuGiOh` and `Yu-Gi-Oh` labels to the same key before removing the secondary map, and add
   migration/regression fixtures for holdings stored under each form. Do not rename either
   product taxonomy or stored labels as part of this visual migration.
3. Create a browser-only `CategoryIcon` component/registry that maps `iconKey` to compiled,
   inline SVG. Unknown key returns `null`.
4. Add shared category icon size/alignment tokens and a labeled `CategoryChip`/`CategoryLabel`
   primitive.
5. Add a static-safe SVG mapping only if the prerender pipeline can emit audited inline markup;
   otherwise keep public templates text-only.

### Phase 3 — low-risk removals first

1. Remove emoji from the five native selects.
2. Remove category icons from Advanced Search results, Cross-Sport chart/table, Catalog
   Completeness, My Cards summary, and category headings.
3. Replace public per-category `<h1>` emoji with text.
4. Verify labels, sorting, filtering, CSV exports, and API payloads are unchanged.

### Phase 4 — browse replacement

1. Replace Home favorites/recent, Set Explorer chips, Research picker, and public catalog hub.
2. Add `aria-hidden`, fixed sizing, and text-only fallback.
3. Add `aria-pressed` plus a non-color selected cue to Set Explorer.
4. Remove `src/utils/sportImages.js` only after its single consumer is migrated and repository
   search confirms no imports.
5. Remove canonical `icon` payloads from analysis/search APIs only in a separately reviewed API
   cleanup. Leaving unused fields temporarily is safer than coupling the visual migration to an
   API contract change.

### Phase 5 — validate and release

1. Run unit/component, accessibility, visual-regression, build, and static-prerender checks.
2. Release behind a visual feature flag or by one surface at a time: selects/tables → admin
   Research → Set Explorer → Home/public catalog.
3. Monitor unknown icon keys, layout shift, category selection, search/filter completion, and
   support feedback. Rollback is text-only, not emoji.

---

## 10. Acceptance criteria

### Inventory and consistency

- [ ] Exactly 23 canonical category keys have an explicit outcome: SVG or intentional text only.
- [ ] Stored My Cards labels `YuGiOh` and `Yu-Gi-Oh` both normalize or alias to the same stable
      category key; fixtures for both forms resolve existing holdings without an unknown fallback.
      This visual migration does not rename product taxonomy or stored labels.
- [ ] There is one metadata source; no second glyph map or generic 📦 category fallback remains.
- [ ] Repository search finds no category emoji in current category metadata/rendering. Unrelated
      decorative emoji elsewhere are outside this task.
- [ ] Every shipped SVG is in the asset/license manifest with source, version, and license.
- [ ] No shipped category symbol contains unlicensed league/team/promotion/game/character/product
      branding.

### Context behavior

- [ ] Home favorites/recent, Set Explorer, Research picker, and public hub use the approved SVG
      or intentional text-only fallback with visible labels.
- [ ] All five native selects contain category names only.
- [ ] Advanced Search results, Cross-Sport chart/table, Catalog Completeness, My Cards summary,
      and category headings are text only.
- [ ] Static build output contains no raw category emoji in catalog hub/category headings.
- [ ] Unknown category keys render the exact visible label without an empty icon slot or 📦.

### Accessibility

- [ ] Every category SVG beside text has `aria-hidden="true"` and `focusable="false"` and receives
      no tab stop.
- [ ] No parent control/content element is hidden from the accessibility tree.
- [ ] Every category control has a visible text label and an accessible name containing the
      category exactly once in the tested browser/AT combination.
- [ ] Set Explorer exposes selected state programmatically and visually without color alone.
- [ ] Keyboard focus remains visible; Enter/Space activation works where applicable.
- [ ] Meaningful icon/state graphics meet 3:1 against adjacent colors in both themes.
- [ ] Manual AT smoke tests pass on current VoiceOver + Safari (macOS/iOS), NVDA + Firefox or
      Chrome (Windows), and TalkBack + Chrome (Android). Record browser/OS/AT versions and actual
      announcements; automated checks alone are insufficient.

### Visual, dark mode, and mobile

- [ ] Every icon uses one 24×24 viewBox, approved family weight/fill, and fixed shared size token.
- [ ] No baseline jump, clipping, or layout shift at 16/20/24/28px, 200% zoom, or DPR 1/2.
- [ ] Light, dark, selected, hover, focus, disabled, and forced-colors states remain legible.
- [ ] No category depends on color to distinguish it from another category.
- [ ] At 320, 375, 768, and 1024 CSS pixels there is no page-level horizontal overflow caused
      by category icons, and labels do not overlap controls.
- [ ] On coarse pointers and mobile, customer and admin category controls are at least 44px high
      by CardSparky product policy. A compact 36px Research admin control is allowed only in the
      precise-pointer layout. Every target still satisfies WCAG 2.5.8's 24px minimum, spacing
      rule, or another listed exception [S5].
- [ ] The nine ambiguous categories pass the §5 recognition test or ship text only.

### Regression and performance

- [ ] Category key, label, DB/table mapping, sorting, filtering, search requests, saved favorites,
      recent views, and API authorization behavior are unchanged.
- [ ] `npm run build` and relevant tests pass; prerender output is inspected.
- [ ] The SVG solution self-hosts a small subset, adds no render-blocking remote font request,
      and does not load the entire icon library.
- [ ] No customer-visible broken-image indicator appears with assets blocked or an unknown key.

---

## 11. Priority and effort

| Priority | Work | Why |
|---|---|---|
| P0 | Decide ambiguous taxonomy and no-logo constraints | An asset cannot fix an undefined category |
| P0 | Remove icons from native options and hide/remove redundant accessible glyphs | Small change, broad clarity/a11y benefit |
| P1 | Fix UFC/Boxing/Wrestling and selected-chip semantics | Highest confusion; current duplicates/incorrect metaphor |
| P1 | Introduce one browser-only SVG registry and shared sizing | Prevents a third divergent map |
| P1 | Replace browse surfaces; remove dense-context icons | Delivers consistent product treatment |
| P2 | Custom symbols for Misc/Multi/Gaming/Magic/Non-Sports/Funko and branded TCG buckets | Needs research, testing, and legal review |
| P2 | Update public prerender templates and notices | Public consistency and licensing hygiene |
| P3 | Remove unused icon fields from APIs/dead code | Cleanup only after UI contract is stable |

Indicative effort: **2–3 engineering days** for architecture and context migration after assets
are approved; **3–5 design/research days** for a coherent custom subset and recognition tests;
legal review timing is separate. A full 23-icon custom family costs more but may be preferable
to mixing incompatible sets.

---

## 12. Audit limits

- This was a static source and generated-output audit. No production analytics, database records,
  live deployment, browser screenshot grid, or assistive-technology session was available.
- Sizes inferred from `rem` use the normal 16px root assumption; acceptance requires computed
  browser measurement.
- The audit assesses icon meaning from category labels and nearby code. Gaming/Misc/Multi/
  Non-Sports taxonomy contents require owner/data confirmation.
- Legal guidance identifies licensing/trademark review steps but is not a legal opinion.
- `SetCardImporter.jsx` is inventoried because it is a material category-icon surface in current
  source, but repository search found no current mount/import caller.

---

## 13. Current primary sources

All accessed **2026-12-31**. External content below is paraphrased.

- **[S1] Unicode Consortium, Unicode Technical Standard #51, “Unicode Emoji,” current revision.**
  Emoji character shapes may vary significantly; supported sequences may vary by platform; the
  display section discusses contrast against backgrounds.
  https://unicode.org/reports/tr51/
- **[S2] W3C WAI, WCAG 2.2 Understanding SC 1.1.1, “Non-text Content.”** Decorative non-text
  content must be implemented so assistive technology can ignore it.
  https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html
- **[S3] W3C WAI, WCAG 2.2 Understanding SC 1.4.1, “Use of Color.”** Color cannot be the only
  visual means of distinguishing information or state.
  https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- **[S4] W3C WAI, WCAG 2.2 Understanding SC 1.4.11, “Non-text Contrast.”** Required component
  and graphical cues need at least 3:1 contrast against adjacent colors.
  https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- **[S5] W3C WAI, WCAG 2.2 Understanding SC 2.5.8, “Target Size (Minimum).”** Pointer targets
  must be at least 24×24 CSS pixels or satisfy a listed exception such as spacing.
  https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- **[S6] W3C WAI Images Tutorial, “Decorative Images.”** Images whose information is already
  supplied by adjacent text should not repeat that alternative.
  https://www.w3.org/WAI/tutorials/images/decorative/
- **[S7] W3C, WAI-ARIA 1.2, `aria-hidden`.** The state controls whether an element is exposed to
  an accessibility API.
  https://www.w3.org/TR/wai-aria-1.2/#aria-hidden
- **[S8] Google for Developers, “Material Symbols guide,” and official Material Design Icons
  Apache 2.0 license.**
  https://developers.google.com/fonts/docs/material_symbols
  https://github.com/google/material-design-icons/blob/master/LICENSE
- **[S9] Lucide, official license.** Lucide uses ISC, with identified Feather-derived icons under
  MIT and notice-retention conditions.
  https://lucide.dev/license
- **[S10] U.S. Copyright Office, Circular 30, “Works Made for Hire.”** The circular explains the
  employee and eligible commissioned-work routes and the written-agreement requirement.
  https://www.copyright.gov/circs/circ30.pdf
- **[S11] U.S. Patent and Trademark Office, “Likelihood of confusion.”** Similar marks on related
  goods/services can mislead consumers about source.
  https://www.uspto.gov/trademarks/search/likelihood-confusion
- **[S12] Google Noto Emoji, official SIL Open Font License 1.1.**
  https://github.com/googlefonts/noto-emoji/blob/main/LICENSE
