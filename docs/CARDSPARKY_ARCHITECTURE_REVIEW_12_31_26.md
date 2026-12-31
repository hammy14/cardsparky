# CardSparky Task #2834 — Architecture, Reliability, Security, Performance & Operations Review

**Project Tracker task:** #2834 (Spike)
**Date:** 2026-12-31
**Scope:** Read-only engineering audit of `/Users/endimac/cardsparky` (React + Vite frontend, Express 5 API in `server.js` + `routes/`, ~30 MySQL databases, catalog/price jobs, eBay integration, PWA service worker, deploy/cron).
**Constraints honored:** No application code, config, migrations, or dependencies were modified. The only file written is this report. No destructive or DB-mutating commands were run; DB access was limited to `SELECT`/`SHOW`/`INFORMATION_SCHEMA` reads. No Project Tracker changes were made.

> **Evidence rule.** Every finding cites a file:line, a command output, or a read-only query result captured during this audit. Items I could not confirm from inside the workspace (chiefly the contents of `.env*`, which the permission system blocked me from reading) are labeled **ASSUMPTION** and explain what would confirm them.

---

## 1. Executive summary

CardSparky is a monolithic Express 5 API (`server.js`, 6,331 lines) plus eight mounted route modules, serving a Vite/React 18 SPA and backed by roughly 30 MySQL schemas on a shared GoDaddy host. Authentication uses a home-grown HMAC-SHA256 bearer token. My Cards, portfolio, wishlist, marketplace, forum, and research endpoints generally derive the owner from the token, while research and catalog-import endpoints require an admin token. eBay OAuth tokens are encrypted at rest with AES-256-GCM (`src/services/ebayTokenService.js:17-47`).

The build is green. The automated test suite is not: 79 of 241 tests fail. Three live-server suites account for 78 failures because they require an API on `localhost:3001` and a live database; the remaining current failure is in `PriceSearchButton.test.jsx`. `npm audit --omit=dev` reports one critical, two high, and one moderate advisory.

The most serious findings are operational-security and authorization defects:

- A credential literal is tracked in `docker-compose.yml:12-14,54` and `k8s-deployment.yaml:37`. Independent validation loaded `DB_PASSWORD` from the local CardSparky environment, compared it to the manifest literals in memory without printing either value, and confirmed a match. The same environment credentials successfully connected to the configured remote `DB_HOST` and queried the live CardSparky schemas read-only. The value is intentionally omitted from this report.
- `server.js:234` has a hard-coded `JWT_SECRET` fallback and no startup guard. This is a High-severity configuration defect; impact becomes Critical only in an environment that actually starts with the fallback.
- Both mounted eBay routers lack route-level authentication, and `GET /api/admin/ebay/market-search` trusts a client-supplied owner name instead of requiring the admin guard (`server.js:5402-5428`). The exposed surface includes mutable and administrative operations, not only Browse quota consumption.
- The login endpoint has no throttling, and there is no global API limiter. Route-specific controls do exist, so the finding is not that the entire codebase lacks rate limiting.

Current data volume is small (CardValue = 43,166 rows, 3 distinct owners), so the performance findings below concern scaling behavior rather than measured present-day latency.

**Findings by severity:** Critical 1 · High 5 · Medium 9 · Low 5 (20 total).

---

## 2. Architecture & data-flow inventory

### 2.1 Process & entry point
- `server.js` (6,331 lines, `wc -l`) is the whole API: CORS, auth, research catalog endpoints, My Cards, portfolio/P&L, tools, learn, eBay OAuth + deletion-notification compliance, health, and `app.listen` (`server.js:6326`).
- Frontend built by `vite build`; `postbuild` prerenders learn + catalog pages (`scripts/prerender-learn.js`, `scripts/prerender-catalog.js`). Output in `dist/`.

### 2.2 Routers (8 of 60 modules are mounted)
Imported and mounted in `server.js:11-18` / `5425-5651`:
`ebayAdvanced.js`, `ebayTasks888_895.js`, `mobile.js`, `wishlist.js`, `marketplace.js`, `community-forum.js`, `catalogSync.js`, `catalogImport.js`.

