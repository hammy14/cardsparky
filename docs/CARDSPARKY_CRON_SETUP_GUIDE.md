# CardSparky — Cron Setup Guide

Schedule the **weekly catalog price & value refresh** in cPanel.

## What this sets up
A weekly job that runs `scripts/catalog-price-refresh.mjs`, which:
- Refreshes SportsCardsPro / PriceCharting prices on every catalogued set's cards (once per card — covers all owners).
- Rebuilds the per-user collection-value cache that Portfolio reads.
- Records a price-history point **only when a price changed** (kept ~2 years), so storage stays small.

Safe to run anytime; changes nothing beyond prices/value cache. The in-app on-demand per-card price check is unaffected.

## The command to schedule
Paste exactly as the cron **command** (one line):

```
cd /home/cardsparky/cardsparky-app && /home/cardsparky/.nvm/versions/node/v20.20.2/bin/node scripts/catalog-price-refresh.mjs >> logs/catalog-refresh.log 2>&1
```

> **Why the long node path?** cPanel cron runs with a minimal PATH and won't find `node` on its own (it's under nvm). The absolute path is required and has been pre-tested. If Node is ever upgraded, update the `v20.20.2` part (`which node` over SSH shows the current one).

## Step-by-step in cPanel
1. Log in to **cPanel**.
2. Under **Advanced**, click **Cron Jobs**.
3. *(Optional)* Set a **Cron Email** at the top to get output/errors emailed.
4. Under **Add New Cron Job**, set the schedule to **weekly** — Common Settings → **"Once Per Week (0 3 * * 0)"**, or manually:

   | Minute | Hour | Day | Month | Weekday |
   |--------|------|-----|-------|---------|
   | 0 | 3 | * | * | 0 (Sunday) |

5. Paste the command (above) into the **Command** box.
6. Click **Add New Cron Job**.
7. Confirm it appears under **Current Cron Jobs**.

Runs every Sunday at 3:00 AM server time.

## Verify it works
Don't wait for Sunday — either temporarily set the schedule a few minutes out in cPanel, **or** run it once over SSH:

```
cd /home/cardsparky/cardsparky-app && /home/cardsparky/.nvm/versions/node/v20.20.2/bin/node scripts/catalog-price-refresh.mjs >> logs/catalog-refresh.log 2>&1
```

Then check the log:

```
tail -20 /home/cardsparky/cardsparky-app/logs/catalog-refresh.log
```

A good run shows `phase 1: catalog price refresh`, per-set `updated X/Y, history +N`, `value cache rebuilt for N owners`, and `done`.

## Troubleshooting
| Symptom | Fix |
|---|---|
| `node: command not found` | Use the full `/home/cardsparky/.nvm/.../node` path. |
| Nothing in the log / no file | Ensure `logs/` exists; keep the leading `cd` so `.env` resolves. |
| Worked before, fails after a host update | Node was upgraded — update the version in the path (`which node`). |
| Prices didn't change | Expected if the market didn't move (history is change-only); `price_updated_at` advancing proves it ran. |

## Good to know
- **Weekly is intentional:** prices don't swing day-to-day; weekly is ~7× less API/storage than nightly.
- **Scales cheaply:** change-only history + ~2-year retention keep the series small even at millions of cards.
- **Grows with your catalog:** only touches catalogued sets, so new imports are covered automatically.
