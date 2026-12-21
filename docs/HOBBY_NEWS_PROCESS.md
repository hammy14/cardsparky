# Hobby News — Keep-Up Process

How CardSparky stays current with industry and hobby news. One pipeline feeds
both the **Home page "Hobby News"** card and the **Learn Hub → Reference → Hobby
News** section — no separate work for each surface.

## The pipeline (already built)

```
RSS/Atom feeds ──fetch──▶ Denick `news` table (status: pending)
                               │
                   Admin review in Denick Admin Portal
                   (Content → Hobby News: Publish / Dismiss / Delete)
                               │
                        status: published
                               │
        GET /api/content/public/:siteId  (news[], 60s cache, CORS-open)
                               │
        ┌──────────────────────┴───────────────────────┐
  CardSparky Home "Hobby News"          Learn Hub → Hobby News
  (HomePage NewsSection)                (HobbyNewsGuide)
```

- **Fetcher:** `denick/routes/newsRss.js` — dependency-free RSS/Atom parser. Fetched
  content is treated as untrusted (tags stripped, lengths clamped). Every item
  lands in the review queue as `pending`; nothing goes live automatically.
- **Seed feeds (CardSparky = site 1):** Topps, Panini, Upper Deck, Bowman, Leaf,
  Fanatics, Donruss (Google News searches) + Cardboard Connection. Admins can
  add/edit/remove feeds in the Denick UI (`manufacturer_feeds` table).
- **Storage:** Denick `news` table, site-scoped. Status flow: `pending → published`
  (or `dismissed`/deleted).
- **Publish surface:** the public content endpoint returns only `published`,
  non-deleted items, newest first, capped at 30.

## Cadence (recommended)

| When | Who | Action |
|---|---|---|
| 2–3× per week | Admin | In Denick → Content → **Hobby News**, click **↻ Fetch latest** |
| Same session | Admin | **Publish** relevant items; **Dismiss** off-topic/duplicate noise |
| Monthly | Admin | Review the feed list — add new manufacturer/industry feeds, prune dead ones |

Optional automation: the Denick server can run a scheduled `runNewsFetch` tick to
keep the pending queue filled between reviews (publishing still stays manual, so
a human curates what goes live).

## Operating notes

- **Lead time:** the public endpoint is cached ~60s, so a publish appears on both
  surfaces within about a minute.
- **Quality bar:** publish manufacturer releases, set announcements, grading/industry
  updates. Dismiss listicles, pure price-speculation, and anything off-hobby.
- **Both surfaces, one action:** publishing once in Denick updates Home *and* Learn
  Hub — no code or per-site step.
- **Where to change feeds:** Denick Admin → Content → Hobby News → feed settings
  (backed by `manufacturer_feeds`). No deploy needed to add a feed.

## Future enhancements (not yet built)

- Email digest of the week's published news (needs a mailer — currently none
  configured in CardSparky).
- Tagging/categorizing news by sport so Learn Hub can filter.
