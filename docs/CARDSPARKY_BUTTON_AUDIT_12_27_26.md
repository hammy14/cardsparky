# Button consistency audit + proposed system (12/27/26)

Project #137, task 2694 (idea 371): "buttons seem like tabs / inconsistent — review site-wide." Per approval this is an audit + a shared-style proposal (not a full site restyle).

## What's there today (class usage, approx counts)
| Class | ~uses | Notes |
|---|---|---|
| `btn-cancel` | 67 | Used as a generic/secondary button far beyond "cancel" (e.g. Refresh, Export, Map Unmapped) — the biggest source of confusion. |
| `btn-save` | 48 | Used as the generic primary action, not only "save". |
| `btn-primary` | 14 | The intended primary. |
| `btn-secondary` | 11 | The intended secondary. |
| `btn-close`, `btn-current`, `btn-small`, `btn-remove`, `btn-next`, `btn-back`, `price-search-btn`, `tools-nav-btn`, `toggle-btn`, `cps-search-btn`, `btn-void/track/subscribe/share/settings/select/reset/spinner` | 1–5 each | A long tail of one-off button classes with their own colors/sizes. |

**Problems**
1. **Semantics don't match names.** `btn-cancel`/`btn-save` are used as generic secondary/primary buttons, so color no longer signals intent.
2. **Buttons read like tabs.** Toolbar buttons (`btn-cancel` row in My Cards) are pill-shaped and same-colored as the tab/segmented controls, so users can't tell a filter tab from an action.
3. **Long tail of one-offs** → inconsistent height, padding, and color across pages.

## Proposed system (small, documented)
Four intents × two sizes, one shared stylesheet. Map existing classes to these instead of inventing more.

- **`.btn`** base (shared height, radius, padding, focus ring).
- Intent modifiers: **`.btn--primary`** (brand fill — the main action), **`.btn--secondary`** (outline/neutral — supporting actions), **`.btn--ghost`** (text-only — toolbar/low-emphasis), **`.btn--danger`** (destructive).
- Size modifiers: **`.btn--sm`** (toolbars), default (forms).
- Tabs are NOT buttons: standardize the segmented/tab control on one `.segmented`/`.tabs` style that is visually distinct from `.btn` (this is the fix for "buttons look like tabs").

Migration map: `btn-save` → `.btn .btn--primary`; `btn-cancel` (as a real cancel) → `.btn .btn--secondary`; `btn-cancel` (as a toolbar action like Refresh/Export) → `.btn .btn--ghost .btn--sm`; `btn-remove`/`btn-void` → `.btn --danger`; one-offs fold into the four intents.

## Status
**Implemented (project #138, task 2698):** the `.btn` base + `.btn--primary/secondary/ghost/danger` + `.btn--sm`/`.btn--block` and the `.segmented` sub-nav control now live in `src/styles/global.css`. The migration map below is the guide for task 2699 (swapping legacy `btn-save`/`btn-cancel`/one-offs to these). Until a call site is migrated it keeps its old class/look; new redesign chrome uses the new system directly.

## Scope of the audit
This section is the audit + proposal (no call-site changes here — that's 2699). The adjacent My Cards work in this project (Individual Cards Export dropdown, Purchase Name toggle) already leans toward the "toolbar = ghost/segmented, not pill-buttons" direction and can serve as the starting reference. Implementing the `.btn--*` system and migrating call sites is the follow-up below.

## Suggested follow-up tasks
- Add the `.btn`/`.btn--*` + `.segmented` system to the shared stylesheet with docs. [S]
- Site-wide mechanical migration of `btn-save`/`btn-cancel`/one-offs to the new classes; delete dead button classes. [M]
- Visual regression pass on key pages after migration. [S]
