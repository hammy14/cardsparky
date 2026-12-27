# Discover › Analysis + Price Tracking — verification notes (12/27/26)

Project #136, task 2687 (idea bucket 341/342).

## Is Discover › Analysis admin-only? — No.

The Analysis tab is defined in `src/context/AuthContext.jsx` as:

```js
{ key: 'data', label: 'Analysis', icon: '📊', locked: [] }
```

and belongs to the **Discover** group (`keys: ['setexplorer', 'search', 'data']`). With `locked: []` it is **available to all users** (a free Explorer/Discover tab), not restricted to admins. `accessibleTabs()` returns every tab for admins and the Explorer tabs for everyone else, so normal users see Analysis.

The admin-only analytics surface is a **different** tab: `research` — the catalog-building / QA workbench (Set Editor, Numbers, etc.), which is role-gated to admins. It's easy to confuse "Analysis" (public cross-sport analytics) with "Research" (admin-only). No gating change was needed; the current behavior is correct and intentional.

## Where does Discover › Price Tracking get its data?

`src/pages/analysis/PriceTracking.jsx` reads each card's **ungraded value over time from `card_price_history`** (owner-scoped), via:

- `GET /api/mycards/price-tracked` — the caller's cards that have recorded history
- `GET /api/mycards/price-tracking/:cardId` — the per-card snapshot series

`card_price_history` lives in the **IndCards** DB as `(card_id, owner, ungraded_price, recorded_at)`; rows are written when the scheduled/manual price refresh runs on mapped cards. This is the same snapshot table that powers Portfolio Benchmarking, Market Indexes, and Predictive Pricing.

## Outcome

- Analysis visibility: confirmed correct (public), no change.
- Price Tracking source: confirmed `card_price_history` (IndCards), documented.
