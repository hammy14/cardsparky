# CardSparky DB tables reference (12/27/26)

Project #137, task 2696 — answers idea bucket 377–385. For each table: original intent, where/if it's used today, and a keep-vs-drop recommendation. **Per approval: this documents only — nothing is dropped.**

## In active use (keep)

### card_price_history  (IndCards)
- **Intent:** per-card price snapshot series, owner-scoped — `(card_id, owner, ungraded_price, recorded_at)`.
- **Used:** written by `recordPriceHistory()` **only when a card's price changes** — an inline UngradedPrice edit or a price refresh (`server.js` ~1725, ~3425, ~3485). **Not** written on search/view. Read by Discover → Price Tracking (`PriceTracking.jsx`) and feeds Portfolio Benchmarking / Market Indexes / Predictive Pricing.
- **Answer to 377:** No — searching/viewing Individual Cards does not record a row; only an actual price change does.
- **Recommendation:** keep (core feature).

### card_audit_log  (IndCards)
- **Intent:** edit history/undo for card fields — `(card_id, owner, column_name, old_value, new_value, changed_at)`.
- **Used:** written on card field edits; read for the per-card history view; `old_value` powers revert for a whitelisted column set (`AUDIT_REVERTABLE`). `server.js` ~2725–2780.
- **Answer to 378:** it tracks who changed which card field, from what to what, and when — and enables undo.
- **Recommendation:** keep.

## Vestigial — not referenced in the CardSparky app code (candidates to drop later)

All of the following live in the **tex7275_ProjectTracker** database (an analytics/market-intelligence schema), **all currently 0 rows**, and have **no reads or writes anywhere in the CardSparky codebase** (grep of `server.js`, `routes/`, `src/`). They appear to be from an early, never-finished "market intelligence / competitor monitoring / demand forecasting" build.

| Table | Rows | Likely original intent | Used in CardSparky? | Could be useful later? |
|---|---|---|---|---|
| **card_valuations** (379) | 0 | Point-in-time computed valuations per card (a richer alternative to card_price_history). | No. | Overlaps card_price_history, which already serves this. Low future value as-is. |
| **card_valuation_history** (380) | 0 | Historical series of the above valuations. | No. | Duplicative of card_price_history. Low. |
| **competitor_listings** (381) | 0 | Catalogue of competitor/marketplace listings to compare against. | No. | Only if a competitor-pricing feature is built — not planned. |
| **competitor_monitoring** (382) | 0 | Config of which competitors/items to watch. | No. | Same as above. |
| **competitor_monitoring_log** (383) | 0 | Run log of the monitoring jobs. | No. | Same. |
| **competitor_price_history** (384) | 0 | Competitor price time-series. | No. | Same. |
| **demand_forecast** (385) | 0 | Demand/price forecasting output. | No. (A `marketTrendAnalysis` service references the string `'demand_forecast'` only as an in-memory Map key via `routes/ebayAdvanced.js`; it does not read/write this table.) | Our real forecasting is Predictive Pricing off card_price_history. Low. |

Note: there is also an empty **demand_forecasts** (plural) table alongside `demand_forecast` — a naming duplicate, equally unused.

## Recommendation
- **Keep:** `card_price_history`, `card_audit_log`.
- **Drop candidates (document now, drop later with explicit approval):** `card_valuations`, `card_valuation_history`, `competitor_listings`, `competitor_monitoring`, `competitor_monitoring_log`, `competitor_price_history`, `demand_forecast`, `demand_forecasts`. All are empty and unreferenced; dropping them would remove confusion (e.g. when browsing the DB in the Research tab) with zero functional impact.
- Before any drop: confirm nothing in the **Denick** admin/analytics side reads them (they live in the tracker DB), then drop in one reversible migration.
