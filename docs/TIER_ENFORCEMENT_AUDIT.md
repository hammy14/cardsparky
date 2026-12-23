# Tier Enforcement Audit (task #2479)

**As of:** Dec 2026 · **Owner:** Eric

## Summary

The earlier Premium review said "tiers are cosmetic." That was **overstated** —
meaningful enforcement already exists. This audit maps every tier-restricted
feature to its frontend tier (`TAB_MIN_TIER`), its current backend gate, and the
recommended gate, then extends coverage where a direct-API hole existed.

Key constraint: **payment collection is not live** (it's the gated project #110).
The frontend already hides above-tier tabs (`getVisibleTabKeys`/`getNavGroups`),
so adding matching backend gates does **not** create new user-facing lockouts —
it only stops a determined caller from hitting a tier-restricted API directly.

## What already existed (before this task)

- `requireTier(owner, minTier, res)` helper (403 `LIMIT_TIER` when below tier; admins pass via `planMeetsTier`).
- `maxCards` enforced on card insert (per-plan cap) — server.js ~1428.
- `lookupsPerDay` enforced with a daily counter returning 429 `LIMIT_LOOKUPS` — server.js ~3220.
- `requireTier('elite')` on 8 eBay endpoints (ebay-search, ebay-sold-search, save-ebay-stats, mass-ebay-update, bulk-refresh-prices, oauth/login, listings publish).

## Feature → tier map (authoritative: `TAB_MIN_TIER`)

| Tier | Features |
|---|---|
| explorer | home, learn, premium, community, wishlist, tools, mycards, setexplorer |
| collector | **portfolio** |
| premier | search, cart, checkout, shipping |
| elite | ebay, data (analysis), phase8 |

## Backend coverage: before → after

| Feature | Frontend tier | Backend gate before | Action |
|---|---|---|---|
| eBay (search/sold/stats/bulk/oauth/listings) | elite | `requireTier('elite')` | ✅ already correct |
| My Cards create | explorer | `maxCards` cap on insert | ✅ already correct |
| Card lookups | per plan | daily `lookupsPerDay` 429 | ✅ already correct |
| **Portfolio** (`/api/portfolio/*`) | collector | requireAuth only (no tier) | 🔧 **added `requireTierMw('collector')`** |
| **P&L** (`/api/pnl/*`) | collector | requireAuth only (no tier) | 🔧 **added `requireTierMw('collector')`** |
| Cart / Checkout / Shipping | premier | n/a — backends unmounted (gated #110) | defer: gate when #110 mounts them |
| Analysis (`/api/analysis/*`) | elite (nav) | public catalog reads | see note |

## Note: Analysis endpoints (`/api/analysis/*`)

The `data` (Analysis) tab is marked **elite** in `TAB_MIN_TIER`, so only elite/admin
can navigate to it. But its endpoints (`crosssport`, `search-sets`, `report`,
`priceinfo`, `cardlist`) are **public catalog aggregates** (no per-user data), and
the Discover Analysis/Advanced-Search pages (project #114) were built on them as
public reads. Options to resolve the discrepancy:
- **Leave public** (recommended): catalog aggregates are non-sensitive; a direct
  call leaks nothing user-specific. Reconsider the nav tier for `data` if it should
  be a free discovery feature rather than elite.
- **Gate elite**: add `requireTierMw('elite')` to the analysis routes — but this
  breaks the public Discover pages unless they also become elite-only.

Left public for now; flagged here as a product decision.

## Added this task

- `requireTierMw(minTier)` Express middleware (owner from the auth token; admins pass).
- Applied `requireTierMw('collector')` to `/api/portfolio` and `/api/pnl`.

## Remaining / when payments launch (#110)

- Gate cart/checkout/shipping (premier) when those backends are mounted.
- Decide the Analysis tier (public vs elite) and align nav + endpoints.
- Once payment collection is live, confirm the upgrade path is reachable from every
  403 `LIMIT_TIER` response (the error already carries `requiredTier`).
