# CardSparky — Bulk Update feature code review

Read-only review. No code, DB, or deployment was modified. Every finding below
was verified by reading the referenced code; line numbers are at the time of
review.

## Scope reviewed
- Frontend: `src/pages/research/BulkUpdate.jsx`
- Backend (`server.js`): admin guard (289–305), `/research/:table/batch` (564),
  `/research/:table/add` (641), `/research/:table/upsert` (668),
  `/research/:table/export` (741), `/research/:table/delete` (761),
  `/bulkprogress/:table` GET (1138) and POST (1206)
- Config: `src/config/sports.js`, `src/config/httpAuth.js`

## How the pieces fit
- The global fetch interceptor (`src/config/httpAuth.js:30-41`) attaches the
  admin bearer token to every `/api` call, so these endpoints rely entirely on
  `requireAdmin`.
- A single `app.use('/api', ...)` guard (`server.js:301-304`) runs
  `requireAdmin` whenever `RESEARCH_GUARD_RE` matches `req.path`.
- `:table` is allow-listed in `app.param('table')` (`server.js:398`) against
  `VALID_SET_TABLES`, derived from `src/config/sports.js:36`.

---

## Security

### Verdict: no auth bypass, injection-safe. Two defense-in-depth gaps.

**Admin guard covers every Bulk Update path (verified).**
I tested `RESEARCH_GUARD_RE` (`server.js:299-300`) against every real path for
this feature, both with and without the `/api` prefix (Express 5 strips the
mount path from `req.path` inside `app.use('/api', ...)`, which is why the regex
makes `/api` optional). All match and therefore require an admin token:
`/research/:table/batch|add|upsert|export|delete` and `/bulkprogress/:table`.
No bulk-update endpoint is reachable without an admin role.

**SQL identifier interpolation is safe.**
- `:table` is backtick-quoted everywhere and is pre-validated against the
  allow-list (`server.js:398`), so it cannot carry injection.
- `:db` is never interpolated into SQL; it only selects a pool via `pools[db]`
  (e.g. `server.js:674`). An unknown value cannot inject.
- In `/upsert`, the interpolated column names come from `SHOW COLUMNS` on the
  table itself (`server.js:678-681`, `writeCols` filtered by `valid.has(k)` at
  690), so only real column names ever reach the SQL string. Values are always
  parameterized.
- In `/batch`, `column` is whitelisted (`server.js:605`, `if (!allowed.includes(column)) continue`) before being backtick-interpolated.
- `/delete` coerces every id with `parseInt` + `Number.isInteger`
  (`server.js:764`) and parameterizes the `IN (...)`.

#### Low — `:db` param validator is a no-op but its comment claims it returns a 400
`server.js:391-397`. The comment says the validator "rejects unknown databases
up front with a clear 400," but the body is just `next()`. Effect: an unknown or
unconfigured `db` makes `pools[db]` `undefined`, and in `/batch` (594),
`/upsert` (674) and `/delete` (767) the `pools[db].getConnection()` call sits
*outside* the `try`, so the `TypeError` is forwarded to Express 5's default
error handler as a generic 500 instead of a clean 400. Admin-only, so low
impact, but the code and comment disagree.
Fix: either implement the allow-list check (reject `db` not in `VALID_DBS` /
not in `pools`) or correct the comment, and move the `getConnection()` calls
inside the `try`.

#### Low — db/table pairing is not cross-validated
`:table` is checked against the global set-table allow-list and `:db` selects a
pool, but nothing verifies the table belongs to that database. An admin could
target `/api/tex7275_Baseball/research/Sets/...` (where `Sets` is Soccer's table
name). In practice this errors out (the table rarely exists in the other DB) or,
for a name collision, would write to the wrong catalog. Admin-only and
low-likelihood, but worth a per-sport `{db→table}` check derived from
`SPORT_MAP`.

#### Low — `/bulkprogress` POST trusts client-supplied `owner` for the audit field
`server.js:1211` reads `updated_by` from `req.body.owner`. `forceOwnerFromToken`
only runs on `/api/mycards` (`server.js:329`), so here the audit label is
whatever the client sends (`BulkUpdate.jsx:128` passes `owner` from
`currentUser`). It is an audit string only and admin-gated, but it can be
spoofed. Consider taking it from `req.auth.owner`.

---

## Correctness & data integrity

#### High — Re-importing rows without an `id` creates duplicates (not idempotent)
In `/upsert`, a row with an `id` UPDATEs; a row without an `id` always does a
plain `INSERT` (`server.js:707-717`). There is no unique key / `ON DUPLICATE`
on `SetName`(+`Year`), so importing the same no-id file twice inserts the sets
twice. This compounds with the partial-failure behavior below: when a chunk
fails mid-import, the natural user reaction is to re-run the whole file, which
duplicates every no-id row from the chunks that already committed.
Fix: dedupe on a natural key (e.g. `INSERT ... ON DUPLICATE KEY UPDATE` backed
by a unique index on `(SetName, Year)`), or match-existing-by-name before
inserting, or at minimum warn the user that re-running duplicates new rows.

