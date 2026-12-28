# Catalog Source-Access Feasibility Spike (Project 141, #2737)

_Date: 2026-12-28 · Gates Phases 2–3 (#2738 data model, #2739 Set Catalog Sync)._

## TL;DR / recommendation

- **SportsCardsPro / PriceCharting (SCP/PC) is a reliable API for per-card pricing and for mapping a known card to a product id — but it CANNOT enumerate a full set checklist.** The product search is hard-capped at **100 results with no pagination**, and matches are fuzzy across many sets. It is a search endpoint, not a set-enumeration endpoint.
- **Beckett and TCDB are both behind Cloudflare anti-bot challenges.** Plain HTTP requests (even with a browser User-Agent) return `403` with a Cloudflare JS/cookie challenge. The "light cached scrape" the plan assumed is **not viable** without a headless browser that solves the challenge — fragile, resource-heavy, and against their ToS.
- **Revised approach (what to build on):**
  1. Treat **SCP/PC `console-name` values as the automated source of the master _set list_** (set-level discovery). Harvest distinct console-names via targeted `year × brand` queries. This is API-based, ToS-clean, and already how we price.
  2. Keep **SCP/PC per-card lookups for pricing + id mapping** (unchanged from today's price search).
  3. **Do NOT build an automated Beckett/TCDB scraper.** Demote Beckett/TCDB to *manual reference*: keep the Beckett URL already stored on each Sets row and a manual TCDB id/flag; a human can open them to confirm. They are not a live sync source.
  4. Full per-card checklists for large sets (>100 cards) are **not obtainable from any single source automatically**; they remain demand-driven (map the cards a user actually owns) rather than bulk-enumerated.

This keeps #2738/#2739 buildable without a scraping stack, and it matches the already-approved "demand-driven catalog" direction.

---

## 1. SportsCardsPro / PriceCharting

Both providers share one API contract (`sportscardspro.com` for the SPORTS_CARDPRO sports, `pricecharting.com` otherwise), already used by the live price search.

### Endpoints
- `GET /api/product?t=KEY&id=<id>` — one product's full grade-tier prices + metadata. (Already used for mapped-card pricing.)
- `GET /api/products?t=KEY&q=<query>` — product **search**. Returns `products[]`.

### Empirical results (probed 2026-12-28, live keys)
| Query | HTTP | Returned | Distinct `console-name`s | Note |
|---|---|---|---|---|
| `q=2019 Topps` (SCP) | 200 | **100** | ~37 | fuzzy; only 22/100 are the base "2019 Topps" set |
| `q=Baseball Cards 2019 Topps` (SCP) | 200 | **100** | 37 | exact set name still returns 37 other consoles |
| `q=2023 Topps Chrome` (SCP) | 200 | 100 | 40 | spans Baseball + Basketball consoles |
| `q=2020 Panini Prizm Basketball` (SCP) | 200 | 100 | 7 | narrower query = tighter result set |
| `q=Pokemon Base Set` (PC) | 200 | 100 | 5 | |

### Hard constraints
- **Result cap = 100 per query.** (Public docs say 20; our subscription returns 100.)
- **No pagination.** `&page=2`, `&p=2`, `&offset=100`, `&start=100` all return the **identical** first 100 rows. There is no way to page past 100.
- **Fuzzy matching.** A query returns products from many different `console-name`s, not a single set. The real base "2019 Topps" set (~700 cards) returns only ~22 rows in a `q=2019 Topps` call.

**Consequence:** you cannot pull a set's full checklist from SCP/PC. A base set with >100 cards is unobtainable in one call, and even narrow queries bleed across sets.

### What SCP/PC IS good for
- **Per-card pricing** (`/api/product?id=`) — grade-tier values, sales-volume, retail buy/sell. (Live today.)
- **Per-card id mapping** — search by card name/number, pick the matching product id. (Live today via Find & Link.)
- **Set _discovery_ (the set LIST, not the checklist).** The `console-name` field is the set identity, e.g. `"Baseball Cards 2019 Topps"`, `"Basketball Cards 2020 Panini Prizm Draft Picks"`. The leading `"<Sport> Cards"` prefix classifies the sport, and `genre` is also returned. Aggregating console-names across many `year × brand` queries yields the universe of **set names** per sport — exactly what the master set list needs.

### Fields returned (per product)
`id, product-name, console-name, release-date, genre, sales-volume, epid` (eBay product id), `tcg-id` (TCGplayer id, on TCG products), and the full price tiers (`loose-price`, `graded-price`, `bgs-10-price`, `condition-17/18-price`, `retail-*-buy/sell`, …).

### Quota / rate limits
- No rate-limit headers were returned on these calls; responses were 120–1000 ms. Treat the quota as **per-plan and unpublished** — so the Set Catalog Sync must **cache aggressively** and run harvests in bounded, throttled batches (e.g. serialized queries with a small delay), not real-time per page view.

---

## 2. Beckett & TCDB (set-level discovery)

### Result: both are Cloudflare-gated, not scrapable by simple fetch
| Target | Client | Result |
|---|---|---|
| `tcdb.com/robots.txt` | generic fetch | 403 |
| `tcdb.com/robots.txt` | browser UA (curl) | 403 — Cloudflare "managed challenge" ("Enable JavaScript and cookies to continue") |
| `tcdb.com/ViewAll.cfm/sp/Baseball` | browser UA | 403 — same CF challenge |
| `beckett.com/...` set page (from our DB) | browser UA | 403 — "Attention Required! \| Cloudflare", challenge-platform |

Both sites serve a Cloudflare JS/cookie challenge to non-browser clients. Retrieving real content would require a **headless browser (Puppeteer/Playwright) that executes the challenge** — which is:
- fragile (CF rotates challenges), 
- resource-heavy (a browser per fetch), 
- explicitly an anti-automation measure, so scraping it is **against ToS** and a takedown/ban risk.

### What we already have from Beckett
The `<Sport>Sets` tables were originally populated from Beckett and **already store the Beckett set URL** (`Link` / `Checklist` columns) and a `TCDB` flag per set. So historical set metadata is captured; what's missing is a safe way to detect *newly released* sets going forward — and that is better served by SCP/PC console-name harvesting than by re-scraping Beckett.

### Recommendation for Beckett/TCDB
Demote to **manual reference**, not an automated source:
- Keep the stored Beckett URL on each Sets row; surface it as a clickable link in the Set Catalog Sync UI so an admin can open it to verify a checklist by eye.
- Keep `TCDB` as a manual flag / optional id on the source map.
- Do **not** add a scraper or a headless-browser dependency.

---

## 3. Implications for #2738 (data model)

- **`catalog_status`** on every `<Sport>Sets` table (24 tables): `none` | `base` | `full` | `verified` — tracks how complete that set's card-level catalog is. Given the SCP/PC 100-cap, `full` will usually mean "all owned cards mapped" rather than "every card enumerated"; `verified` = a human confirmed it.
- **`set_source_map`** (per sport DB, keyed to the Sets row) should store, as the **primary automated key, the SCP/PC `console-name` string** (that is the set's identity in the pricing API — there is no separate numeric "console id"), plus:
  - `sportscardspro_console` / `pricecharting_console` (the console-name to match),
  - `beckett_url` (copy of the existing Link, manual),
  - `tcdb_id` (manual, optional),
  - `source` routing (SCP vs PC, from the SPORTS_CARDPRO list),
  - confirmation/audit fields (confirmed_by, confirmed_at) so naming-drift is resolved once and persisted.

## 4. Implications for #2739 (Set Catalog Sync, Admin › Research)

- The reconciliation source is the **SCP/PC console-name universe**, harvested by targeted `year × brand` queries per sport (throttled, cached), **not** a Beckett/TCDB crawl.
- The diff surfaces: console-names seen in SCP/PC not yet in `<Sport>Sets` (candidate **new sets**), Sets rows not seen in any recent harvest (possible stale / off-market), and **naming conflicts** (a Sets name vs the SCP/PC console-name) to confirm. Confirming writes `<Sport>Sets` + `set_source_map`.
- Beckett/TCDB appear only as **manual "open to verify" links**, not as diff inputs.
- Because of the 100-cap, the sync maintains the **set list** (breadth), while per-card catalog depth stays demand-driven.

## 5. Risks / open items
- SCP/PC console-name harvesting needs a **seed strategy** (which `year × brand` queries per sport) to cover the universe without excessive calls; tune in #2739 and cache results.
- Unpublished quota → keep harvests batched/throttled and cached; never per-request.
- Console-name ↔ Sets-name normalization (e.g. `"Baseball Cards 2019 Topps"` vs `"2019 Topps"`) needs a deterministic strip/normalize rule, persisted in `set_source_map` once confirmed.