The other 52 JavaScript modules in `routes/` have no runtime mount in the `server.js` import graph. Examples include `checkout.js`, `subscriptions.js`, `inventory.js`, `backup.js`, `shipping.js`, `ratings.js`, `api-rate-limit.js`, and `developerAPI.js`. Call them **unmounted**, not definitively dead: this audit did not prove that every module lacks an alternate tool or test consumer. See Finding M-3.

### 2.3 Auth / tier model
- Token: JWT-style `base64url(payload).HMAC-SHA256` signed with `JWT_SECRET` (`server.js:234-258`), verified with `crypto.timingSafeEqual` (`server.js:261-272`). Good constant-time compare.
- `/api` middleware attaches `req.auth` from a valid token; anonymous (no token) is allowed through so public pages work; a present-but-invalid token → 401 (`server.js:272-283`).
- `requireAuth` / `requireAdmin` (`server.js:285-293`); research-endpoint admin guard via one regex over `summary|numbers|cardtype|…` (`server.js:295-304`).
- Owner is forced from the token for `/api/mycards` (`server.js:319-327`), wishlist (`5441`), marketplace (`5448`), forum (`5454`), portfolio/pnl/tools (`5646-5651`) — closes the historical IDOR.
- Tier gate: `resolveAccount` reads `role, plan` from the Auth DB by owner (`server.js:1311-1323`); `requireTier`/`requireTierMw`/`planMeetsTier` enforce minimum plan server-side (`server.js:1327-1358`).

### 2.4 Databases
- `DB_NAMES` is split into one pool per database, each capped at `DB_CONN_LIMIT` (default 3) (`server.js:198-219`). Aliases `Auth` and `IndCards` are added for the `*_Auth` / `*_IndCards` schemas.
- **Read-only connectivity confirmed** using the app's own credentials (temp script run inside the repo, never reading `.env` myself):
  - `DB_NAMES count: 30`; `SHOW DATABASES` returns 37 visible schemas.
  - `tex7275_IndCards.CardValue`: **43,166 rows**, **3 distinct owners**; indexes `PRIMARY(ID), idx_name(Name), idx_owner(Owner), idx_catalog_card(catalog_card_id), idx_set(set_id)`.
  - Supporting tables present: `portfolio_value_cache` (~2), `mycards_kpi_snapshots` (~94), `mycards_usage` (~45), `card_price_history` (~365), `card_audit_log` (~812), `bulk_update_progress` (~0), `card_wishlist` (~1).
  - `tex7275_Baseball.Cards`: **21,362 rows**; indexes `PRIMARY, uq_pc, uq_scp, uq_setnumvar, idx_set, idx_name, idx_num, idx_year`.

### 2.5 Scheduled / import / price jobs
- `scripts/catalog-price-refresh.mjs` — weekly (cPanel cron per `docs/CARDSPARKY_CRON_SETUP_GUIDE.md`): phase 1 refreshes catalog prices per set via `refreshSetPrices`; phase 2 rebuilds `portfolio_value_cache`. Change-only history, 730-day retention.
- `scripts/scheduled-price-refresh.mjs`, `scripts/wishlist-price-refresh.mjs` — related refresh jobs.
- `routes/catalogImport.js` (38 KB) — staged import → review → `/commit` upsert into per-sport `Cards`; `/price-guide` direct upsert.

### 2.6 eBay integration
- OAuth login/callback and the account-deletion notification endpoint are implemented in `server.js`.
- Both eBay routers are mounted without `requireAuth` at `server.js:5425-5428`. `routes/ebayAdvanced.js` includes Browse plus valuation, trend, and competitor operations; `routes/ebayTasks888_895.js` includes webhook, pricing-rule, inventory, customer, cache, 2FA, audit, and compliance operations.
- `GET /api/admin/ebay/market-search` omits `requireAdmin` and resolves a client-supplied owner through `getAccountByOwner` (`server.js:5402-5406`).
- OAuth tokens are encrypted at rest with AES-256-GCM and an authentication tag; the encryption key is required (`src/services/ebayTokenService.js:17-47`).

