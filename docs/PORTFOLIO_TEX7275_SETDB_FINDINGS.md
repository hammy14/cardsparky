# Spike: Incorporating the tex7275 set & card databases into Portfolio (task 2320)

## What exists
Each sport has its own research database (`tex7275_Baseball`, `tex7275_Basketball`, `tex7275_Pokemon`, …, listed in Denick's `DB_NAMES`). Inside each, two tables matter:

- **`<Sport>Sets`** (e.g. `BaseballSets`) — the set catalog. Rich columns:
  `SetName`, **`TotalCards`** (set size), **`Manufacturer`**, **`Brand`**, `CardType`,
  `Year`, `ReleaseDate`, `Checklist`, `ParallelInsertVariation`, `InsertName`, `TotalValue`, `Link`.
- **`Cards`** — the per-card checklist for that sport.

The owner's collection lives in `tex7275_IndCards.CardValue` (`Sport`, `Year`, `Card` = set name, `Name`, `Number`, `Type`, …). `CardValue` has **no** manufacturer or set-size column.

## The opportunity
A cross-database match from `CardValue` → `<Sport>Sets` unlocks three things the Dashboard/Portfolio can't compute today:

1. **Real set completion %** (Phase 3 / "My Set Completion Analysis"): owned-count (from CardValue) ÷ `TotalCards` (from the set table).
2. **Authoritative manufacturer** — `<Sport>Sets.Manufacturer`/`Brand` is cleaner than the keyword-from-set-name heuristic used in task 2318. Join to replace the heuristic.
3. **Set context** — card type, release date, parallels/inserts per set.

## Match approach & feasibility
- **Sport → database:** direct map (`Sport='Baseball'` → `tex7275_Baseball`, table `BaseballSets`). Known and stable.
- **Join key:** `CardValue.Year` + `CardValue.Card` ↔ `<Sport>Sets.Year` + `<Sport>Sets.SetName`.
  - `CardValue.Card` values look like `"1955 Topps"`, `"1981 Donruss"` — i.e. they often embed the year + brand, while `<Sport>Sets` has separate `Year` and `SetName`. **Normalization is needed** (strip/relocate the leading year, trim, case-fold) before matching.
- **Reliability:** likely good for mainstream sets, partial for niche/variant names. Treat as best-effort: show completion only on a confident match (as the current Set Registry already does), never a fabricated %.

## Recommendation (feeds Phase 3, not this Dashboard)
- Do **not** wire a live cross-DB join into the Dashboard request path — it would hit 20+ databases per load and the fuzzy match is better precomputed.
- Build a **cached set-match table** (owner set → matched `<Sport>Sets` row id + TotalCards) refreshed on a schedule, then:
  - Phase 3 "My Set Completion Analysis" reads it for real completion %.
  - Task 2318 manufacturer can read the matched set's `Manufacturer` instead of the keyword heuristic.
- Scope the matcher + cache as the first task of Phase 3 (#107 "Incorporate tex7275 card-database set sizes", task 2330-range).

## Status
Spike complete — findings documented. No Dashboard code change made for this task (deliberate; the integration belongs in Phase 3 with a cached matcher).
