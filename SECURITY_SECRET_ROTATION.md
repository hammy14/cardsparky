# Secret Rotation — Required Manual Follow-up (#2079)

## Status
- `.env`, `.env.development`, `.env.production` are **git-ignored and not tracked** (verified with `git check-ignore`). No secrets live in the repo or its history.
- The templates `.env.example` / `.env.production.example` contain only placeholders.

## Why rotation is still needed
These real secrets existed in plaintext working-tree `.env` files and should be
rotated as a precaution (they may have been shared, screen-shared, or synced):

| Secret | Where | Rotate via |
|--------|-------|-----------|
| `DB_PASSWORD` (`tex7275_TexSparky`) | GoDaddy MySQL | cPanel → MySQL Databases → change user password, then update `.env` on the server |
| `JWT_SECRET` | Auth token signing (now used by the new login token) | Generate a new 64+ char random value. NOTE: rotating this invalidates all active sessions — users re-login. |
| `EBAY_CLIENT_SECRET` (PRODUCTION) | eBay dev portal | developer.ebay.com → your keyset → regenerate cert/secret |
| `EBAY_TOKEN_ENCRYPTION_KEY` | AES-256-GCM key for stored eBay tokens | Generate new 32-byte hex; re-encrypt or force eBay re-auth |
| `EBAY_DELETION_VERIFICATION_TOKEN` | eBay marketplace deletion endpoint | Regenerate + re-register in the eBay portal |
| `PRICECHARTING_API_KEY` / `SPORTSCARDSPRO_API_KEY` | Pricing APIs | Rotate in the vendor dashboards if exposure is suspected |

## Recommended
- Store production secrets in the host environment / a vault, not in files on disk.
- Keep only the `*.example` templates in the repo (already the case).
- This cannot be automated from here — it requires GoDaddy/eBay/vendor account access.