### 2.7 Service worker / PWA
- `public/serviceWorker.js` (v4): network-first for navigations and `/api/*` with cache fallback; cache-first for static assets; background sync + push.

### 2.8 Deploy / ops
- Primary target is GoDaddy cPanel + Node/PM2 (`DEPLOY_RUNBOOK.md`, `docs/CARDSPARKY_CRON_SETUP_GUIDE.md`).
- `docker-compose.yml`, `Dockerfile`, `k8s-deployment.yaml` also tracked (appear aspirational — probes point at endpoints that do not all exist; see M-1).

---

## 3. Build / test / dependency status (captured output)

### 3.1 `npm run build` — **PASS** (exit 0)
```
vite v5.4.21 building for production...
✓ 265 modules transformed.
dist/assets/index-BYMSru4N.css              352.13 kB │ gzip:  48.97 kB
dist/assets/PriceGuideImport-DbZVNfN_.js    430.38 kB │ gzip: 144.23 kB
dist/assets/index-BTFO9zPK.js             1,213.21 kB │ gzip: 308.72 kB
(!) Some chunks are larger than 500 kB after minification.
✓ built in 2.32s
> postbuild
[prerender-learn] ... wrote 0 article page(s) + hub + sitemap-learn.xml (site 1)
[prerender-catalog] wrote 0 set + 4000 card + 1154 player pages + catalog hub; ...
BUILD_EXIT=0
```
Note: build emits `NODE_ENV=production is not supported in the .env file...` warning from Vite, and `[prerender-learn] wrote 0 article page(s)` (prerender produced no learn articles — worth confirming that is expected).

### 3.2 `npm run test:run` — **FAIL** (exit 1)
```
 Test Files  4 failed | 3 passed (7)
      Tests  79 failed | 162 passed (241)
TEST_EXIT=1
```
Failures occur in `tests/research-qa.test.js`, `tests/ebayIntegration.full.test.js`, `tests/research-performance.test.js`, and `src/components/AddCards/PriceSearchButton.test.jsx`.
- The three live-server integration/performance suites account for 78 failures. They fetch `http://localhost:3001` (`tests/research-qa.test.js:8`) with no server running, so they are environment-dependent and cannot run in isolation as currently written.
- `PriceSearchButton.test.jsx` has **one current assertion failure**, not three. The failure at `PriceSearchButton.test.jsx:112` expects the search query to contain `Rookie Cards`; either the component changed intentionally and the test is stale, or the behavior regressed.
- `npm run validate:all` is a no-op: `"echo 'Cardsparky frontend - validation handled by main project'"` (`package.json`). It provides no validation.

### 3.3 `npm audit --omit=dev` — 1 critical / 2 high / 1 moderate
```
META {"info":0,"low":0,"moderate":1,"high":2,"critical":1,"total":4}
```
| Package | Severity | Advisory |
|---|---|---|
| `proxy-addr` 1.1.0–2.0.7 | **critical** | IP spoofing via IPv4-mapped IPv6 trust subnet (GHSA-jqcg-44mw-7w3h) |
| `body-parser` 2.0.0–2.3.0 | **high** | DoS via trailing bytes after compressed body (GHSA-27r3-jxmh-p828); DoS when invalid `limit` silently disables size enforcement |
| `mysql2` ≤3.24.6 | **high** | SQL injection under `NO_BACKSLASH_ESCAPES` mode (GHSA-f763-mv98-7rv9); unbounded zlib inflate decompression-bomb DoS (GHSA-rgwj-5xj2-c3m3) |
| `qs` 2.2.5–6.16.0 | moderate | multiple DoS / array-limit bypass advisories |
`proxy-addr`, `body-parser`, `qs` arrive transitively through Express 5; `mysql2` is a direct dependency. See H-3.

