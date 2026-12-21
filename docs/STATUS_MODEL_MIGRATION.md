# #2088 — Status Model Standardization (ready to execute, not yet run)

Goal: make the three `*Status` columns (`CardTypeStatus`, `SetTypeStatus`,
`MFGBrandStatus`) consistent with the other flags by storing **tinyint 1/0**
(1 = Completed) instead of the strings `'Completed'`/`'New'`.

**Status: PREPARED, NOT EXECUTED.** It is destructive (column type change on 23
live tables) and must deploy *together* with the code changes below, with a
visual check of the Research tabs. Run it in a short window, not blind.

## Why it's safe to run (when coordinated)
Dry-run (`node scripts/migrate-status-model.mjs`) confirmed every one of the 23
tables holds **only** `'Completed'`/`'New'` in these columns — no NULLs, no
other values. So the transform is deterministic and the migration script backs
up each column into `_status_backup_<col>` before changing anything.

## Order of operations (single window)
1. Apply the **code changes** below and deploy `server.js` + the built frontend.
2. Immediately run: `node scripts/migrate-status-model.mjs --apply --i-have-deployed-code`
3. `pm2 restart cardsparky-api`
4. **Verify the Research tabs** (admin): Summary buckets, Set Finder MB/CT/ST
   checkboxes, Set Editor, Year Summary completion columns, Bulk Update.
5. If anything is wrong → rollback (below).

## Code changes required
### server.js (research queries)
Replace, for each of the 3 status columns:
- `X = 'Completed'`  → `X = 1`
- `X = 'New'`        → `X = 0`
- `COALESCE(X,'') = 'Completed'` → `X = 1`
- `COALESCE(X,'') <> 'Completed'` → `X = 0`
- `SUM(CASE WHEN X='Completed' THEN 1 ELSE 0 END)` → `SUM(X)`
- Summary `GROUP BY X` + `FIELD(X,'New','Completed',...)`: relabel for display,
  e.g. `SELECT CASE WHEN X=1 THEN 'Completed' ELSE 'New' END AS label ... GROUP BY X`.
- Batch handler `allowedCols`: coerce status writes to 1/0
  (`if (STATUS_COLS.includes(column)) val = (value === 'Completed' || value == 1) ? 1 : 0`).
- `/research/:table/add` inserts `'New'` for the three statuses → insert `0`.

### Frontend
- `SetFinder.jsx`: `InlineDoneCheckbox` `checked={row.XStatus === 'Completed'}` → `=== 1`;
  its onSave value `'Completed'/'New'` → `1/0`.
- `SetEditor.jsx`: same status checkbox read/write.
- `Summary.jsx`: still renders the server's `label`, which the query keeps as
  `'Completed'/'New'` (see relabel above) — no change needed if relabeled.

## Rollback
```
node -e '... per table: UPDATE t SET col = b.val FROM _status_backup_col b ...'
```
Or simply restore the pre-migration `server.js`/frontend and run the reverse:
```sql
ALTER TABLE `<table>` MODIFY `CardTypeStatus` VARCHAR(20);
UPDATE `<table>` t JOIN _status_backup_CardTypeStatus b ON b.id=t.id SET t.CardTypeStatus=b.val;
-- repeat for SetTypeStatus, MFGBrandStatus
```
The `_status_backup_<col>` tables created by the migration make this exact.

## Recommendation
Low functional benefit (purely internal consistency), real regression surface on
admin-only tabs. Worth doing, but as a deliberate windowed step with the Research
tabs open — not bundled into an unverified deploy.