#### High — No cross-chunk atomicity; a mid-import failure leaves a partial import
The client splits the file into 500-row chunks, each sent as a *separate*
request (`BulkUpdate.jsx:197-210`). Each `/upsert` request is its own
transaction (`server.js:692` begin / `719` commit / `722` rollback). So if
chunk 3 of 10 fails, chunks 1–2 are already committed, chunk 3 is rolled back,
and chunks 4–10 are never sent. The UI reports "Import stopped after N rows"
(`BulkUpdate.jsx:219`) but the table is left in a partially-updated state with
no way to resume or roll back the committed chunks.
Fix: make the import resumable (report the last successful row/offset so the
user can restart from there), or move chunking server-side within one
transaction, or at least state clearly in the alert that earlier chunks were
committed and that re-running will duplicate new rows.

#### High — Blank-but-present cells silently overwrite existing data, and the UI never warns
This is the known footgun, and the UI does not communicate it at all.
- `parseBulk` writes *every* mapped header column into each row object, blank or
  not: `obj[col] = (cells[idx] ?? '').trim()` (`BulkUpdate.jsx:51`).
- `/upsert` then writes every present column, coercing blanks destructively in
  `sanitize` (`server.js:683-690`): tinyint/`int`/`decimal`/`float` blank → `0`,
  date blank → `null`, varchar blank → `''`.
So a CSV that includes, say, a `TotalCards` or `PriceInfo` header with empty
cells will zero those columns on existing rows. The template download
(`BulkUpdate.jsx:151-160`) emits *all* `SET_COLUMNS` with mostly-blank example
cells, which actively steers users toward a destructive partial file. The intro
text (`BulkUpdate.jsx:~260`) and import panel contain no warning.
Fix: either treat blank cells as "leave unchanged" (drop empty keys from the
update set unless the user opts in to clearing), or add a prominent UI warning
that any present column overwrites — including blanks — and that partial files
should omit columns rather than leave them empty.

#### Medium — `catalog_status` enum has no coercion; a blank or bad value is invalid
`catalog_status` is `enum('none','base','full','verified')`, but `sanitize`
(`server.js:683-690`) has no enum branch, so it falls through to the varchar
path. A present-but-blank `catalog_status` becomes `''`, which is not a valid
enum member: under strict SQL mode the INSERT/UPDATE throws (aborting the whole
chunk per the transaction); under non-strict mode it stores the empty-string
error value. A typo value ("verifed") has the same problem.
Fix: add an enum branch that validates against the allowed members and
drops/defaults invalid or blank values instead of writing them.

#### Medium — No-id INSERT depends on DB defaults for `catalog_status` and `Year`
The INSERT path sets `UpdatedBy`, `PassFail`, and the three `*Status` flags
when absent (`server.js:710-714`) but not `catalog_status` or `Year`. New rows
rely on the column defaults. If `catalog_status` has no default and is
`NOT NULL`, no-id inserts without that column fail. Confirm the shared schema's
defaults (could not be verified without DB access); if `catalog_status`
defaults to `'none'` and `Year` is nullable/defaulted, this is fine.

#### Medium — tinyint flags are not clamped to 0/1
`sanitize` for tinyint returns `parseInt(s) || 0` (`server.js:685`), so a CSV
value of `2` is stored as `2` in `PriceInfo`/`TCDB`/`NoValue`/`*Status`, which
are semantically 1/0 flags. Downstream aggregation such as
`SUM(CASE WHEN PriceInfo = 1 ...)` (`server.js:1148`) silently ignores the `2`
rows, skewing the per-year "priced" counts. Fix: clamp flag columns to `s == 1 ? 1 : 0` (as `/batch` does at `server.js:614-616`).

#### Low — `UPDATE` reporting counts unchanged rows as "skipped"
`/upsert` increments `updated` only when `affectedRows > 0` (`server.js:704`).
MySQL's `affectedRows` for UPDATE counts rows actually *changed*, so
re-importing an unchanged export reports those rows as `skipped`, which is
confusing (they matched fine). Cosmetic; consider `CLIENT_FOUND_ROWS` or
relabeling.

#### Low — delete id parsing accepts `0`
`deleteText.split(/[^0-9]+/)` → `parseInt` → `Number.isInteger`
(`BulkUpdate.jsx:229`) and `server.js:764` both accept `0`. Harmless (id 0 won't
match) but it inflates the "unique IDs detected" count.

---

## Performance / systems