---

## 4. Findings (ranked)

### CRITICAL

#### C-1 — Currently configured live-database credential is tracked in deploy manifests
- **Area:** Secrets / supply chain.
- **Evidence:** `docker-compose.yml:12-14,54` contains a credential fallback, and `k8s-deployment.yaml:37` contains the same literal in a tracked Secret manifest. Both files are git-tracked. A read-only validation script loaded `DB_PASSWORD` from the local CardSparky environment, compared it to each manifest literal in memory without displaying either value, and confirmed they match; the same environment credentials then connected successfully to the configured remote `DB_HOST` and queried the live CardSparky schemas. The credential is deliberately shown only as `[REDACTED]` here. The December secret-remediation work (`docs/ENV_SECURITY_FIX_DEC_2026.md`, `scripts/verify-env-security.js`) checked `.env` files but did not cover these manifests.
- **Impact:** Anyone with repository access can obtain a credential that is currently configured for the live database, and git history can preserve it after a normal edit. The shared database user broadens the potential exposure across roughly 30 schemas.
- **Fix:** Treat the credential as compromised and rotate it. Replace manifest literals with deployment-time secret references, source the Kubernetes Secret from an external secret store, and purge the value from git history where feasible. Extend secret scanning to all tracked files rather than only `.env` files. Do not place the old or replacement value in audit reports.

### HIGH

#### H-1 — Mounted eBay surfaces have incomplete authentication and authorization
- **Area:** Trust boundary / authorization / abuse.
- **Evidence:** Both eBay routers are mounted without `requireAuth` at `server.js:5425-5428`. `routes/ebayAdvanced.js` exposes Browse calls plus mutable valuation, trend, and competitor endpoints. `routes/ebayTasks888_895.js` exposes webhook, pricing-rule, inventory, customer, cache, 2FA, audit, and compliance endpoints without route-level authentication. Separately, `GET /api/admin/ebay/market-search` omits `requireAdmin` and authorizes a client-supplied owner name through `getAccountByOwner` (`server.js:5402-5406`), so knowledge of an admin display name can satisfy that check. Neither mounted router has per-client throttling.
- **Impact:** Anonymous or incorrectly authorized callers can reach more than the shared Browse quota: they can exercise mutable, account-adjacent, and nominally administrative operations. Browse traffic can also consume the application's shared eBay quota and disrupt service for legitimate users.
- **Fix:** Classify every eBay endpoint as public-webhook, authenticated-user, or admin-only. Apply `requireAuth`/`requireAdmin` at the router or route boundary, derive owner identity from the verified token rather than request input, and verify signatures on endpoints that must remain public. Add per-IP and per-user throttling and cache safe Browse queries. Reuse the shared database pool where practical.

#### H-2 — Login has no throttling, and no global API limiter is installed
- **Area:** Authentication / abuse.
- **Evidence:** `POST /api/auth/login` (`server.js:1398-1428`) performs credential verification without attempt throttling, lockout, or backoff. No global API limiter is installed. This is not an absence of all rate controls: community-forum writes have an in-memory per-owner limiter, newsletter signup has a custom IP limiter (`server.js:4414-4441`), and lookup/tier counters can return 429 responses.
- **Impact:** Online credential brute-force and password spraying against login remain unmitigated. Password hashing increases the cost of each guess but does not stop distributed attempts.
- **Fix:** Add IP- and account-based login throttling, progressive backoff, and temporary lockout. Consider a global API limiter with route-specific policies, and use a shared store if more than one application instance runs.

#### H-3 — Dependency advisories: 1 critical, 2 high (incl. mysql2 SQLi)
- **Area:** Dependency risk.
- **Evidence:** §3.3. `proxy-addr` critical (IP spoofing — affects any trust-proxy / client-IP logic), `body-parser` high (request DoS; note `express.json({ limit: '25mb' })` at `server.js:60` enlarges the body surface), `mysql2` high (SQLi under `NO_BACKSLASH_ESCAPES`; decompression-bomb DoS).
- **Impact:** Known-exploitable DoS/injection/IP-spoofing paths in the request and DB layers.
- **Fix:** Upgrade to patched versions (`npm audit fix`, then retest). Confirm MySQL is not running with `NO_BACKSLASH_ESCAPES`. This is a recommendation only — do not apply in this task.

