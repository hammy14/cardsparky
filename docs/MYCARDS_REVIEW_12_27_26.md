# My Cards — codebase review (12/27/26)

Project #137, task 2695 (idea 374). Fresh review a year after #84's review; focuses on what's new/changed and remaining opportunities. Stack: `src/pages/mycards/*` (+ `_shared`), the `/api/mycards/*` endpoints in `server.js`, and helpers `recordPriceHistory` / `card_audit_log`.

## Tabs
AddCards, IndividualCards, AllCardSummary, PlayerSummary, PurchaseNameSummary — all owner-scoped (owner from the signed-in user). Summary endpoints aggregate server-side.

## Healthy / already fixed (keep)
- **Owner scoping** on every endpoint (the old IDOR, #2044, is fixed). `Owner` uses a case-insensitive collation so `Owner = ?` stays index-sargable.
- **No-store on the card list** (prevents the stale-row bug) and server-side pagination/sort/filter on Individual Cards.
- **Audit + history**: edits write `card_audit_log` (old→new) and support revert for a whitelisted column set.
- **Price history**: `recordPriceHistory` is best-effort and only fires on a price change (inline edit / refresh), never on read.
- Stack-safe reductions (`reduce`, not `Math.max(...spread)`, #2051).

## Findings / recommendations
1. 🟡 **KPI snapshot on every list fetch.** `GET /api/mycards/individual` calls `recordKpiSnapshot(owner, sport, stats)` on each load. For a user paging/filtering rapidly this writes a lot. Recommend throttling to once/day per (owner,sport) or moving it to the refresh action. [S]
2. 🟡 **`name` is the only text filter on Individual Cards.** You can filter by Name but not Set/Year/Number/ProductType from the server. Add those filters (mirrors the new by-purchase/producttype grouping). [S–M]
3. 🔵 **No server filter for ProductType / PurchaseName on the main list.** The new `by-purchase` and `producttype-summary` endpoints cover the summary tab, but Individual Cards can't filter by them. Add as query params for consistency. [S]
4. 🔵 **Export auth.** Full-collection export uses a token fetch + client download (correct, since auth is token not cookie); keep this pattern if more exports are added. [info]
5. 🔵 **Large collections.** Virtualized rows were cancelled (#2063). With 40k+ cards the Individual Cards table still renders a page at a time (fine), but All Card Summary / Player Summary compute client-side over the full set — confirm those stay server-aggregated as the collection grows. [info]
6. 🟡 **Inline edit error surfacing.** Inline saves (POST `/api/mycards/individual/:id`) set a shared error; ensure per-row failures are visible next to the row, not just a top banner. [S]
7. 🔵 **Consistency.** Four of five tabs share `_shared` formatters/sort/pagination; AddCards is the outlier. No action needed, just noted.

## Review lenses
- **Security**: owner-scoped, parameterized queries — clean.
- **Error handling**: endpoints return `{error}` with 4xx/5xx; frontend shows it. The inline-edit per-row case (finding 6) is the weak spot.
- **Data integrity**: audit log + revert set is maintained; new ProductType edits go through the same whitelisted update path.
- **Perf**: finding 1 (KPI snapshot write amplification) is the main one.
- **Breaking changes**: the two new endpoints are additive; no contract changes.

## Suggested follow-up tasks
- Throttle `recordKpiSnapshot` (finding 1). [S]
- Add Set/Year/Number/ProductType server filters to Individual Cards (findings 2, 3). [M]
- Per-row inline-edit error surfacing (finding 6). [S]
