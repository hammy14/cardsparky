# CardSparky Platform Review — Spike Findings (project #132)

Investigation output for tasks 2602–2605. No production code changed by the
spikes themselves; recommended fixes are listed as follow-ups.

---

## 2602 — Deal Finder: logic + improvements

**Endpoint:** `GET /api/tools/deal-finder` (owner forced from token). Frontend:
`src/pages/tools/ToolsDealFinder.jsx`.

**How it works today:**
1. Load the owner's **15 most-recently-updated** `card_wishlist` rows.
2. For each, build an eBay query string = `Year Card Name #Number`.
3. Call the eBay **Browse API** (`searchItems`, limit 10, sort by price) and take the **lowest active listing**.
4. **"Market" baseline** = `current_price` **or** `target_price` from the wishlist row.
5. If lowest eBay price < market → it's a "deal"; `discountPct = (1 - price/market) * 100`.
6. Sort deals by discount desc.

**Gaps / improvement ideas (follow-ups):**
- **Weak market baseline.** `target_price` is the user's *wish* price, not market — it inflates/deflates "deals." Prefer the mapped catalog price (PriceCharting / SportsCardPro `current_price`) and fall back to target only if unmapped. *(high impact)*
- **No condition/grade matching.** A raw $5 listing "beats" a PSA 10 wishlist card falsely. Include grade/condition in the query or filter eBay results by condition/keywords. *(high impact)*
- **Active asking prices, not sold comps.** eBay Browse returns asking prices; true deal detection wants sold comps (Marketplace Insights — not yet approved). Label results as "below your market estimate," not "below market."
- **Sequential eBay calls, capped at 15.** Slow and rate-limit-prone. Parallelize with a small concurrency cap; consider caching per card for a few minutes.
- **No de-dupe / seller trust.** Surface seller feedback and filter obvious junk.

---

## 2603 — Login / auth review + Denick Admin Portal visibility

**Flow:** `POST /api/auth/login` → bcrypt compare `password_hash` → `signToken({uid, owner, role, plan})` (HMAC-SHA256 of a base64url JSON, `JWT_SECRET`, 8h TTL). The `/api` middleware attaches `req.auth` (anonymous allowed; a *present but invalid* token → 401). `requireAuth`/`requireAdmin` gate routes. `owner = display_name || full_name`.

**Findings:**
- 🟡 **`owner = display_name`** is fragile. All user data (CardValue, wishlist, portfolio, marketplace, forum) is keyed by this string. If a user's display name changes, their `owner` changes and their data is orphaned. Recommend keying data by a stable user id and treating display_name as a label. *(high impact, high effort — migration)*
- 🟡 **No login rate-limiting / lockout.** `POST /api/auth/login` has no throttle → brute-force exposure. Add per-IP/account rate limiting. *(security, medium effort)*
- 🟡 **Token in localStorage** (XSS can exfiltrate). Standard SPA tradeoff; acceptable with good CSP/escaping, but worth a CSP pass.
- 🟢 **Good:** HMAC secret from `JWT_SECRET` (not hardcoded), invalid tokens rejected, owner forced from token on owner-scoped routes (post Express-5 fix).
- ⚠️ **No refresh/rotation** — 8h hard expiry; users get logged out mid-session with no silent refresh.

**"Are all CoachEric users visible in the Denick Admin Portal?"**
- CardSparky users live in **`tex7275_Auth.users`** (on the cardsparky host).
- The Denick Admin Portal is a **separate app** (`denick-app`, its own DB/origin). CardSparky does **not** push users to Denick, and nothing observed has Denick reading `tex7275_Auth`.
- **Conclusion:** CoachEric/CardSparky users are **not** automatically visible in the Denick portal unless Denick is given read access (a cross-DB query or a CardSparky admin API Denick calls). This is an **integration gap**, not a bug. Follow-up: decide whether Denick should surface CardSparky users and build the read path (API or DB grant) if so.

---

## 2604 — Learn Hub: CardSparky vs CardVaultIndex