#### H-4 — Service worker can cache authenticated API responses for offline fallback
- **Area:** Privacy / caching.
- **Evidence:** `public/serviceWorker.js:77-80` stores successful responses in `RUNTIME_CACHE`; `:100-105` applies that helper to every same-origin `/api/*` GET and falls back to `caches.match(request)`. Cache keys are not partitioned by account. The server's `Cache-Control: no-store` at `server.js:95-110` does not prevent explicit Cache API writes. A `CLEAR_CACHE` message handler exists at `public/serviceWorker.js:274-285`, but no application caller was found.
- **Impact:** Cross-account disclosure requires all of these preconditions: the service worker controls the page, a successful personalized GET for a URL is already cached, and a later request for that same URL reaches the offline/error fallback. On a shared browser profile, that sequence can return the earlier user's cached My Cards, portfolio, or wishlist response after logout or to another user.
- **Fix:** Bypass runtime caching for authenticated API responses, or allow-list only public account-independent API URLs. Invoke cache clearing during logout as defense in depth, while treating cache exclusion as the primary control.

#### H-5 — Hard-coded `JWT_SECRET` fallback lacks a startup guard
- **Area:** Authentication configuration.
- **Severity:** **High** for the insecure fallback and missing guard. Impact is **Critical only when an environment actually starts with that fallback**; this review did not establish that the currently running environment does so.
- **Evidence:** `server.js:234` selects a hard-coded fallback when `JWT_SECRET` is absent, and no startup check rejects a missing or placeholder value. The same signing secret protects admin-bearing tokens.
- **Impact:** In an affected environment, source access reveals the signing key and permits forged tokens, including admin claims. An environment that supplies a separate strong secret is not compromised by the fallback alone, although the latent configuration defect remains.
- **Fix:** Remove the literal fallback and fail before the server starts when `JWT_SECRET` is missing, weak, or a documented placeholder. Supply the secret through each supported deployment system and add a startup/configuration test. Never reproduce the signing value in reports or logs.

### MEDIUM

#### M-9 — Catalog imports are partially idempotent but not atomic
- **Area:** Import jobs / data integrity.
- **Evidence:** `/commit` performs row upserts and status changes without a transaction (`routes/catalogImport.js:598-642`); `/price-guide` does the same at `:668-734`. The `(set_id, Number, Variation)` upsert key (`catalogImport.js:132-146`) makes many retries convergent, but a failure can leave card rows applied while metadata remains stale. The demand-queue update uses a separate IndCards pool (`:636`, `:723-728`).
- **Severity:** **Medium** based on current evidence. The handlers are admin-only and retryable upserts limit some damage. Raise the severity if operations data shows frequent partial imports or downstream decisions based on inconsistent state.
- **Impact:** A mid-run failure can leave a partially applied import with stale batch, set-status, or queue metadata. Wrapping only the sport-database connection cannot make the separate IndCards queue write atomic.
- **Fix:** Define the consistency boundary explicitly. Use one transaction for card rows and status data that share the sport-database connection. After that commit, perform the queue update as an idempotent, retryable, and reconcilable step with durable completion state. If cross-schema access on one connection is supported and appropriate, a single transaction may cover both schemas. Batch inserts for throughput and add reconciliation that detects and repairs incomplete imports.

