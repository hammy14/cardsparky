# CardSparky Deploy Runbook (103126 release)

Covers the Research + My Cards review work (Denick projects 84 & 86). Read the
**breaking change** note before deploying.

## ⚠️ Breaking change — auth is now enforced
The API now requires a signed session token (issued at login) for the research
catalog endpoints, `/api/mycards/*`, and user management. Effects:
- **Every already-logged-in user must sign in again** after deploy to get a token
  (the client stores it as `cs_token` and the fetch interceptor attaches it).
- `JWT_SECRET` must be set in the server env (already present). If you rotate it
  (see #2079), all sessions invalidate — expected.

## 1. Pre-deploy checks
- [ ] Server `.env` / `.env.production` present with `JWT_SECRET`, `DB_*`, `DB_NAMES`, price API keys, eBay keys. (These are git-ignored; they live only on the server.)
- [ ] `DB_CONN_LIMIT` optional (defaults to 3 per database).
- [ ] Node 18+ on the host.

## 2. Build
```
npm ci
npm run build      # outputs dist/ (git-ignored; upload the built folder)
```

## 3. Database
No manual migration is required:
- **Indices** are already applied in production (idx_owner on CardValue + 184 research indices). To re-run idempotently: `node scripts/add-research-indices.mjs --apply`.
- **New tables auto-create** on first use (CREATE TABLE IF NOT EXISTS): `card_price_history`, `card_audit_log`, `bulk_update_progress` (all in `tex7275_IndCards`), plus the existing `mycards_usage` / `plan_requests`.
- Schema parity verified: all 23 sport set tables have `TCDB`/`ReleaseDate`.

## 4. Deploy (GoDaddy Node host)
1. Upload the app (server.js, `routes/`, `src/`, `public/`, `migrations/`, `scripts/`, `package.json`) and the freshly built `dist/`.
2. `npm ci --omit=dev` on the server (or ensure node_modules present).
3. Restart the Node process (cPanel "Restart App" / `pm2 restart` / the configured start command `node server.js`).
4. Confirm the health of DB pools via `GET /api/health` if enabled.

## 5. Post-deploy smoke tests
- [ ] Login returns a `token`; the UI loads for an admin.
- [ ] Research tab (admin): a Set Finder / Numbers / Card List edit saves (goes through `/research/:table/batch`). Without a token the same POST returns 401/403.
- [ ] Research → **Bulk Update** tab: per-year progress loads; a CSV import upserts; a year status saves.
- [ ] My Cards → Individual Cards loads, paginates, sorts, and the **live search** debounces.
- [ ] My Cards: inline edit saves; **bulk field edit** on selected rows; **Import CSV**; **Link only (no price)** in Add Cards; price **sparkline** shows in the card drawer after a couple of price changes.
- [ ] `/api/auth/users` requires admin.

## 6. Manual follow-up (owner only)
- [ ] Rotate live secrets per `SECURITY_SECRET_ROTATION.md` (#2079): DB password, `JWT_SECRET`, eBay prod secret, token encryption key, pricing API keys. Move them to host env/vault.
- [ ] (Optional) schedule `scripts/scheduled-price-refresh.mjs` via cPanel cron for automatic price refresh (#2072).

## 7. Rollback
- Frontend: redeploy the previous `dist/`.
- Backend: `git checkout <previous commit> -- server.js` (or redeploy prior build) and restart. The new tables/indices are additive and safe to leave in place.

## Still open (not in this release — need a testable environment)
- #2065 mobile card layout, #2070 add-card wizard, #2086 research route factory, #2088 status-model standardization. See the tracker tasks for plans.
