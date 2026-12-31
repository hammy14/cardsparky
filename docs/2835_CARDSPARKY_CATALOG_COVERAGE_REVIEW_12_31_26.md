# CardSparky Task #2835 — Catalog Coverage Review (12/31/26)

_Project Tracker #2835 (Spike) — "Audit card/set database coverage and path to comprehensive catalog coverage."_
_Read-only audit. No application code, config, migration, or data was changed. The only artifact produced is this document._

**Method.** Measured counts below come from live read-only `SELECT`/`COUNT` queries against the production MariaDB server (`10.11.20-MariaDB`), run on 2026-12-31 using the repo's own credentials (loaded via `dotenv` from `.env`; secrets never printed). The 23 category databases and their set tables are defined by `src/config/sports.js` (`SPORT_MAP`). Every table in the coverage matrix was queried directly; counts quoted from prior documents and all planning estimates are identified as such. No `INSERT/UPDATE/DELETE/ALTER` was issued.

**Builds on (and updates):**
- `docs/CARDSPARKY_DB_AUDIT_12_27_26.html` — DB inventory + Cards↔CardValue tie-in (12/27). **Superseded counts:** that audit saw Baseball `Cards`=700 and `BaseballSets`=89,622; both have since grown (see below).
- `docs/CARDSPARKY_CATALOG_SOURCE_SPIKE_12_28_26.md` (#2737) — earlier source-access observations. This report does not independently verify that document's external provider, licensing, or legal claims; §5 converts them to research questions or clearly marked leads.
- `docs/CARDSPARKY_DB_TABLES_REFERENCE_12_27_26.md`, `docs/PORTFOLIO_TEX7275_SETDB_FINDINGS.md` — table intent + the CardValue→Sets join. Referenced, not duplicated.

---

## 1. Executive summary

- **The measured inventory is broad at row level; external set-list completeness is unknown.** The 23 category databases hold **585,486 set-table rows**, including rows at parallel/insert-variation granularity. No external denominator was established, so this count does not prove that the set catalog is complete. Card-level `Cards` tables exist in only **2 of 23** categories: **Baseball (21,362 cards)** and **Pokemon (2,172 cards)**, totalling **23,534 cards across 45 distinct card-bearing set IDs**. The other **21 categories are sets-only** (no per-card checklist and no per-card price in a category `Cards` table).
- **The headline counts equal the task's project-creation baseline (585,486 set-table rows / 23,534 card rows / 45 card-bearing set IDs).** Net card-row coverage has not moved since project creation, though the pilot grew sharply since the 12/27 audit (Baseball `Cards` 700 → 21,362).
- **The 0.0077% figure is a row-level indicator, not unique-set coverage.** It divides 45 card-bearing set IDs by 585,486 variation-granularity set-table rows. The denominator is not a count of distinct releases. Against measured demand, `catalog_import_queue` has **2,289 rows**, of which **7 are marked `done`**; that status was not independently validated as checklist-complete.
- **Pricing exists only where card rows exist and remains uneven.** Baseball: 18,722/21,362 cards id-mapped (87.6%), 15,916 with a loose price (74.5%). Pokemon: 362/2,172 priced (16.7%). For the 21 sets-only categories there is **no per-card pricing in a category `Cards` table**.
- **The largest measured data-quality gaps are set metadata.** Manufacturer and Brand are empty on **~86%** of set rows (505,077 / 505,030 of 585,486). `TotalCards` is null or zero on **40,640** rows (6.9%), concentrated in Non-Sports (34,471). Separately, **3,483 extra rows collide on a selected six-column identity key**. They are not proven exact or safe duplicates and require full-row and reference analysis before any cleanup.
- **Provenance is not yet populated.** `set_source_map` exists in all 23 DBs (per #2738) but holds **0 rows everywhere**. The current table can store selected source fields but cannot cleanly represent arbitrary provider/key identities. The internal set key is the per-DB auto-increment `id`; populated card provider IDs are unique within the measured Baseball and Pokemon `Cards` tables.
- **The recommended path is demand-driven and evidence-gated.** Prioritize the 2,289 queue rows, fix Manufacturer/Brand/TotalCards, define and validate checklist-completeness criteria, and add a generic provider/key child mapping or explicit schema fields before storing additional provider identities. Treat potential TCG sources as research leads until access, coverage, terms, attribution, and permitted use are verified from current primary sources.

---

## 2. Coverage matrix (per category)

**Query A — set rows, Cards presence, card rows, pricing** (run per category over `SPORT_MAP`):

```sql
-- set rows:
SELECT COUNT(*) FROM `<db>`.`<setsTable>`;
-- Cards table present?
SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='<db>' AND TABLE_NAME='Cards';
-- if present:
SELECT COUNT(*) FROM `<db>`.Cards;                                   -- card rows
SELECT COUNT(*) FROM `<db>`.Cards WHERE loose_price IS NOT NULL;      -- priced (loose)
SELECT COUNT(*) FROM `<db>`.Cards
 WHERE (sportscardspro_id IS NOT NULL AND sportscardspro_id<>'')
    OR (pricecharting_id  IS NOT NULL AND pricecharting_id <>'');     -- id-mapped
```

| Category | Database | Sets table | Set-table rows | Cards table? | Card rows | Priced (loose) | Id-mapped |
|---|---|---|---:|:--:|---:|---:|---:|
| Baseball | tex7275_Baseball | BaseballSets | 108,814 | ✅ yes | 21,362 | 15,916 | 18,722 |
| Basketball | tex7275_Basketball | BKSets | 82,447 | — | — | — | — |
| Football | tex7275_Football | FootballSets | 107,213 | — | — | — | — |
| Soccer | tex7275_Soccer | Sets | 24,180 | — | — | — | — |
| Hockey | tex7275_Hockey | HockeySets | 76,530 | — | — | — | — |
| UFC | tex7275_MMA | MMASets | 5,020 | — | — | — | — |
| Wrestling | tex7275_Wrestling | WrestlingSets | 9,716 | — | — | — | — |
| Racing | tex7275_Racing | RCSets | 12,202 | — | — | — | — |
| Misc Sports | tex7275_MiscSports | MiscSportsSets | 3,723 | — | — | — | — |
| Multi Sport | tex7275_MultiSports | MultiSportSets | 14,808 | — | — | — | — |
| Boxing | tex7275_Boxing | BXSets | 382 | — | — | — | — |
| Cricket | tex7275_Cricket | CricketSets | 1,371 | — | — | — | — |
| Formula 1 | tex7275_Formula1 | F1Sets | 1,033 | — | — | — | — |
| Golf | tex7275_Golf | GolfSets | 1,304 | — | — | — | — |
| Rugby | tex7275_Rugby | RugbySets | 1,601 | — | — | — | — |
| Softball | tex7275_Softball | SoftballSets | 265 | — | — | — | — |
| Tennis | tex7275_Tennis | TennisSets | 1,131 | — | — | — | — |
| Gaming | tex7275_Gaming | GamingSets | 8,778 | — | — | — | — |
| Magic | tex7275_Magic | MagicSets | 5,128 | — | — | — | — |
| Pokemon | tex7275_Pokemon | PokemonSets | 4,274 | ✅ yes | 2,172 | 362 | 362 |
| Non-Sports | tex7275_NonSports | NonSportsSets | 108,263 | — | — | — | — |
| Yu-Gi-Oh | tex7275_Yugioh | YugiohSets | 6,108 | — | — | — | — |
| Funko | tex7275_Funko | FunkoSets | 1,195 | — | — | — | — |
| **TOTAL** | 23 DBs | | **585,486** | **2 of 23** | **23,534** | 16,278 | 19,084 |

**Card-row presence vs sets-only: 2 categories have a `Cards` table (Baseball, Pokemon); 21 are sets-only.** The 45 figure is the sum of distinct `set_id` values referenced by card rows, not 45 independently validated complete checklists.

Notes on the two card-level categories (Query B):
- **Baseball** `Cards`: 21,362 rows across **33 distinct `set_id`s**; `set_id`, `Name`, `Number` all non-null (0 missing); mapped via `sportscardspro_id` (18,722), `pricecharting_id` unused (0). PSA-10 price on 1,159. No duplicate populated `sportscardspro_id` was found.
- **Pokemon** `Cards`: 2,172 rows across **12 distinct `set_id`s**; mapped via `pricecharting_id` (362), `sportscardspro_id` unused (0); 362 priced. No duplicate populated `pricecharting_id` was found.
- This provider split matches `migrations/141-catalog-status-and-source-map.mjs` (Baseball → SportsCardsPro, Pokemon → PriceCharting). It describes current implementation, not a conclusion that either provider supplies or certifies a full checklist.

```sql
-- Query B (per card DB)
SELECT COUNT(*) cards, COUNT(DISTINCT set_id) distinctSets,
       SUM(set_id IS NULL) nullSetId, SUM(TRIM(Name)='') nullName, SUM(TRIM(Number)='') nullNumber,
       SUM(loose_price IS NOT NULL) hasLoose, SUM(psa10_price IS NOT NULL) hasPsa10,
       SUM(sportscardspro_id<>'') hasScp, SUM(pricecharting_id<>'') hasPc
  FROM `<db>`.Cards;
-- → Baseball: cards=21362 sets=33 nullSetId=0 nullName=0 nullNumber=0 hasLoose=15916 hasPsa10=1159 hasScp=18722 hasPc=0
-- → Pokemon:  cards=2172  sets=12 nullSetId=0 nullName=0 nullNumber=0 hasLoose=362   hasPsa10=361  hasScp=0     hasPc=362
```

### Demand context (what users actually own)

```sql
SELECT COUNT(*) owned, COUNT(DISTINCT Owner) owners, COUNT(DISTINCT Sport) sports,
       SUM(catalog_card_id IS NOT NULL) linkedToCatalog
  FROM tex7275_IndCards.CardValue;
-- → owned=43,166  owners=3  sports=15  linkedToCatalog=607
SELECT COUNT(*) sets, SUM(owned_count) ownedCards, SUM(status='done') done, SUM(status='queued') queued
  FROM tex7275_IndCards.catalog_import_queue;
-- → sets=2,289  ownedCards=36,674  done=7  queued=2,282
```

- **43,166 owned-card rows** across **3 owners** and **15 sports**. The data alone does not establish whether these are production, seed, or test collections. Top: Baseball 10,222, Football 9,852, Basketball 5,145, Soccer 4,903, Hockey 4,856, Pokemon 3,602, Wrestling 2,488, Racing 1,037, UFC 598, Fortnite 328 (→ Gaming), Golf 57, Magic 50, Star Wars 20, Garbage Pail Kids 4, Formula 1 4.
- **607** owned rows have a non-null `catalog_card_id`. That is a linkage count, not proof that all remaining rows could or should link to the current Baseball/Pokemon card tables.
- The **demand-driven import queue (#2743) holds 2,289 rows** covering 36,674 owned cards, of which **7 are marked `done`**. `done` was not checked against a full external checklist. The queue is a measurable near-term worklist; it should not be called 2,289 complete sets without validating its row semantics and completion criteria.

---

## 3. Data-quality findings

**Query C — set metadata completeness, Beckett link, catalog_status** (summed across all 23 set tables):

```sql
SELECT COUNT(*) n,
       SUM(TotalCards IS NULL OR TotalCards=0) tc,
       SUM(Manufacturer IS NULL OR TRIM(Manufacturer)='') mfg,
       SUM(Brand IS NULL OR TRIM(Brand)='') brand,
       SUM(Year IS NULL OR TRIM(Year)='') yr,
       SUM(Link IS NOT NULL AND TRIM(Link)<>'') beckettLink,
       SUM(catalog_status='none') none
  FROM `<db>`.`<setsTable>`;
```

| Metric (all 23 set tables) | Count | % of 585,486 |
|---|---:|---:|
| Set-table rows | 585,486 | 100% |
| `TotalCards` null **or** 0 | 40,640 | 6.9% |
| `Manufacturer` empty | 505,077 | 86.3% |
| `Brand` empty | 505,030 | 86.3% |
| `Year` empty | 587 | 0.1% |
| Has Beckett `Link` | 585,379 | 99.98% |
| `catalog_status='none'` | 585,442 | 99.99% |

- **Set metadata is the headline measured gap.** `Manufacturer`/`Brand` are empty on 86% of rows. Exceptions: **Pokemon** (0 empty) and **Soccer** (only ~3,210 empty, 13%). Missing values block the manufacturer join described in `PORTFOLIO_TEX7275_SETDB_FINDINGS.md` and weaken set-list browse/filter for most categories.
- **`TotalCards` is missing or zero on 40,640 rows**, concentrated in **Non-Sports (34,471 of 108,263 = 32%)**, Rugby (1,571 of 1,601 = 98%), Cricket (1,371 of 1,371 = 100%), Gaming (1,028), Football (615), Pokemon (573), and Yu-Gi-Oh (281). Without a validated `TotalCards`, set-completion percentage cannot be computed from that field.
- **`Year` is populated on 99.9% of rows.** It can contribute to matching but is not a unique set identity by itself.
- **`catalog_status` does not prove checklist completeness.** The measured values are 44 `full` rows (32 Baseball + 12 Pokemon) and 585,442 `none` rows. In the current import logic, `/commit` can assign `full` after at least ten committed rows when the source is not capped, and `/price-guide` marks a touched set `full`. Those transitions do not compare imported rows with a validated full checklist. Use `full` only as a workflow status until explicit completeness criteria and reconciliation establish otherwise; use “card rows present” for the measured condition in this report.

**Query D — identity-key collisions (two selected grouping keys):**

```sql
-- narrow: same SetName + Year
SELECT COUNT(*) grps, COALESCE(SUM(c-1),0) extraRows
  FROM (SELECT COUNT(*) c FROM `<db>`.`<t>` GROUP BY SetName,Year HAVING COUNT(*)>1) x;
-- selected six-column key: + Brand, CardType, ParallelInsertVariation, InsertName
SELECT COUNT(*) grps, COALESCE(SUM(c-1),0) extraRows
  FROM (SELECT COUNT(*) c FROM `<db>`.`<t>`
        GROUP BY SetName,Year,Brand,CardType,ParallelInsertVariation,InsertName HAVING COUNT(*)>1) x;
```

| | Extra rows beyond first in group |
|---|---:|
| Same `SetName`+`Year` key | 75,202 |
| **Selected six-column identity key** | **3,483** |

- **These counts measure key collisions, not duplicate rows.** The 75,202 extra rows sharing `SetName`+`Year` are consistent with storage at set + parallel/insert-variation granularity. Adding `Brand`, `CardType`, `ParallelInsertVariation`, and `InsertName` reduces the count to 3,483, but those six fields do not cover the full row or all business identity semantics.
- **The 3,483 six-column collision extras are:** Non-Sports 2,658, Pokemon 240, Hockey 228, Magic 143, Cricket 70, Rugby 58, Basketball 64, Gaming 17, Softball 3, Baseball 1, Yu-Gi-Oh 1, Football 0, others 0. Sampled colliding rows can differ in `TotalCards`, flags, links, checklist state, updater, or timestamps. Before any merge or deletion, compare full rows, define canonical identity for the category, inspect every inbound reference, and determine whether differing metadata must be preserved. No row in this group is a safe deletion candidate based on Query D alone.
- **Populated card provider IDs had no measured collisions:** 0 duplicate `sportscardspro_id` values in Baseball and 0 duplicate `pricecharting_id` values in Pokemon. This result covers the queried populated IDs in those two tables; it does not establish global cross-provider identity.

**Provenance gap:** `set_source_map` is present in all 23 DBs but contains **0 rows** everywhere. The current table has one row per set and dedicated fields for SCP console, PriceCharting console, Beckett URL, and TCDB ID. It does not provide a generic representation for additional provider/key identities.

---

## 4. Proposed definitions of “complete coverage” by vertical

The following are **planning assumptions**, not measured coverage findings or externally validated collector requirements. Product, data, and legal owners should approve a definition for each vertical before a completeness percentage or `catalog_status='full'` is published.

- **Modern sports (Baseball, Basketball, Football, Hockey, Soccer, Racing):** proposed scope includes the base set, tracked parallels and inserts, card number, player/subject, team, print run (`SerialTo`), rookie flag, and selected raw/graded prices. Decide whether “complete” means every published checklist item or only every owned card mapped; those are different statuses.
- **TCGs (Pokemon, Magic, Yu-Gi-Oh, and any future category):** proposed scope includes set code, collector number, rarity, printing/variant, and price identity per printing. Whether a source can supply all required fields and whether CardSparky may use them remain provider-research questions (§5).
- **Vintage / Non-Sports / Multi-Sport:** proposed priority is a validated checklist and `TotalCards`, with category-specific treatment of parallels.
- **Niche sports (Cricket, Rugby, Golf, Tennis, Softball, Boxing, F1):** proposed first milestone is validated set identity, year, manufacturer/brand, and set size; card-level depth should follow measured user demand.
- **Funko / non-TCG Gaming:** define whether a “set” means a line, wave, release, or another unit before measuring completeness.

A candidate minimum record for a card-level catalog entry is `set_id`, `Number`, `Name`, applicable `CardType`/`Variation`/`InsertName`, `RookieCard`, `SerialTo`, source identity, and retrieval metadata. Price presence should be tracked separately from checklist completeness. A set should be called complete only after its expected checklist has a documented source and reconciliation rule, including explicit treatment of parallels, inserts, promos, and variants.

---

## 5. Provider, licensing, and legal research gates

**Evidence status.** This edit did not verify any provider term, quota, license, commercial-use right, or scraping restriction against a current primary source. No provider URL or access date is presented as verified. The earlier #2737 spike contains implementation observations, but those observations must be reproduced and current official documentation and terms must be reviewed before a source is selected.

**Earlier observations to re-test (unverified current behavior):**
- **SportsCardsPro / PriceCharting:** #2737 reports one API used by the existing price path, a 100-result search cap, no observed pagination, fuzzy cross-set results, and an unpublished quota. Re-test those behaviors in an authorized account, then record the official documentation/terms URL, access date, plan limits, caching rules, and permitted catalog use. Until then, treat it as an existing pricing integration with unverified suitability for checklist enumeration or set discovery.
- **Beckett and TCDB:** #2737 reports that unauthenticated plain-HTTP attempts received 403 challenge responses. That observation does not establish terms, licensing rights, or a legal conclusion. Research whether either provider offers licensed API/data access, what automated access is permitted, and whether stored outbound identifiers/URLs may be used. Do not propose automated collection until that review is documented.

**Unverified provider leads and questions:**
- **Scryfall / Magic:** Does the current official API or bulk-data offering cover the required printings and fields? What attribution, rate, image, caching, redistribution, and commercial-use conditions apply? How do publisher policies affect use? Record current primary-source URLs and access dates before design approval.
- **Pokemon TCG API:** Does the current official documentation provide the required set/card identities and fields? What key, rate, attribution, image, pricing-source, redistribution, and commercial-use conditions apply?
- **TCGplayer:** Is new API/catalog access available to CardSparky, and under what agreement, rate, display, attribution, caching, and commercial terms? Do not assume partnership requirements or availability without a current official source.
- **Yu-Gi-Oh and Lorcana:** Which source, if any, is authoritative enough for the proposed completeness definition and licensed for this use? Lorcana is not currently a CardSparky category, so adding it is a separate product/schema decision.
- **Sports data vendors:** Would any vendor provide card-catalog data rather than player/stat enrichment, and under what cost and rights? Do not include one in the catalog plan until that fit is established.
- **eBay:** Which currently approved API products may supply item identity, active listings, or sold-comparable data, and what retention/display rules apply? Treat any eBay signal as separate from checklist completeness unless verified otherwise.

**Approval checklist before ingesting any external source:**
1. Record the current official documentation and terms URLs, access date, account/plan, and reviewer.
2. Confirm permitted automated access, storage, caching, modification, redistribution, attribution, commercial use, and termination handling.
3. Review image rights separately from text/identifier rights; do not assume that an API image URL grants copying or redistribution rights.
4. Define provider/key identity fields, source URL where permitted, retrieval timestamp, and deletion/refresh behavior.
5. Have the appropriate legal or business owner resolve ambiguous terms. This report does not make legal conclusions.

---

## 6. Canonical identifiers & provenance plan

**Current state (measured):** each category set table uses a local auto-increment `id`. Populated card identities use provider-specific `sportscardspro_id` or `pricecharting_id` fields in the two measured `Cards` tables. `set_source_map` exists in all 23 DBs and is empty. Its current design allows one row per set and dedicated fields for SCP console, PriceCharting console, Beckett URL, and TCDB ID; it has no generic provider/key rows or dedicated fields for the proposed TCG identities.

**Required design before broader provenance ingestion:**
1. **Keep local set IDs as internal keys.** Do not call them cross-source canonical IDs.
2. **Add a one-to-many generic source-identity child mapping (preferred).** A design such as `set_source_identity(set_id, provider, key_type, key_value, source_url, retrieved_at)` can represent multiple provider keys per local set. Define foreign keys and uniqueness rules after testing whether each provider key is globally unique, category-scoped, or versioned. If the project keeps `set_source_map` instead, add explicit, reviewed columns for every additional provider identity and accept that future providers will require more migrations. The current schema alone cannot hold the proposed Scryfall and Pokemon identities cleanly.
3. **Treat card IDs as provider-specific identities.** Keep the existing fields for current rows, but use a generic card source-identity mapping or explicit schema changes before adding other provider card IDs. Do not describe `sportscardspro_id` and `pricecharting_id` together as a universal key.
4. **Use normalization only for candidate matching.** The rule described in `PORTFOLIO_TEX7275_SETDB_FINDINGS.md` strips a leading year, trims, and case-folds before matching `CardValue.Card` to `SetName`+`Year`. Persist the reviewed resolution and its source evidence; do not let a normalized string become the sole identity key.
5. **Analyze collisions before cleanup.** For the 3,483 six-column collision extras, compare all fields and all inbound references, define category-specific canonical identity, and preserve conflicting metadata. Any merge/delete requires a separate approved, reversible migration and backup. Query D alone justifies no deletion.
6. **Model price provenance explicitly.** Record provider, provider item ID where available, retrieval timestamp, currency/condition, and applicable license/retention metadata for each price observation. `price_updated_at` alone records time, not source or rights. Confirm whether `card_price_history` can represent those fields; otherwise propose a reviewed schema change.

---

## 7. Phased ingestion roadmap

Targets use the measured **2,289 queue rows / 36,674 owned-card count** and the **585,486 variation-granularity set-table rows**. A queue row is not assumed to be a unique release or a complete checklist. All storage, API-call, schedule, and labor figures below are planning assumptions until a representative pilot is measured.

**Phase 0 — Define evidence, provenance, and status semantics (no new card rows).**
- Approve a checklist-completeness definition per category and replace the overloaded `full` interpretation with documented states such as card rows present, owned cards mapped, source-limited partial, and checklist reconciled.
- Approve the generic provider/key child mapping or explicit schema changes in §6 before adding unsupported provider identities. Existing `set_source_map` fields may be backfilled only with known mappings and source/retrieval evidence.
- Reconcile the 33 Baseball card-bearing set IDs with the 32 Baseball rows currently marked `full`; do not assume either side indicates a complete checklist.
- Prioritize measured metadata gaps: `TotalCards` in Non-Sports (34,471 rows), Rugby, and Cricket, plus Manufacturer/Brand gaps in categories with demand. Parsed or inferred values must be marked as inferred until verified.
- Produce a full-row and inbound-reference analysis for the 3,483 six-column collision extras. Do not preselect rows for deletion.
- **Planning assumption:** this phase should add little catalog-card storage. Labor and any provider-call budget are unknown until the provenance sample and approved access method are defined.

**Phase 1 — Work the measured demand queue.**
- Process the **2,289 queue rows** associated with 36,674 owned cards, starting with the existing Baseball/Pokemon paths and then categories with the largest owned-card counts: Football 9,852, Basketball 5,145, Soccer 4,903, and Hockey 4,856.
- Track separate outcomes for source identity resolved, owned cards mapped, card rows loaded, prices observed, and checklist reconciled. Do not collapse those outcomes into `done` or `full` without a definition.
- Improve Pokemon's measured populated-price count from 362/2,172, subject to approved provider access and match quality. Do not require a price to call a checklist structurally complete.
- **Estimate assumption:** the earlier 500-cards-per-queue-row average would imply roughly 1.14 million card rows, but no sample in this report supports that average. Benchmark representative categories first and replace it with measured row size, checklist size, history growth, and call volume before capacity approval.

**Phase 2 — Evaluate TCG ingestion after provider approval.**
- Run a time-boxed source evaluation for Magic and Pokemon against the §4 field requirements and §5 approval checklist. Add Yu-Gi-Oh only after a source and rights review succeeds.
- Reconcile sample provider identities against `MagicSets` (5,128 rows) and `PokemonSets` (4,274 rows), accounting for the local variation-granularity model. Do not equate provider set counts with local rows without a mapping study.
- **Estimate assumption:** no TCG card-row, image, bandwidth, or API-call estimate is verified here. Derive those estimates from approved current bulk/API documentation and a measured sample. Store images by reference only if the applicable terms and image rights permit it.

**Phase 3 — Maintain breadth and add selective depth.**
- If approved provider capabilities support it, evaluate a scheduled process for identifying candidate new set rows. Require human-review or deterministic reconciliation for fuzzy matches.
- Keep card-row expansion demand-driven unless a category has an approved source and a validated complete-checklist process.
- **Cadence assumption:** monthly set discovery, nightly active-card pricing, and weekly TCG refresh are unvalidated scheduling ideas from the earlier plan. Set actual cadence from current quotas, retention terms, update frequency, cost, and measured user need; never trigger provider-wide harvesting from an end-user page request.

**QA / reconciliation (every phase):**
- Assert uniqueness only for provider keys whose documented semantics require uniqueness; quarantine collisions rather than overwriting.
- Require `set_id`, `Name`, and `Number` where the category schema and card type require them, with documented exceptions.
- Reconcile imported identities against a documented expected checklist when claiming completeness. Do not infer completeness solely from `Cards` count, `TotalCards`, source caps, or `catalog_status`.
- Preserve source, retrieval time, transformation, and reviewer evidence for imported mappings and inferred metadata.
- If rights permit manual use of stored source links, sample mappings by category and record discrepancies.
- Report separate metrics: queue workflow progress, card-bearing set IDs, owned-card linkage, price presence, checklist reconciliation, and the 45/585,486 row-level indicator. Do not present the last metric as unique-set coverage.

---

## Appendix — environment & reproducibility

- Server: `10.11.20-MariaDB`; 36 schemas present, 23 are CardSparky categories (`SPORT_MAP` in `src/config/sports.js`). Non-category tex7275 schemas (Auth, IndCards, ProjectTracker, SoccerBeacon, CardVaultIndex, CoachEric, Content, Social, PitchPassport, Affiliates, true_crime_db, darkhistoryamerica, BasketballCards) were excluded from the matrix; `BasketballCards` remains a stray empty DB (per 12/27 audit).
- All queries were read-only `SELECT`/`COUNT`/`INFORMATION_SCHEMA` reads, executed 2026-12-31 via `node -e` loading `mysql2/promise` + `dotenv` from the repo root. No file in the repo was modified except this report; no migration or tracker task was touched.
- Counts are exact `COUNT(*)` values (not InnoDB estimates), so they differ from the approximate figures in `CARDSPARKY_DB_AUDIT_12_27_26.html`.