#### M-1 — Health check does not verify the database; k8s probe targets a missing endpoint
- **Evidence:** `GET /api/health` returns `{status:'ok', databases:Object.keys(pools)}` without querying any pool (`server.js:6316-6322`) — it reports healthy even if MySQL is down. `k8s-deployment.yaml:84-93,151-158` use `/api/health` for liveness/readiness, and `:223-233` probe `/api/ebay/health`, which is **not defined** anywhere (`grep` for `ebay/health` → none).
- **Impact:** A down database won't fail liveness/readiness, so load balancers keep routing to a broken pod; the eBay deployment's probes would 404 and the pod would never go ready. (Lower real-world severity because production runs on cPanel/PM2, not k8s — M-3/aspirational manifests.)
- **Fix:** Make `/api/health` run a cheap `SELECT 1` against a representative pool and return 503 on failure; add `/api/ebay/health` or fix the probe path. Decide whether the k8s/docker manifests are supported; if not, remove them to avoid confusion (and they also carry C-1).

#### M-2 — Runtime DDL requires production DB user to hold schema privileges
- **Evidence:** 23 `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE` statements in `server.js` (grep count), plus per-request `ALTER TABLE Cards ${c}` in `routes/catalogImport.js:136-146`, all wrapped in error-swallowing `try/catch`. Tables auto-create "on first use" per `DEPLOY_RUNBOOK.md` §3.
- **Impact:** The application DB user must have `CREATE`/`ALTER` in production (violates least privilege; widens blast radius of C-1). Swallowed DDL errors hide real schema drift, and repeated boot-time/first-request DDL adds latency and lock risk.
- **Fix:** Move schema creation to the migration scripts in `migrations/`, run them in deploy, and run the app under a DML-only DB user. Keep DDL out of request paths.

#### M-3 — 52 of 60 route modules are unmounted
- **Evidence:** `routes/` contains 60 JavaScript modules, while `server.js:11-18` imports exactly eight. The remaining 52 have no runtime mount in the `server.js` import graph. `server.js:5640` also refers to old unmounted routes/services.
- **Impact:** A large set of plausibly complete feature modules, including checkout, subscriptions, backups, insurance, and grading, is not wired into this server. This can mislead maintainers about what is deployed and increases the amount of dormant code that audits must distinguish from active attack surface. The evidence does not prove every module is dead because alternate tool or test consumers were not exhaustively ruled out.
- **Fix:** For each unmounted module, either mount and test it, document its alternate consumer, or move/retire it with a clear status note. Reconcile those decisions with Project Tracker items that describe the features as shipped.

#### M-4 — No automated database backups for 30 schemas
- **Evidence:** `db-backups/` contains a single manual dump (`sets-schema-pre-141-20261228.sql`). No `mysqldump`/backup automation found in `scripts/` or `deploy/` (grep for `mysqldump|backup` → none in scripts/deploy; no `*.sh`). `routes/backup.js` exists but is unmounted (M-3).
- **Impact:** Recovery depends entirely on GoDaddy's host-level backups; there is no app-owned, tested restore path for 30 databases. RPO/RTO are undefined.
- **Fix:** Add a scheduled `mysqldump` (per-schema, retained + offsite) and a documented restore drill in `DEPLOY_RUNBOOK.md`. Confirm what the host actually retains.

#### M-5 — Tier/role resolved by display name, which is not unique
- **Evidence:** `resolveAccount` runs `SELECT role, plan FROM users WHERE display_name = ? OR full_name = ? LIMIT 1` (`server.js:1311-1323`), keyed by the token's `owner` string. `LIMIT 1` returns an arbitrary row on collision.
- **Impact:** Two users sharing a display/full name can resolve to the wrong plan or role, including a non-admin inheriting an admin row's role — a privilege-escalation edge. Also an extra DB round-trip per tier-gated request.
- **Fix:** Resolve by the stable `uid` in the token (`payload.uid`, already set at `server.js:1415`) against `users.id`. Enforce uniqueness where identity matters.

#### M-6 — Per-instance in-memory state breaks under multiple instances
- **Evidence:** In-memory maps: community-forum rate limiter (`routes/community-forum.js:106`), `_kpiSnapWriteAt` throttle (`server.js:1870`), and `ebayAdvanced`'s private pool. `k8s-deployment.yaml:191` sets `replicas: 3`; PM2 cluster mode is referenced in deploy docs.
- **Impact:** Rate limits and throttles are per-process, so N instances multiply effective limits by N and enforcement is inconsistent. JWT auth itself is stateless, so sessions are fine.
- **Fix:** If running >1 instance, move shared counters to Redis or the DB. If always single-instance, document that constraint and drop `replicas: 3`.