#### Medium — `/export` with no year selects the whole table into memory with `SELECT *`
`server.js:749-750` runs `SELECT * FROM table [WHERE Year = ?]` with no LIMIT
and buffers the full result into one JSON response; the client then holds it all
in memory to build the CSV (`BulkUpdate.jsx:175-178`). For the larger sports
this can be a multi-MB payload per request, with no streaming, pagination, or
proxy/HTTP timeout handling. It also selects all columns when only `SET_COLUMNS`
are used. Fix: stream the CSV from the server (or paginate), and select only the
needed columns.

#### Medium — `/bulkprogress` GET runs a full-table `GROUP BY Year` on every load
`server.js:1143-1159` scans the whole Sets table (`GROUP BY Year`, several
SUM/COUNT) with no guaranteed index on `Year`. It runs on mount and again after
every import and delete (`BulkUpdate.jsx:216, 243` call `fetchData`). On large
tables this is a repeated full scan. Fix: ensure an index on `Year` and/or cache
the rollup briefly.

#### Medium — `/upsert` executes one query per row inside the transaction
Each row issues its own UPDATE or INSERT sequentially (`server.js:693-718`), so
a 500-row chunk is 500 round trips holding a pooled connection for the whole
transaction. With `DB_CONN_LIMIT` defaulting to 3 per DB (`server.js:201`),
concurrent admin imports can saturate the pool and queue. Fix: batch inserts
into multi-row `INSERT` statements where possible.

#### Low — No rate limiting on any of these endpoints
There is no throttling on `/upsert`, `/export`, `/delete`, or `/bulkprogress`.
Admin-only limits the exposure, but a runaway client or compromised admin token
could hammer the shared MariaDB host (23 DBs share it). Consider a modest limiter
on the write/export paths.

#### Note — row caps are reasonable and consistent
`/batch` ≤ 500 (`server.js:572`), `/upsert` ≤ 2000/request (`server.js:672`),
client chunk 500 (`BulkUpdate.jsx:197`), client total guard 100k
(`BulkUpdate.jsx:195`), `/delete` ≤ 10000 (`server.js:765`), JSON body 25 MB
(`server.js:60`). These line up without gaps.

---

## UX / robustness

#### Medium — A file whose header has no `SetName`/`id` alias is parsed as headerless, importing the header row as data
`hasHeader = mapped.includes('SetName') || mapped.includes('id')`
(`BulkUpdate.jsx:40`). If a user's header uses only other names (e.g.
`Brand,Year,CardType`), `hasHeader` is false and the headerless branch
(`BulkUpdate.jsx:41-49`) treats *every* line — including the header — as data,
with `SetName = col0`. This silently imports a garbage set named after the
header and misreads all columns. Fix: detect a header more robustly, or require
an explicit confirmation when falling back to headerless mode.

#### Low — Delimiter is detected only from the header line
`const delim = lines[0].includes('\t') ? '\t' : ','` (`BulkUpdate.jsx:37`).
Semicolon-delimited (European) exports collapse to a single column, and a file
that is tab-delimited in the body but not the header is misread. Minor given the
template is comma-based.

#### Low — Unmapped columns are dropped silently
Headers that don't alias to a known column map to `null` and are ignored
(`BulkUpdate.jsx:39, 51`). A user who mistypes a header gets that column
silently discarded with no feedback. Consider surfacing "ignored columns: …".

#### Low — Error surfacing is coarse (`window.alert`), no per-row detail
Import/delete/export errors all funnel through `window.alert`
(`BulkUpdate.jsx:219, 247, 184`). A failed chunk reports only the raw server
message and a running total, not which row/offset failed, which makes a partial
import hard to recover from.

#### Low — Export date round-trip can shift by a day
The pool sets no `dateStrings` option (`server.js:204-213`), so `DATE` columns
come back as JS `Date` and serialize to a UTC ISO string in `/export`. On
re-import, `sanitize`'s date branch slices the first `YYYY-MM-DD`
(`server.js:687`), which can be the UTC-shifted day for non-UTC servers. Set
`dateStrings: true` (or format dates server-side) for a lossless round-trip.

#### Note — Template/export/import column round-trip is otherwise clean
Template headers, export columns, and the import alias map all derive from the
same `SET_COLUMNS` (`BulkUpdate.jsx:28-33`), and export rows are emitted in that
exact order (`BulkUpdate.jsx:177-178`). An exported file carries `id`, so
re-importing an unmodified export updates in place and is idempotent — the
duplicate risk above applies only to hand-built no-id rows.

---

## Summary of recommendations (highest leverage first)
1. Make imports non-duplicating and resumable: dedupe no-id inserts on a natural
   key, and either commit cross-chunk atomically or report a resumable offset.
2. Fix the blank-cell footgun: treat blank as "leave unchanged" or warn loudly;
   stop the template from encouraging mostly-blank partial files.
3. Add enum handling for `catalog_status` and clamp tinyint flags to 0/1.
4. Stream/paginate `/export` and index `Year` for `/bulkprogress`.
5. Clean up the `:db` validator (implement it or fix the comment; move
   `getConnection()` inside `try`) and validate the db↔table pairing.
