# Research Section — Architecture & Conventions (#2090)

## Shared-core design
Every card category (Baseball, Basketball, … 23 total) uses the **same** React
components and the **same** Express routes. Only the database + table differ,
and both come from one source of truth:

- `src/config/sports.js` — the single category → `{ label, db, table, icon }`
  map, plus derived exports `SPORT_MAP`, `SPORTS_LIST`, `VALID_SET_TABLES`,
  `VALID_DBS`. `server.js` imports `VALID_SET_TABLES` from here, so the client
  and server allow-lists can never drift. **Add a sport in one place.**
- Frontend: `src/pages/research/*` — `ResearchPage` (category picker) →
  `SportPage` (the 8 sub-tabs) → one component per sub-feature, each taking a
  `sport` prop and calling `` `${API.BASE}/api/${sport.db}/<endpoint>/${sport.table}` ``.
- Backend: `server.js` research routes `/api/:db/<endpoint>/:table`. `:db` and
  `:table` are validated by `app.param` (unknown → 400); `:table` is an
  allow-list so it is safe to interpolate into SQL.

## Sub-tabs → component → endpoint
| Tab | Component | Read endpoint | Write |
|-----|-----------|---------------|-------|
| Summary | `Summary.jsx` | `GET /summary/:table` | — |
| Set Finder | `SetFinder.jsx` | `GET /setfinder/:table` | `POST /research/:table/batch` (+ `/add`, `/upsert`) |
| TCDB | `SetFinder.jsx` (`variant="tcdb"`) | same as Set Finder | same |
| Numbers Update | `NumbersUpdate.jsx` | `GET /numbers/:table` | `POST /research/:table/batch` (`endpoint:'numbers'`) |
| Set Editor | `SetEditor.jsx` | `GET /seteditor/:table` | `POST /research/:table/batch` |
| Cards in Set | `SetCards.jsx` | `GET /setcards/:table` | — |
| Year Summary | `YearSummary.jsx` | `GET /yearsummary/:table` | — |
| Card List Update | `CardListUpdate.jsx` | `GET /cardlist/:table` | `POST /research/:table/batch` (`endpoint:'cardlist'`) |
| Bulk Update | `BulkUpdate.jsx` | `GET /bulkprogress/:table` | `POST /bulkprogress/:table`, `/research/:table/upsert` |

Customer-facing `SetExplorerPage.jsx` (`GET /setexplorer/:table`) is a separate,
tier-gated, read-only view of the same catalog — not part of `SportPage`.

## One write path (consolidated, #2080)
All edits go through **`POST /api/:db/research/:table/batch`** with
`{ updates: [{ id, column, value }], endpoint }`. The handler's `allowedCols`
map (keys: `numbers`, `cardtype`, `settype`, `mfgbrand`, `cardlist`,
`setfinder`) whitelists columns per tab and centralizes value sanitizing and the
`PassFail='Duplicate'` delete. The old single-column `POST /:db/<feature>/:table/:id`
endpoints were removed.

## Overlap notes / retired surface
- **Card Type / Set Type / Mfg Brand** once had their own update tabs + GET/POST
  endpoints. The tabs were removed; those fields are now edited inline in **Set
  Editor** and **Set Finder**. The per-feature POST handlers were deleted (#2080);
  the matching GET endpoints (`/cardtype`, `/settype`, `/mfgbrand`) remain but are
  currently unused and can be retired in a future cleanup.
- **Set Editor vs Set Finder**: Set Finder's inline editor already edits Card
  Type + Set Type + Mfg Brand fields; Set Editor is a narrower status-focused
  view of the same data. Keep one if you want to reduce maintenance.

## Schema
All 23 set tables are InnoDB and share the columns the UI expects, including
`TCDB` and `ReleaseDate` (verified present on every table, #2082). Indices on the
hot filter/sort columns were added across all tables (`scripts/add-research-indices.mjs`, #2089).

## Known inconsistency (tracked, #2088)
Status columns mix representations: `*Status` use the strings `'New'`/`'Completed'`
while `CardList`/`TCDB`/`PriceInfo` use tinyint `1`/`0`. The batch handler special-cases
each. Standardizing is tracked separately as a larger migration.