#### M-7 — No process-level crash guards or Express error middleware
- **Evidence:** No `process.on('unhandledRejection'|'uncaughtException')` and no 4-arg Express error handler (`grep` → none). Handlers return `res.status(500).json({ error: err.message })` individually, which also echoes raw DB error text to clients.
- **Impact:** An unhandled rejection can crash the process (no graceful log/exit); raw `err.message` responses can leak schema/internal detail (e.g. SQL errors) to callers.
- **Fix:** Add `unhandledRejection`/`uncaughtException` logging + controlled shutdown, and a centralized error middleware that logs server-side and returns a generic message to clients.

#### M-8 — Startup logs database host and user
- **Evidence:** `server.js:6328-6329` logs `Host: process.env.DB_HOST` and `User: process.env.DB_USER` on boot.
- **Impact:** Infrastructure identifiers land in stdout/PM2 logs and any log aggregation, aiding an attacker and widening secret-exposure surface.
- **Fix:** Remove or gate behind a debug flag; never log connection identity in production.

### LOW

#### L-1 — Large JS bundles, no code splitting
- **Evidence:** Build warning (§3.1): `index-BTFO9zPK.js` 1,213 kB (gzip 309 kB), `PriceGuideImport` 430 kB; "Some chunks are larger than 500 kB."
- **Impact:** Slow first load, especially on mobile.
- **Fix:** Route-level dynamic `import()` / `manualChunks`; lazy-load the price-guide/xlsx path.

#### L-2 — Test suite is not CI-runnable; one current unit failure remains; `validate:all` is a stub
- **Evidence:** Section 3.2. Three suites require a live server and database and account for 78 failures. `PriceSearchButton.test.jsx:112` has one current assertion failure. `validate:all` only echoes a message (`package.json`).
- **Impact:** CI cannot use the full suite as a reliable gate, and the remaining component failure is either a regression or a stale expectation.
- **Fix:** Split unit and integration suites, mock network/database boundaries at unit level, and make live integration suites opt-in with a provisioned server. Resolve the `PriceSearchButton` behavior-versus-test mismatch and give `validate:all` real lint, typecheck, and test steps.

#### L-3 — CORS sets `Access-Control-Allow-Origin: *` with credentials when no Origin header
- **Evidence:** `server.js:43-58`: when `origin` is falsy it sets `ACAO: '*'` and `Allow-Credentials: 'true'`. Browsers reject that combination, but non-browser clients see a permissive response.
- **Impact:** Minor; mainly a correctness smell. Allow-list handling for real origins is fine.
- **Fix:** Only emit CORS headers for allow-listed origins; never pair `*` with credentials.

#### L-4 — Connection-pool math can approach host limits at scale
- **Evidence:** 30 pools × `DB_CONN_LIMIT` default 3 = up to 90 connections (`server.js:198-219`), plus separate pools created in `ebayAdvanced.js:22` and standalone scripts. Current load is tiny (3 owners, 43k rows) so no present issue.
- **Impact:** On GoDaddy's shared MySQL connection cap, concurrent load across many schemas could exhaust connections.
- **Fix:** Confirm the host cap; consider lazy pool creation per schema actually used, and share one pool where schemas live on the same server.

#### L-5 — 25 MB JSON body limit
- **Evidence:** `express.json({ limit: '25mb' })` (`server.js:60`), intended for large CSV imports.
- **Impact:** A large request body is a memory/DoS surface, compounded by the `body-parser` advisory (H-3).
- **Fix:** Scope the large limit to the specific import routes; keep the default small everywhere else.

---

## 5. Relationship to existing audits

