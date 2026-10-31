---
inclusion: manual
---

# Deploying CardSparky to GoDaddy VPS

Use this whenever the user says something like "deploy", "push to GoDaddy",
"push to production", or "update the live site". Confirm with the user before
running these steps if they didn't explicitly ask to deploy.

## Environment

- **VPS**: `132.148.76.22`, cPanel account `cardsparky`, no sudo/root access.
- **SSH shortcut**: `ssh cardsparky-vps` (configured in local `~/.ssh/config`,
  uses key `~/.ssh/cardsparky_deploy`, no passphrase). Works from any local
  terminal on this Mac.
- **Frontend document root**: `~/public_html/` on the VPS — static files only
  (the built `dist/` output goes here directly, not nested in a subfolder).
  `index.html` must sit at the root.
- **Backend app directory**: `~/cardsparky-app/` on the VPS — **outside**
  `public_html`, never web-servable. Contains `server.js`, `routes/`,
  `src/services/`, `src/config/`, `package.json`, `package-lock.json`,
  `node_modules/`, and `.env` (chmod 600, real production secrets).
- **Backend process manager**: `pm2`, process name `cardsparky-api`, listens
  on port 3003 internally. No systemd/sudo startup registered — if the whole
  VPS reboots (rare), SSH in and run `pm2 resurrect` once.
- **Routing**: `~/public_html/.htaccess` proxies `/api/*` to
  `http://127.0.0.1:3003/api/*` via `mod_rewrite` + `[P,L]`, and falls back to
  `index.html` for any other unmatched path (SPA routing for React Router).
  Don't touch the cPanel-generated PHP handler block at the top of that file.

## Deploy: Frontend-only change

Anything under `src/` (React components, pages, styles) with no `server.js`
or `routes/`/`src/services/`/`src/config/` changes.

```bash
cd /Users/endimac/cardsparky
npx vite build --mode production
scp -r dist/* cardsparky-vps:~/public_html/
```

Then verify the new hashed asset filenames are actually referenced and live:
```bash
curl -sk "https://cardsparky.com/" | grep -o "index-[A-Za-z0-9_]*\.\(js\|css\)"
```
Optionally clean up old hashed asset files left behind in
`~/public_html/assets/` from the previous build (Vite renames on every build,
so stale ones just sit there unused — harmless but worth tidying):
```bash
ssh cardsparky-vps "ls ~/public_html/assets/"
# then rm any filenames that don't match the new build's output
```

## Deploy: Backend-only change

Anything in `server.js`, `routes/*.js`, `src/services/*.js`, `src/config/*.js`.

```bash
cd /Users/endimac/cardsparky
scp server.js cardsparky-vps:~/cardsparky-app/server.js
# if routes/ or src/services/ or src/config/ changed, upload those too, e.g.:
# scp routes/<changed-file>.js cardsparky-vps:~/cardsparky-app/routes/
# scp src/services/<changed-file>.js cardsparky-vps:~/cardsparky-app/src/services/
ssh cardsparky-vps "pm2 restart cardsparky-api && sleep 2 && pm2 status"
```

If `package.json` dependencies changed, also run on the VPS after uploading
the new `package.json`/`package-lock.json`:
```bash
ssh cardsparky-vps "cd ~/cardsparky-app && npm install --omit=dev"
```

## Deploy: Both frontend and backend changed

Run the frontend steps, then the backend steps, in either order — they're
independent (frontend is static files, backend is a separate pm2 process).

## .env / secrets changes

`.env.production` locally mirrors `~/cardsparky-app/.env` on the VPS. If you
update a secret locally (API key, DB password, JWT secret, etc.), push it and
restart:
```bash
scp .env.production cardsparky-vps:~/cardsparky-app/.env
ssh cardsparky-vps "chmod 600 ~/cardsparky-app/.env && pm2 restart cardsparky-api"
```
**Never** upload `.env` into `public_html` — it must only ever live in
`~/cardsparky-app/.env`, outside the web-servable directory.

## Post-deploy verification (always do this)

1. Confirm pm2 is `online` with no crash-loop (`↺` restart count shouldn't
   jump unexpectedly):
   ```bash
   ssh cardsparky-vps "pm2 status"
   ```
2. Confirm the API responds with real data (adjust the endpoint to something
   relevant to the change just made):
   ```bash
   curl -sk "https://cardsparky.com/api/tex7275_Baseball/setfinder/BaseballSets?perpage=1"
   ```
3. Confirm the root page loads:
   ```bash
   curl -sk -o /dev/null -w "%{http_code}\n" https://cardsparky.com/
   ```
4. If anything looks wrong, check the pm2 error log before assuming it's a
   caching issue:
   ```bash
   ssh cardsparky-vps "pm2 logs cardsparky-api --lines 30 --nostream"
   ```
   Note: pm2 log files are append-only across restarts — old stale errors
   from a previous failed deploy will still show at the top of the tail.
   Look at the *timestamp/order*, not just presence of an error line.

## Known gotchas (things that already bit us once)

- `server.js` imports from `./routes/*.js` and `./src/services/*.js` — those
  directories must exist on the VPS or the app will crash-loop with
  `ERR_MODULE_NOT_FOUND`. If a fresh file in either folder is added locally,
  it must be uploaded too.
- `pm2 restart` sometimes doesn't pick up a truly fresh filesystem state if
  files were uploaded *after* the process was already crash-looping — if
  restart doesn't fix a `MODULE_NOT_FOUND` error, use `pm2 delete
  cardsparky-api` then `pm2 start server.js --name cardsparky-api` instead of
  just `restart`.
- Never leave `.env`, `server.js`, `package.json`, or any source folder
  inside `~/public_html/` — only the built `dist/` output belongs there.
