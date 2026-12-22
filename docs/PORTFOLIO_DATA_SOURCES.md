# Portfolio data-source spikes (tasks 2329, 2330, 2331)

Findings + recommendations for the external data the Investment Alerts, Market
Indexes, and Predictive features want. Covers what's free vs paid, what we
already have, and what needs approval/accounts.

---

## 2329 — Trending data (PriceCharting / eBay / other)

**Goal:** surface "what's hot" to drive alerts and discovery.

**What we already own**
- **PriceCharting / SportsCardsPro API** (keys configured). The product endpoint returns a **`sales-volume`** field and price tiers — volume + price delta over time is a legitimate trend signal.
- **`card_price_history`** (our own recorded prices) — compute per-card % change / slope as a trend score. This is the cleanest first source because it's ours and free.
- **eBay Browse API** (already wired at `/api/mycards/ebay-search`) — `ebay_active_count` is already stored on `CardValue`; a rising active-listing count can indicate attention.

**Recommendation (build, don't buy):**
Compute a **trending score** server-side from signals we already have:
`score = w1·(price % change from card_price_history) + w2·(PriceCharting sales-volume) + w3·(Δ eBay active count)`.
No new vendor needed. Paid trend products (below) aren't required for v1.

---

## 2330 — eBay APIs (sold comps + current listings)

| Need | eBay API | Status for us |
|---|---|---|
| **Current/active listings & asking prices** | **Browse API** | ✅ Available, already used (`/api/mycards/ebay-search`). Free with a dev account. |
| **Sold comps / price history** | **Marketplace Insights API** | ⚠️ Restricted — requires a special application and eBay approval. Per prior notes, eBay declined our request. Not available today. |
| (legacy sold) | Finding API | ❌ Deprecated/retired. |

**Recommendation:**
- Use **Browse API** for active-listing signals in alerts/trending now.
- For **sold prices**, rely on **PriceCharting/SportsCardsPro** (their values are sold-derived) rather than blocking on eBay Marketplace Insights. Re-apply for Marketplace Insights only if sold-level granularity becomes a must-have.
- Respect eBay rate limits; cache responses (the app already caches).

---

## 2331 — Market-index APIs (free/paid)

| Source | Type | API? | Notes |
|---|---|---|---|
| **PriceCharting / SportsCardsPro** | Paid (we have it) | ✅ Yes | Best first-party source; build indexes from it + `card_price_history`. |
| **Card Ladder** | Paid product | ⚠️ No open public API (enterprise/licensing only) | The market standard for card indexes, but not readily API-accessible. |
| **Market Movers (Sports Card Investor)** | Paid subscription | ❌ No official public API | Product, not a data feed. |
| **eBay Browse** | Free (dev acct) | ✅ Yes | Active-listing signal only (no sold). |
| **130point / scrapers** | Free-ish | ❌ Unofficial | Fragile, ToS risk. |

**Recommendation (build-vs-buy): build.**
Create our own indexes from data we already have (`card_price_history` aggregated per sport/segment — the current `/api/portfolio/indexes` already does a first version). Revisit a paid feed (Card Ladder) only if we need authoritative, cross-market indices we can't reproduce. No purchase recommended for v1.

---

## Net
We can deliver trending, indexes, and active-listing alert signals **with no new vendor** by combining `card_price_history`, PriceCharting (`sales-volume`), and the eBay Browse API we already use. The only genuinely blocked item is **eBay sold comps** (Marketplace Insights approval) — substitute PriceCharting-derived values there.
