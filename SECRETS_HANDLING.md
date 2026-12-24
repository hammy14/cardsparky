# Secrets Handling (CardSparky)

How secrets are stored, rotated, and kept out of git. Written while closing the
"committed secrets" finding (tracker project 86, task 2079 → project 122, task 2524).

## Current state (verified 2026-12-23)

The repository is clean:

- **Tracked env files:** only `.env.example` and `.env.production.example` — both
  contain placeholders only (e.g. `JWT_SECRET=CHANGE_ME_TO_A_STRONG_SECRET`,
  `PC_TOKEN=CHANGE_ME`). No real values.
- **Real env files** (`.env`, `.env.production`, `.env.development`) are **not
  tracked** and do **not** appear anywhere in full git history
  (`git log --all --full-history -- .env .env.production .env.development` is empty).
- **`.gitignore`** excludes real env files and allows only the templates:
  ```
  .env
  .env.*
  !.env.example
  !.env.production.example
  ```

## The rule

- Secrets live **only** in the server's `.env` (and local dev `.env`), never in git.
- Only `*.example` templates — with placeholder values — are committed.
- Never paste real secret values into commits, logs, issues, or chat.
- Deploys do not push `.env` (secrets stay server-only; see `scripts/deploy.sh`).

## Where each secret lives

| Secret | Used by | Stored in |
|--------|---------|-----------|
| `DB_PASSWORD` | API → MySQL | server `.env` |
| `JWT_SECRET` | auth token signing | server `.env` |
| `PC_TOKEN` / PriceCharting key | price lookups | server `.env` |
| eBay keys (`EBAY_*`) | eBay integration | server `.env` |
| `PSA_API_TOKEN` | cert verification | server `.env` |

## Verify (run anytime)

```bash
git ls-files | grep -iE '\.env'                  # expect ONLY the two *.example files
git log --all --full-history -- .env .env.production .env.development   # expect empty
grep -nE '\.env' .gitignore                      # expect the ignore + allow-list above
```

## Rotation (MANUAL — do in each provider dashboard, then update the server `.env`)

Do this if a secret may have been exposed outside git (shared in chat/email, a
leaked backup, or during the GoDaddy migration). Recommended at least once now, since
`JWT_SECRET` and the PSA token were shared in a work chat.

1. **DB_PASSWORD** — change the MySQL user password in the host panel; update server `.env`.
2. **JWT_SECRET** — generate a new strong value (`openssl rand -base64 48`); update server `.env`.
   Note: changing this invalidates all existing sessions (everyone is logged out).
3. **PriceCharting (`PC_TOKEN`)** — regenerate in the PriceCharting account.
4. **eBay keys** — regenerate in developer.eBay.com; re-run OAuth as needed.
5. **PSA token** — regenerate in the PSA account.
6. After editing the server `.env`, restart the API: `pm2 restart cardsparky-api`.

Rotating never requires a code change — only the server `.env` and a restart.