| Dimension | CardSparky | CardVaultIndex |
|---|---|---|
| Structure | **Registry-driven** (`learnRegistry.js`: CATEGORIES + SECTIONS with `Component`s), `LearnHubShell` with category sub-tabs, per-section reading view, `ArticleLayout`, related links | **Single page** `LearningHub.jsx` (~122 lines): static `learningPaths` array + links out to other pages |
| Content depth | ~30 components/guides (grading hub, glossary, buying, selling, care, reference, releases…) | A directory/landing page linking to a few pages |
| Progress tracking | Yes — `learnProgress.js`, Completion Matrix, Achievements, auto-complete on read | None |
| Guided paths | `LearningPaths` with progress | Static list of path names |
| Search / SEO | `LearnHubSearch`, `seo.js` (per-section meta) | None |
| Knowledge checks / quizzes | Yes (`KnowledgeCheck`) | None |

**Verdict:** CardSparky's Learn Hub is **substantially more built-out and the reference implementation**. CardVaultIndex's is a thin directory page.

**How to bring both to parity:**
- Short term: port CardSparky's registry pattern + progress tracking to CardVaultIndex, or embed the same content.
- Long term: extract a **shared Learn Hub package** (registry + shell + progress + SEO) consumed by both sites, with per-site content registries. *(large effort; biggest payoff in maintainability.)*
- Follow-ups: (a) CVI adopt registry/progress; (b) evaluate a shared component library across sites.

---

## 2605 — Google Analytics + AdSense components audit

**Google Analytics (GA4 via GTM): mostly built.**
- ✅ GTM container `GTM-PDMLDM7J` (head + `<noscript>`), `dataLayer`, SPA `page_view` on tab change, `track()` wrapper, 10 named events (page_view, add_to_wishlist, add_to_collection, newsletter_subscribe, plan_request, become_seller, publish_listing, place_bid, make_offer, begin_checkout).
- ✅ GA4 property + stream live (`G-C7S8KPE7GJ`), receiving `page_view`.
- ⏳ **Remaining (dashboard — task 2607):** confirm the GA4 Config tag + the Conversion Events tag forward custom events; mark Key events/conversions.
- 🟡 **Consent:** no CMP/consent-mode wired. Needed for EEA/UK if you have those visitors (and required before ads there).

**Google AdSense: NOT built at all.**
- ❌ No `adsbygoogle` loader script, no `ca-pub-XXXX` client id, no ad-unit components.
- ❌ No `public/ads.txt`.
- **To add AdSense (checklist):**
  1. AdSense account + **site approval** (manual; site must meet policy/content bars).
  2. `public/ads.txt` with `google.com, pub-XXXXXXXX, DIRECT, f08c47fec0942fa0`.
  3. AdSense loader script (`adsbygoogle.js?client=ca-pub-XXXX`) in `index.html` (or via GTM).
  4. A reusable `<AdUnit slot="…"/>` React component (pushes `(adsbygoogle=window.adsbygoogle||[]).push({})`), used at chosen placements.
  5. **Consent / CMP** (Google-certified) for EEA/UK — required for personalized ads.
  6. Policy review: ad density, placement near interactive UI, no accidental clicks.
- **Recommendation:** decide if ads fit the product (a paid-tier SaaS may not want AdSense). If yes, this is a dedicated follow-up project (code + account/approval + consent).

---

## 2608 — Express 5 (4→5) regression sweep (result)

Swept the backend for Express-5 breaking changes. **Result: clean apart from the two already-fixed issues.**
- ✅ **`req.query` read-only** — the only mutation sites were the force-owner middlewares; all fixed via `forceOwnerFromToken` (shadows `req.query` with `Object.defineProperty`). Remaining `req.query.*` references are reads only.
- ✅ **Reserved-word SQL alias** — `AS maxValue` collided with MariaDB `MAXVALUE`; backtick-fixed. Other aliases (`AS value`, `AS Value`) are non-reserved and valid.
- ✅ No removed APIs in use (`res.sendfile`, `app.del`, `req.param()` — none found).
- ✅ No wildcard `*` routes, no optional `:param?`, no regex route patterns (all removed/changed in path-to-regexp v8). `app.param()` is still supported in Express 5 and is used safely for `:db`/`:table`.

No further code changes required for the sweep.