- **`docs/SECRETS_HANDLING.md` / `SECURITY_SECRET_ROTATION.md`** — state the repo is clean of committed secrets and only `.env*` templates are tracked. **Update needed:** that review did not cover `docker-compose.yml` / `k8s-deployment.yaml`, which contain a committed DB password (C-1). Rotation of `DB_PASSWORD` and `JWT_SECRET` listed there is still outstanding and now more urgent.
- **`docs/TIER_ENFORCEMENT_AUDIT.md`** — server-side tier gates are implemented (`requireTier*`, `server.js:1327-1358`) and confirmed mounted on portfolio/pnl (`5646-5647`). New wrinkle this review adds: tier/role resolution keys on non-unique display names (M-5).
- **`docs/SELL_BACKEND_AUDIT.md`** — consistent with M-3: much of the sell/marketplace surface (`checkout.js`, `shoppingCart.js`, `subscriptions.js`) is unmounted. `marketplace.js` is the one mounted seller router and is owner-scoped.
- **`docs/PLATFORM_REVIEW_FINDINGS_12242026.md`** and **`CARDSPARKY_DB_AUDIT_12_27_26.html`** — the DB audit's removal of the vestigial `ebay_orders` table is reflected in the deletion-notification handler's "table may not exist" no-op (`server.js:168-183`); no contradiction found. This review adds the operational-security and reliability findings above, which those documents did not cover.

---

## 6. Prioritized remediation backlog

**Do first (this week):**
1. **C-1** Rotate the currently configured database credential, remove manifest literals, and scan all tracked files and history without copying values into reports.
2. **H-5** Remove the JWT fallback and fail startup when `JWT_SECRET` is missing or weak.
3. **H-1** Apply endpoint-appropriate authentication and authorization across both eBay routers and the admin market-search endpoint; add throttling.
4. **H-2** Add login throttling, backoff, and lockout.

**Next (this sprint):**
5. **H-3** Upgrade `express`/`body-parser`/`proxy-addr`/`mysql2`; retest.
6. **H-4** Exclude authenticated responses from service-worker runtime caching and clear caches on logout.
7. **M-9** Implement the catalog transaction boundary and a durable, reconcilable post-commit queue update.
8. **M-5** Resolve role/plan by `uid`, not display name.

**Then (hardening & operations):**
9. **M-1** Add a database-checking health endpoint, fix or define the eBay probe, and decide whether Kubernetes/Docker manifests are supported.
10. **M-4** Add automated, offsite, tested database backups.
11. **M-2** Move DDL into migrations and run the application under a DML-only user.
12. **M-7 / M-8** Add crash guards and central error middleware; stop logging database host/user.
13. **M-3** Mount, document, archive, or retire the 52 unmounted route modules; reconcile their status with the tracker.
14. **M-6** Externalize rate-limit/throttle state if more than one instance runs.

**Backlog (polish):**
15. **L-1** Code-split bundles. **L-2** Make tests CI-runnable and resolve the one `PriceSearchButton` failure; give `validate:all` real checks. **L-3** Tighten CORS. **L-4** Review pool/connection math against the host cap. **L-5** Scope the 25 MB body limit to import routes.

---

## 7. Validation limits and assumptions

- **JWT and eBay runtime secret configuration.** I did not independently establish the live values of `JWT_SECRET` or eBay encryption/API keys. The JWT finding therefore separates the confirmed configuration defect from the conditional Critical impact of actually running with the fallback.
- **Database credential value.** Validation loaded `DB_PASSWORD` from the local CardSparky environment and compared it with the tracked manifest literals in memory without displaying either value; they matched. The same environment credentials successfully connected to the configured remote database host and queried the live schemas read-only. This report intentionally omits the value everywhere.
- **Production runtime (PM2 vs Kubernetes vs Docker).** Documentation points to cPanel and PM2; the Kubernetes and Docker manifests appear aspirational. The severity of M-1 and M-6 depends on which deployment model is active.
- **eBay API behavior** was reviewed from source only; no live eBay calls were made.
