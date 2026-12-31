# CardSparky Task #2846 — Traffic, SEO & Distribution Strategy

**Date:** 2026-12-31  
**Market:** United States first, with global expansion notes  
**Scope:** Read-only audit and recommendations. No application code, database, tracker, configuration, deployment, analytics-container, or production changes were made.  
**Evidence standard:** Repository observations use absolute `file:line` citations. Public checks and primary web sources were accessed 2026-12-31. Web-source content is paraphrased.  
**Data caution:** No Google Search Console, Bing Webmaster Tools, GA4, CRM/ESP, social-platform, rank-tracker, backlink, customer-research, revenue, or keyword-volume export was provided. This report does **not** claim current rankings, search volume, traffic, conversion rate, subscriber count, or market share.

---

## 1. Executive decision

CardSparky should not scale programmatic pages or paid/creator distribution yet. Its first growth job is to make a small, trustworthy public surface measurable and indexable.

The current product has useful foundations:

- static catalog and Learn prerender pipelines exist;
- apex-host redirects are working;
- a live GTM container contains GA4 measurement ID `G-C7S8KPE7GJ`;
- a homepage newsletter endpoint stores deduplicated signups;
- product events cover several meaningful actions;
- catalog, collection, release, market, Learn, and community data can support differentiated content.

The main constraints are more fundamental:

1. **Public discovery and conversion are disconnected.** The raw root HTML contains page metadata and GTM (`/Users/endimac/cardsparky/index.html:4-35`), but the app mount (`#root`) itself is empty before JavaScript renders (`/Users/endimac/cardsparky/index.html:38-44`). A new visitor reaches a sign-in screen and must click “Continue as Guest” before seeing acquisition content. No self-service create-account path appears on that screen (`/Users/endimac/cardsparky/src/App.jsx:115-115`; `/Users/endimac/cardsparky/src/pages/LoginPage.jsx:18-52`).
2. **Learn is not publicly distributed as content.** The live `/learn/` page says “No published guides yet”; no article files were generated. The rich in-app registry has 40 sections, but those query-string views are not the clean prerendered pages (`/Users/endimac/cardsparky/scripts/prerender-learn.js:162-236`; `/Users/endimac/cardsparky/src/components/LearnHub/learnRegistry.js:57-170`).
3. **Catalog publishing is volume-capped, not quality-gated.** The captured output contains 5,157 catalog URLs: 4,000 cards, 1,154 players, three catalog pages, and zero set pages. Of 4,000 card pages, 2,186 say that market value is unavailable; 342 player pages represent one card. The generator includes every named card up to 2,000 per sport and publishes every generated page to the sitemap (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:138-157`; `/Users/endimac/cardsparky/scripts/prerender-catalog.js:230-298`).
4. **Technical signals conflict.** Live `www` redirects to apex, while the SPA Learn manager emits `www` canonicals and query URLs (`/Users/endimac/cardsparky/src/components/LearnHub/seo.js:4-49`). The tracked legacy Learn sitemap also contains `www` query URLs (`/Users/endimac/cardsparky/public/learn-sitemap.xml:4-37`).
5. **Performance is an acquisition risk.** The live main JS and CSS transferred without HTTP compression in the audit at 1,217,248 and 352,147 bytes. Almost all application surfaces are eagerly imported (`/Users/endimac/cardsparky/src/App.jsx:1-31`).
6. **Distribution systems are incomplete.** Static generated landing pages contain no analytics script. The social and email automation services are in-memory/simulated and are referenced only by unmounted routes or an unrendered component; no mounted production consumer was found (`/Users/endimac/cardsparky/src/services/socialMediaService.js:197-277,320-351`; `/Users/endimac/cardsparky/src/services/emailMarketingService.js:6-42,211-248`). The dedicated Newsletter page displays hard-coded subscriber numbers and confirmation claims while its submit handler only changes React state (`/Users/endimac/cardsparky/src/pages/NewsletterPage.jsx:17-108`; `/Users/endimac/cardsparky/src/services/emailMarketingService.js:214-248`).

### Recommended growth sequence

- **Days 0–30:** fix index control, canonical consistency, soft 404s, public landing/conversion paths, measurement, bundle delivery, and Learn build failure behavior. Do not add indexed catalog volume.
- **Days 31–90:** publish five source-reviewed pillars, launch a quality-gated catalog pilot of at most 200 URLs, connect real email confirmation/preferences, and run two attributable community/creator pilots.
- **Days 91–180:** scale only page types and channels that pass indexation, engagement, activation, accuracy, privacy, and cost guardrails.

The north-star outcome should be **qualified organic activations that become retained collectors**, not impressions or indexed URL count. Define a qualified activation as an attributable new user who completes a first-value action, such as adding a first card, saving a wishlist item, completing a pricing worksheet, setting a price alert, or completing a Learn lesson. Define retention from first-party data only after a baseline exists.

---

## 2. Scope, method, and limitations

### 2.1 Audited surfaces

- application architecture and public entry experience;
- catalog and Learn prerendering;
- robots, sitemaps, canonical tags, metadata, JSON-LD, status codes, and internal links;
- bundles, caching, compression, fonts, and service worker behavior;
- GTM/GA4 hooks, Learn analytics, product events, and attribution readiness;
- social sharing, newsletter/email, community, affiliates, public API widgets, conversion, and retention surfaces;
- content, social/video, communities, partnerships, and product-led acquisition opportunities.

### 2.2 Repository method

The audit read tracked source and current generated `dist/` output. It did not run the build because the assignment required a read-only audit. A prior same-day build record reports a successful build, zero Learn article pages, 4,000 card pages, 1,154 player pages, a 1,213 kB main chunk, and a failing test suite (`/Users/endimac/cardsparky/docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:78-105`).

The generated output was counted directly in two ways. First, every `<loc>` in `dist/sitemap-catalog.xml` was counted and grouped by the URL path's first segment: `catalog` 3, `card` 4,000, `player` 1,154, and `set` 0, for 5,157 total. Second, generated `index.html` files were counted under `dist/catalog/**` (3), `dist/card/**` (4,000), `dist/player/**` (1,154), and `dist/set/**` (0). The 2,186 unavailable-value pages are card files containing the exact generated sentence `Market value not yet available for this card.` (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:243-245`). The 342 one-card player pages are files whose summary matches the exact generated singular pattern `1 <vertical> card tracked on CardSparky.` (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:285-288`). Those counts describe the captured build and live output, not search-engine indexation.

The import/mount-graph review started from the frontend entry and render graph (`/Users/endimac/cardsparky/src/main.jsx:1-28`; `/Users/endimac/cardsparky/src/App.jsx:1-31,123-164`) and the server import and Express mount graph (`/Users/endimac/cardsparky/server.js:11-18,5425-5460`). It searched source imports/requires, JSX rendering, and route mounts. The email service has source-level consumers in `EmailMarketing.jsx` and `routes/emailMarketing.js`, and the social service has a source-level consumer in `routes/socialMedia.js` (`/Users/endimac/cardsparky/src/components/EmailMarketing.jsx:6-10`; `/Users/endimac/cardsparky/routes/emailMarketing.js:6-9`; `/Users/endimac/cardsparky/routes/socialMedia.js:6-9`). The current app does not render that component, and the current server does not import or mount either route, so no mounted production consumer was found.

### 2.3 Safe public checks

Only anonymous `GET`/`HEAD` requests were used. No form was submitted and no state was changed.

| Check, 2026-12-31 | Observed result | Meaning |
|---|---|---|
| `https://cardsparky.com/` | 200, 4,079-byte HTML shell, apex canonical | Root is reachable, but raw HTML has no rendered product copy or public navigation. |
| `https://www.cardsparky.com/` | 301 to apex, then 200 | Apex is the effective host. |
| `/robots.txt` | 200; allows all; points to apex `/sitemap.xml` | Basic discovery works. |
| `/sitemap.xml` | 200; catalog and Learn child sitemaps | Sitemap index is reachable. |
| `/sitemap-catalog.xml` | 200; 5,157 URLs | Discovery volume exists, but inclusion is not evidence of quality or indexation. |
| `/sitemap-learn.xml` | 200; only `/learn/` | No Learn articles are currently exposed in the live sitemap. |
| `/learn/` | 200; “No published guides yet.” | CMS-to-static distribution is empty. |
| `/learn/collecting-101/` | 200 homepage shell with homepage canonical | Missing Learn article is a soft 404. |
| random nonexistent paths | 200 homepage shell with homepage canonical | Hosting fallback creates soft 404s. |
| `/catalog/baseball/` | 200; says `0 sets · 2000 cards catalogued` | The page promises sets while exposing no set links. |
| `/player/pokemon/pikachu/` | 200; 12 repeated `#49` entries, many without set context | Entity grouping is too ambiguous for a high-quality player page. |
| public community API | 200; reported three collectors | Public social proof is live but too small and possibly seed/test data; the prior catalog audit explicitly could not classify the three owners (`/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:89-103`). |
| live JS/CSS with `curl --compressed` | JS 1,217,248 bytes; CSS 352,147 bytes; no `Content-Encoding` | Production did not compress these responses during the check. |
| hashed asset headers | one-year immutable cache | Asset caching is good once a visitor downloads the files. |

Response timing from one audit location is not field performance and must not be treated as Core Web Vitals.

### 2.4 Evidence limitations

- No authenticated production behavior was exercised.
- No browser rendering, Lighthouse lab run, CrUX field dataset, Rich Results Test, URL Inspection result, mail delivery, or social unfurl debugger was available.
- No search demand or competitive-gap claim is quantified. Keyword priorities below are hypotheses to validate with first-party query and site-search data.
- Legal, tax, privacy, advertising, intellectual-property, and email recommendations require qualified review before implementation.

---

## 3. Current-state scorecard

**Rubric:** 0 absent; 1 prototype or materially broken; 2 partial; 3 usable with gaps; 4 strong; 5 measured and continuously controlled. Scores are audit judgments, not external benchmarks.

| Area | Score / 5 | Current evidence | Immediate decision |
|---|---:|---|---|
| Crawl/status control | 1.5 | Existing static files return 200, but arbitrary missing routes also return 200 via the catch-all rewrite (`/Users/endimac/cardsparky/deploy/.htaccess:26-32`). | Add real 404/410 handling before expansion. |
| Prerendering | 2.0 | Both pipelines exist, but both fail soft and exit 0; Learn can ship empty (`/Users/endimac/cardsparky/scripts/prerender-learn.js:162-170`; `/Users/endimac/cardsparky/scripts/prerender-catalog.js:302-337`). | Make empty/stale output a release gate with last-good fallback. |
| Sitemap/robots | 2.0 | Live documents resolve, but every generated URL is included and every build date becomes `lastmod` (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:99-104`; `/Users/endimac/cardsparky/scripts/prerender-catalog.js:324-332`). | Include only canonical 200 indexable URLs; use content modification dates. |
| Canonicals/URL model | 1.5 | Apex is live, but Learn SPA uses `www` query canonicals (`/Users/endimac/cardsparky/src/components/LearnHub/seo.js:31-58`). | Standardize apex clean paths everywhere. |
| Schema | 2.0 | Catalog emits `CollectionPage`/`Product`; Learn emits `Article`/optional FAQ (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:200-209`; `/Users/endimac/cardsparky/scripts/prerender-learn.js:198-209`). Offers incorrectly describe observed values as in-stock offers. | Model visible facts honestly; add breadcrumbs and dates. |
| Internal linking | 2.0 | Static catalog links among entities, but zero set pages were captured and SPA Learn links are buttons/history updates, not crawlable anchors (`/Users/endimac/cardsparky/src/components/LearnHub/ArticleLayout.jsx:63-74`). | Build a clean, anchor-based hub/pillar/entity graph. |
| Catalog page quality | 1.5 | 2,186/4,000 card pages lack a market value; 342 player pages have one card; publishing uses row caps rather than quality gates. | Freeze scale; launch a scored pilot. |
| Learn organic readiness | 1.5 | Rich in-app registry, search, paths, progress, and related content exist, but live static output has no articles (`/Users/endimac/cardsparky/src/components/LearnHub/LearnHubShell.jsx:38-107`). | Repair publishing parity, then publish source-reviewed pillars. |
| Performance/bundles | 1.0 | Main bundle is 1.22 MB transferred live; imports are eager; only PriceGuideImport is lazy in current source. | Route-split, compress, self-host/subset fonts, add budgets and RUM. |
| Analytics | 2.5 | GTM/GA4 is live; SPA page views and meaningful product events exist (`/Users/endimac/cardsparky/src/App.jsx:90-106`; `/Users/endimac/cardsparky/src/utils/track.js:1-9`). Static organic pages and key funnel stages are unmeasured. | Define event/attribution contract and validate DebugView. |
| Sharing | 1.0 | A share URL service is referenced by an unmounted route, but no mounted production consumer was found; static pages lack OG images and tracking (`/Users/endimac/cardsparky/src/services/socialMediaService.js:280-317`; `/Users/endimac/cardsparky/routes/socialMedia.js:6-9`). | Ship privacy-safe entity/share cards with Web Share + copy fallback. |
| Email/newsletter | 1.5 | Homepage signup persists email/IP with dedupe and rate limiting (`/Users/endimac/cardsparky/server.js:4414-4452`), but confirmation, preferences, suppression, sending, and lifecycle are absent. | Choose an ESP and implement consent-to-unsubscribe end to end. |
| Social/channel operations | 1.0 | Social service posting, feeds, and metrics are in-memory simulations; its source consumer is an unmounted route, and no mounted production consumer was found (`/Users/endimac/cardsparky/src/services/socialMediaService.js:190-255,320-351`; `/Users/endimac/cardsparky/routes/socialMedia.js:6-9`). | Treat editorial distribution as an operating process, not this service. |
| Community | 2.5 | Signed-in forum has threads, replies, likes, flags, and moderation; public community widget is aggregate-only (`/Users/endimac/cardsparky/src/pages/CommunityForumPage.jsx:16-119`; `/Users/endimac/cardsparky/server.js:4318-4355`). | Keep forum member-first; earn external community trust before promotion. |
| Acquisition/conversion | 1.5 | Guest home has useful widgets and newsletter, but login is the first rendered experience, “Why sign up” has no CTA, and “Start Learning” navigates to nonexistent tab key `learn101` (`/Users/endimac/cardsparky/src/pages/HomePage.jsx:329-343`; `/Users/endimac/cardsparky/src/pages/HomePage.jsx:578-624`). | Create public intent landing pages and a working signup/activation handoff. |

---

## 4. Technical, catalog, and Learn audit

### 4.1 Architecture and public entry

CardSparky is a Vite/React SPA with query-parameter top-level navigation. Tab changes use `history.replaceState` and render one eagerly imported surface (`/Users/endimac/cardsparky/src/App.jsx:76-106`; `/Users/endimac/cardsparky/src/App.jsx:123-164`). Learn sections add `tab=learn&section=<key>` via History API (`/Users/endimac/cardsparky/src/components/LearnHub/learnRegistry.js:202-210`).

That model is suitable for the signed-in application but weak as the public acquisition architecture:

- the raw root includes metadata and GTM, but its app mount is an empty `<div id="root">` before the module script renders the application (`/Users/endimac/cardsparky/index.html:4-44`);
- an unauthenticated visitor sees login before public value (`/Users/endimac/cardsparky/src/App.jsx:115-115`);
- the login page offers sign-in and guest continuation, not account creation (`/Users/endimac/cardsparky/src/pages/LoginPage.jsx:24-52`);
- public organic pages are separate static HTML documents with no shared navigation, footer, account CTA, analytics, service worker, or live app hydration (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:48-90`).

**Recommendation:** separate public acquisition routes from authenticated application routes. Public routes should render crawlable HTML and remain usable without a session. Google can process JavaScript, but crawling, rendering, and indexing are distinct stages; static public HTML reduces that dependency [W4]. A CTA may move a user into `/app/...` or the existing tab UI after signup/login. Do not require “Continue as Guest” to read a guide, browse a catalog entity, evaluate the product, or subscribe.

### 4.2 Status codes and soft 404s

The Apache fallback serves `index.html` for every nonexistent non-asset path (`/Users/endimac/cardsparky/deploy/.htaccess:26-32`). Public checks confirmed HTTP 200 for a random path, a nonexistent card, a nonexistent catalog sport, and a missing Learn article.

**Required behavior:**

- unknown public content route: 404 with a useful public not-found page;
- intentionally removed item with no replacement: 410 where operationally appropriate;
- renamed/merged item: one-hop 301 to the closest canonical replacement;
- filtered/query duplicates: canonical to the clean route, and `noindex` where they have no standalone value;
- authenticated SPA route: app shell only for a known app-route allowlist.

Soft 404 elimination is a release blocker because it corrupts crawl diagnostics, internal analytics, and user trust.

### 4.3 Hostname, paths, and canonicals

Live `www` redirects to apex, and root/catalog prerenders use apex. The Learn client uses `https://www.cardsparky.com/?tab=learn...` (`/Users/endimac/cardsparky/src/components/LearnHub/seo.js:4-49`). Google advises consistent redirects, canonical tags, sitemap inclusion, and internal links; contradictory canonical methods weaken the signal [W3].

**Decision:** use `https://cardsparky.com` as the single public host because production already redirects there.

**Recommended route model:**

- `/learn/`
- `/learn/<article-slug>/`
- `/catalog/`
- `/catalog/<vertical>/`
- `/set/<vertical>/<stable-id>-<slug>/`
- `/card/<vertical>/<stable-id>-<slug>/`
- `/subject/<vertical>/<stable-id-or-resolved-slug>/` rather than assuming every `Name` is a player
- `/tools/<tool-slug>/` for public, useful tools
- `/app/...` or a clearly documented app handoff for account-only experiences

Use one self-referential canonical on every indexable page. Internal links and sitemaps must use the same URL. Redirect legacy `www` and query Learn URLs to clean paths only after route parity is verified. Never canonicalize a materially different page to the homepage.

### 4.4 Prerender/build reliability

The build runs Learn then catalog prerender as `postbuild` (`/Users/endimac/cardsparky/package.json:5-12`). Both scripts intentionally fail soft. Learn writes an empty hub after an upstream failure (`/Users/endimac/cardsparky/scripts/prerender-learn.js:165-187`); catalog logs errors and still exits 0 (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:302-337`). This turns upstream or database failure into a successful deployment that removes public content.

**Release gates:**

1. Fetch a versioned publish manifest first.
2. Require current published count to stay within an approved delta from last good; unexpected zero fails.
3. Render to a staging directory, validate, then atomically promote.
4. Retain last-good static output when CMS/database fetch fails.
5. Validate every sitemap URL for 200 status, one canonical, title, description, one H1, allowed index directive, and schema parse.
6. Compare manifest, generated-file, sitemap, and internal-link counts.
7. Produce a removed/redirected URL manifest.
8. Fail on duplicate canonical, duplicate title beyond an approved pattern, broken internal link, or future/false `lastmod`.

The earlier Learn plan already sets the correct acceptance condition: static count must equal published manifest count; unexpected zero fails or retains last-good output (`/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:734-744`).

### 4.5 Sitemaps and robots

The generated catalog sitemap assigns build date to every URL and emits `changefreq`/`priority` (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:99-104`). Google says it ignores `priority` and `changefreq`, and uses `lastmod` only when it consistently reflects the page’s last significant change [W2].

**Recommendations:**

- include only canonical, 200, index-eligible pages;
- use entity/content `updated_at`, price-observation date, or editorial modified date, not deployment date;
- split sitemaps by type and, when useful, vertical: Learn, set, card, subject, tool;
- add sitemap-level count and freshness monitoring;
- submit sitemap index to Google Search Console and Bing Webmaster Tools [W12];
- use Bing IndexNow only for created, materially changed, redirected, or deleted canonical URLs, not every nightly page [W13];
- keep private/app/filter/search URLs out;
- use robots to control crawling, not canonicalization or private access [W3].

### 4.6 Catalog footprint and data quality

The broader data foundation cannot support indiscriminate page expansion. A same-day catalog audit found 585,486 set-table rows, but card-level tables in only Baseball and Pokémon, with 23,534 card rows across 45 card-bearing set IDs. It also found uneven pricing, 86% missing manufacturer/brand on set rows, and no populated provenance maps (`/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:15-23`; `/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:122-158`).

The current generator:

- selects every nonempty card name and limits by order, not quality (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:141-151`);
- publishes a page even when no price exists (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:230-265`);
- creates subject pages by slugified `Name`, which can merge people, characters, trainers, teams, or duplicate labels (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:269-299`);
- labels an observed loose value as an `Offer` with `InStock`, even when CardSparky is not selling that specific card (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:258-262`);
- claims “current market values” without a visible as-of date (`/Users/endimac/cardsparky/scripts/prerender-catalog.js:243-255`).

Google’s spam policy treats large volumes of low-value, unoriginal pages created primarily for rankings as scaled content abuse [W5]. The safe strategy is to index fewer pages with unique utility, clear provenance, and reliable identity.

### 4.7 Programmatic catalog quality and indexing thresholds

Use three states, independent of whether a static file exists:

1. **Discoverable in product:** usable in app/site search but not publicly indexed.
2. **Public, `noindex`:** shareable or linked for users, but omitted from sitemaps until it passes quality.
3. **Indexable:** canonical 200 page, in sitemap and public internal-link graph.

#### Universal blockers

A page is **not indexable** if any condition is true:

- unresolved identity or collision;
- missing stable internal ID or canonical route;
- no source/provenance and retrieval/review date;
- title/entity conflicts with another canonical page;
- page returns/behaves as soft 404;
- materially false claim, unsupported “current” value, or rights/licensing uncertainty;
- fewer than two meaningful internal links in and two links out, unless it is a terminal item page;
- visible content and JSON-LD disagree;
- generated content is substantially the same as another page except keywords.

#### Set-page gate

All required:

- resolved set identity, vertical, display name, year/era, and source identity;
- defined semantics for base set, inserts, parallels, promos, and variants;
- visible checklist scope and completeness label: `verified complete`, `source-limited partial`, or `in progress`;
- at least one unique utility: checklist, owned/missing workflow, release facts, documented variants, or source-dated aggregate values;
- enough eligible child links to be useful. Small legitimate sets can pass with fewer items when the complete source-backed checklist is shown;
- no use of `catalog_status='full'` as proof by itself. The catalog audit found that status does not reconcile against an expected checklist (`/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:132-135`).

#### Card-page gate

All required:

- resolved set, subject/name, card/collector number where applicable, and printing/variant;
- source-specific identity and retrieval date;
- at least two additional differentiators, such as team, rarity, card type, parallel, serial range, language, condition framework, or image with confirmed rights;
- either source-dated price observations with condition/currency/sample context **or** enough unique identification/checklist value to stand without a price;
- no sale `Offer` unless a real, visible, currently purchasable offer exists. Google distinguishes editorial product snippets from merchant listings [W6].

#### Subject/player-page gate

All required:

- normalized, reviewed subject identity that does not conflate different entities;
- at least three eligible cards across at least two sets, **or** a source-reviewed editorial profile that adds unique collection value;
- filters or grouping that distinguish set, year, number, variant, and price date;
- one-card subjects stay `noindex` or canonicalize to the card only when the pages are materially duplicative.

#### Category/hub gate

- at least five eligible children or a useful editorial buying/identification guide;
- no “0 sets” index page;
- links to relevant Learn pillar, tools, and app action;
- visible scope, data freshness, and limitations.

#### Scoring gate

After universal blockers pass, score 100 points:

- identity and canonical uniqueness: 20;
- source/provenance and review date: 20;
- unique visible utility: 20;
- completeness/context: 15;
- internal link integration: 10;
- media/accessibility: 5;
- schema-visible parity: 5;
- conversion relevance without obstruction: 5.

Require **80/100** for indexation and **90/100** for a page type to scale beyond its pilot. This is a proposed governance threshold, not a search-engine rule.

### 4.8 Programmatic rollout

1. Select at most 50 Baseball cards, 50 Pokémon cards, 25 sets, 25 subjects, and 50 supporting hub/tool/Learn URLs that pass the gate.
2. Manually review all pilot pages before indexation.
3. Submit only canonical sitemap URLs.
4. Observe Google/Bing crawl, canonical, indexed/excluded, query, engagement, activation, and correction data for at least eight weeks.
5. Scale one page type at a time by at most 2× the prior cohort.
6. Stop a cohort if more than 20% fails identity/content QA, if soft 404/duplicate canonical appears, or if corrections exceed the approved editorial error budget.
7. Pause further expansion if, after adequate crawl opportunity, more than 40% of the cohort remains `Crawled - currently not indexed`, duplicate, or soft 404. Diagnose before adding URLs. This is an internal stop rule, not a claim about Google thresholds.

### 4.9 Learn Hub

The in-app Learn product has a strong foundation: eight categories, section registry, CMS fallback, search, paths, related lessons, progress, and quizzes. The registry includes 40 sections and a proposed 12-month curriculum (`/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:23-44`; `/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:650-674`).

Organic distribution is not ready:

- live static output has only an empty hub;
- SPA section URLs use query parameters and `www` canonicals;
- raw query URLs serve homepage metadata until JavaScript runs;
- related links are buttons, not `href` anchors (`/Users/endimac/cardsparky/src/components/LearnHub/ArticleLayout.jsx:63-74`);
- the static renderer drops interactive tool routes because `TOOLS` is empty (`/Users/endimac/cardsparky/scripts/prerender-learn.js:28-59`);
- the static Article schema omits author and image and has only `dateModified` when available (`/Users/endimac/cardsparky/scripts/prerender-learn.js:198-205`);
- the dedicated Newsletter registry item renders a hard-coded prototype with unverified subscriber counts (`/Users/endimac/cardsparky/src/components/LearnHub/learnRegistry.js:166-169`; `/Users/endimac/cardsparky/src/pages/NewsletterPage.jsx:17-99`).

**Learn publication standard:**

- one clean route per article;
- visible author, qualified reviewer where needed, published/modified dates, region, claim ledger, sources, limitations, and next review date;
- one H1, descriptive title/description, Article JSON-LD matching visible data, and BreadcrumbList;
- anchor-based contextual links: pillar → spoke → tool → product action → next lesson;
- source-dated volatile claims;
- one meaningful conversion, not multiple competing CTAs;
- static/runtime body and metadata parity;
- inaccessible CMS or zero manifest retains last-good content and fails release;
- no fabricated examples, subscriber counts, returns, expertise, or “investment” outcomes.

### 4.10 Structured data

Current emitted types are directionally useful but incomplete. Schema.org defines `Product` as an offered product or service [W14] and `BreadcrumbList` as an ordered chain of linked pages [W15]. Google requires structured data to represent visible page content and treats product pages differently depending on whether users can buy [W6].

**Recommended mapping:**

| Page | Schema | Rules |
|---|---|---|
| Home | `Organization`, `WebSite` | Real logo, URL, contact, sameAs only for owned official profiles. Do not add unsupported site-search action. |
| Learn hub | `CollectionPage`, `ItemList` | Include only visible published articles. |
| Learn article | `Article` | Headline, description, author, reviewer where modeled, image, `datePublished`, `dateModified`, `mainEntityOfPage`, publisher. |
| Category/set/subject | `CollectionPage`, `ItemList`, `BreadcrumbList` | Visible list order and item URLs must match. |
| Card identity page | `Product` or `ItemPage` plus `Product` | Use stable IDs/brand/category when known. A valuation is not automatically an `Offer`. |
| Live marketplace listing | `Product` + real `Offer` | Only when price, currency, availability, seller, and URL are visible and current. |
| Tool | `WebApplication` only if properties are accurate | Do not promise functionality that requires inaccessible/private state. |
| Forum thread | `DiscussionForumPosting` only after public access/moderation policy | Private signed-in threads should not be indexed. |
| FAQ | `FAQPage` only when visible genuine FAQs exist | Do not generate FAQ solely for snippets. |

The dormant generic SEO service already contains breadcrumb generation but is not imported by any source file (`/Users/endimac/cardsparky/src/services/seoService.js:95-110`; `/Users/endimac/cardsparky/src/services/seoService.js:166-181`). Consolidate on one server/static metadata pipeline rather than wiring another client-only head manager.

### 4.11 Internal-link architecture

Build a public graph with actual anchors:

- Home → Learn pillars, catalog verticals, public tools, newsletter archive, product overview.
- Pillar → 4–8 focused spokes, one tool/checklist, one related catalog hub, one first-value action.
- Set → cards, subjects, relevant identification/pricing/grading guides.
- Card → set, subject, variation siblings, pricing method, track/wishlist action.
- Subject → sets/cards plus relevant sport/TCG pillar.
- Tool result → methodology article, related catalog entity, save/share action.
- Newsletter archive → source article/tool, not a duplicate full article.

Use descriptive anchors. Keep app navigation buttons for interaction, but add crawlable links for public content, consistent with Google’s guidance to make important pages reachable through links [W1]. Generate orphan, depth, broken-link, and canonical-target reports on every publish.

---

## 5. Performance and bundle audit

### 5.1 Findings

- Current captured build: main JS 1,213.21 kB minified / 308.72 kB gzip; CSS 352.13 kB / 48.97 kB gzip; PriceGuideImport 430.38 kB / 144.23 kB gzip (`/Users/endimac/cardsparky/docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:80-94`).
- Live audit transfer returned the full 1,217,248-byte JS and 352,147-byte CSS despite requesting compression.
- `App.jsx` eagerly imports almost every major surface (`/Users/endimac/cardsparky/src/App.jsx:1-31`).
- The only located lazy frontend component was `PriceGuideImport`, loaded inside `SportPage`; Vite has no manual chunk or bundle-budget configuration (`/Users/endimac/cardsparky/src/pages/research/SportPage.jsx:14-14,119-125`; `/Users/endimac/cardsparky/vite.config.js:1-11`).
- Global CSS requests three Google Font families and many weights (`/Users/endimac/cardsparky/src/styles/global.css:1-1`).
- Hashed assets are cached for one year (`/Users/endimac/cardsparky/deploy/.htaccess:35-47`).
- The service worker registers after window load (`/Users/endimac/cardsparky/src/main.jsx:12-22`) and caches static assets; a separate security review found that authenticated API responses can enter its runtime cache and should be excluded (`/Users/endimac/cardsparky/docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:259-263`).

No CrUX or RUM data was available. Google’s current Core Web Vitals guidance uses LCP ≤2.5 s, INP ≤200 ms, and CLS ≤0.1 at the 75th percentile, separately for mobile and desktop [W11]. These are future measurement guardrails, not current CardSparky results.

### 5.2 Priority performance work

1. Enable Brotli/gzip for JS, CSS, HTML, XML, JSON, and SVG; verify actual `Content-Encoding` at production edge.
2. Route-split every top-level app surface. Keep public landing and article pages independent of the authenticated app bundle.
3. Split heavy spreadsheet, marketplace, eBay, analytics, charts, scanner, and admin dependencies by action.
4. Add CI budgets: initial public-route JS ≤170 kB compressed and CSS ≤60 kB compressed as a starting internal budget; revise from measured product needs.
5. Self-host/subset fonts or reduce to one variable UI family plus system fallback; preload only the critical face.
6. Add dimensions/aspect ratios to every image, responsive `srcset`, lazy-load below-fold media, and optimize OG images separately.
7. Use short cache for HTML/XML and immutable cache for hashed assets. Do not apply `no-store` to static public pages unless needed.
8. Exclude `/api/`, authenticated documents, and user data from service-worker caches; clear user-scoped caches on logout.
9. Instrument web-vitals RUM with route template, device class, release, and anonymous session. Never send card owner, email, search text that can contain PII, or collection values without an approved need.
10. Gate release on bundle diff and p75 RUM regression after enough observations.

---

## 6. Analytics and attribution

### 6.1 Current hooks

The root loads GTM and provides a `dataLayer` (`/Users/endimac/cardsparky/index.html:4-10`). A public container fetch showed GA4 ID `G-C7S8KPE7GJ`. The application pushes custom `page_view` on tab changes (`/Users/endimac/cardsparky/src/App.jsx:90-106`). Product hooks include:

- newsletter signup (`/Users/endimac/cardsparky/src/pages/HomePage.jsx:235-250`);
- add to collection (`/Users/endimac/cardsparky/src/pages/mycards/AddCards.jsx:302-305`);
- add to wishlist (`/Users/endimac/cardsparky/src/components/Wishlist.jsx:170-204`);
- plan request (`/Users/endimac/cardsparky/src/pages/PremiumPage.jsx:63-66`);
- bid, offer, seller creation, and listing actions (`/Users/endimac/cardsparky/src/pages/MarketplacePage.jsx:147-188`);
- checkout start (`/Users/endimac/cardsparky/src/components/ShoppingCart.jsx:153-161`).

Learn separately posts `section` and event to a first-party endpoint (`/Users/endimac/cardsparky/src/components/LearnHub/analytics.js:1-21`; `/Users/endimac/cardsparky/server.js:2478-2505`).

### 6.2 Gaps

- Static catalog and Learn pages contain no GTM/GA4 or first-party event beacon.
- No audited events cover organic landing quality, article depth, tool start/complete, catalog search, CTA click, signup start/complete, email confirmation, share, partner click, or retention milestone.
- SPA `page_view` uses current `document.title`; title updates in child effects can race the tab event.
- `replaceState` plus custom page views can double count if GTM history triggers or GA enhanced measurement are also enabled. Google recommends one controlled SPA method and DebugView verification [W10].
- No event schema, owner, release QA, PII rules, source/medium policy, attribution window, or consent state is documented.
- No GSC/Bing/GA4 export was available, so acquisition economics cannot be assessed.

### 6.3 Measurement contract

Use one lowercase `snake_case` taxonomy and version it.

| Funnel | Required events | Core parameters |
|---|---|---|
| Discovery | `public_page_view`, `search_result_click` | `page_type`, `content_id`, `vertical`, `canonical_path`, `source`, `medium`, `campaign` |
| Learn | `learn_view`, `learn_25`, `learn_complete`, `quiz_start`, `quiz_complete` | `article_id`, `pillar`, `level`, `version`, `passed` |
| Catalog | `catalog_search`, `catalog_entity_view`, `catalog_filter`, `price_method_view` | `entity_type`, opaque `entity_id`, `vertical`, `result_count_bucket` |
| Tools | `tool_start`, `tool_complete`, `tool_save` | `tool_id`, `version`, `result_bucket`; no entered values unless approved |
| Conversion | `signup_start`, `signup_complete`, `first_card_added`, `wishlist_add`, `alert_created`, `plan_request` | `entry_page_type`, `entry_content_id`, `method` |
| Email | `newsletter_opt_in_start`, `newsletter_opt_in_confirm`, `email_click`, `unsubscribe` | `list_id`, `lifecycle_stage`, `campaign_id`, `link_id` |
| Sharing | `share_start`, `share_complete`, `public_share_view`, `share_activation` | `share_type`, `channel`, opaque `share_id`, `privacy_mode` |
| Partners | `partner_outbound`, `creator_landing_view`, `partner_activation` | `partner_id`, `placement_id`, `disclosure_present` |
| Retention | `return_7d`, `return_30d`, `second_value_action` | computed server-side from approved pseudonymous user ID |

Never send email address, owner name, card image URL containing personal data, free-text forum/search input, exact collection value, authentication tokens, or certificate numbers to analytics.

### 6.4 Attribution model

- Preserve raw source, medium, campaign, content, and term under a governed UTM naming standard.
- Record first touch and last non-direct touch at signup/activation in first-party storage, subject to privacy/consent review.
- Use canonical landing page and content/entity ID rather than raw URL variants.
- Join GSC/Bing query-page data to GA4 landing/activation data at aggregate page/day level.
- Give every community, creator, newsletter, video, and partner placement a unique landing page or UTM.
- Separate affiliate revenue from product activation; do not let affiliate EPC determine editorial ranking.
- Use holdouts or geo/time cohorts only when sample and seasonality allow. Otherwise report descriptive cohorts, not causal lift.
- Document attribution window only after the baseline reveals the actual consideration cycle.

---

## 7. Audience, intent, and positioning

### 7.1 US-first personas

| Persona | Job to be done | Search intent | Best entry | First-value action | Retention loop |
|---|---|---|---|---|---|
| New collector | Understand products, identify cards, avoid mistakes | Informational: “how to start,” “rookie card,” “packs vs singles” | Beginner pillar + checklist | Add first card or choose a path | Guided lessons + weekly digest |
| Collection organizer | Inventory cards and understand gaps/value | Product/problem: tracker, checklist, collection app | Product landing + set pages | Import/add first 10 cards | Completion, alerts, collection health |
| Set builder | Find checklist, variants, and missing cards | High-specificity set/checklist | Verified set page | Save set / missing list | New checklist data + completion progress |
| Price researcher | Build defensible comps | Method, condition, sold comps | Pricing pillar + comp worksheet | Complete/save worksheet | Price alerts + refresh reminders |
| Grading candidate | Decide whether/how to grade | Compare/decision | Grading/auth pillar + estimator | Use cert check or grade decision tool | Submission record + price monitoring |
| Responsible seller | List accurately and understand net proceeds | Transactional education | Selling, photo, shipping, fee pages | Net-proceeds tool / eBay handoff | Inventory and listing workflow |
| Sports specialist | Follow a sport/player/set | Vertical discovery | Sport/subject/set hub | Follow/save entity | Release/news and alerts |
| TCG collector | Resolve printing, rarity, region, and fakes | Identification | Pokémon/MTG/YGO pillar and set page | Search/add exact printing | Collection completion + updates |
| Creator/shop/industry partner | Need sourced explainers, tools, and audience utility | Reference/collaboration | Data methodology, embeddable tool, media page | Share/embed/collaborate | Recurring research and co-created content |

### 7.2 Positioning

**Recommended promise:** “Identify, organize, and understand your card collection with source-dated checklists, values, and practical learning.”

Avoid “investment picks,” guaranteed price growth, invented expert authority, or universal “true value.” CardSparky can differentiate through:

- transparent identity/provenance;
- collection-to-catalog workflows;
- source-dated price methodology;
- checklist completion;
- education connected to an immediate tool/action;
- coverage across sports and TCG categories without pretending every category is complete.

---

## 8. Keyword and topic-cluster strategy

These are semantic/intent clusters, **not search-volume claims**. Validate order with GSC, Bing, first-party site search, support/forum language, and a documented keyword dataset before committing capacity.

| Cluster | Core intents | Example long-tail patterns | Public asset | Product handoff |
|---|---|---|---|---|
| Start collecting | learn, plan, terminology | how to start collecting sports cards; trading card collecting checklist | Start Collecting pillar, glossary, first-30-days checklist | add first card / learning path |
| Identify exact card | identify, distinguish variation | what card do I have; card number and parallel; set symbol guide | identification pillar + vertical spokes | catalog search / add card |
| Set checklists | checklist, completion | `<year> <brand> <set> checklist`; set parallels list | quality-gated set page | save set / missing list |
| Subject/player cards | browse, compare | `<player> rookie card list`; `<character> cards by set` | reviewed subject hub | follow/wishlist |
| Pricing and comps | method, research | how to price sports cards; sold comps; value by condition | pricing pillar + comp worksheet | map/track value |
| Grading/authentication | compare, decide, verify | is grading worth it; PSA vs BGS; verify cert; altered card signs | grading pillar, estimator, cert guide | cert tool / record grade |
| Buying safely | evaluate transaction | card show buying checklist; avoid fake slab; marketplace protection | buying/safety pillar | wishlist / marketplace |
| Selling responsibly | list, photograph, ship, records | card listing photos; net proceeds; card shipping; return handling | selling pillar + tools | eBay Manager / marketplace |
| Care/stewardship | protect, document | sleeves and holders; humidity; insure card collection | storage pillar + inventory checklist | collection documentation |
| Sports verticals | ecosystem discovery | baseball card sets; soccer stickers vs cards; F1 card guide | one reviewed hub per proven-demand vertical | Set Explorer |
| TCG verticals | printing, region, rarity | Pokémon set symbols; MTG collector number; YGO edition code | game pillars + identity references | exact printing search |
| Release/news | freshness | new card releases; checklist update | sourced release calendar and weekly brief | follow set / newsletter |
| Creator/industry | sourcing, disclosure | how to cite card prices; affiliate disclosure for card creators | creator responsibility pillar | community/newsletter |

The earlier knowledge-map proposal already defines compatible pillars and conversion paths (`/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:353-380`). Reuse that taxonomy rather than creating competing hubs.

---

## 9. Learn Hub editorial and distribution system

### 9.1 Editorial portfolio

Publish in this order after technical readiness:

1. Start Collecting Trading Cards.
2. Identify the Exact Card You Own.
3. How to Price Trading Cards with Sold Comps.
4. Card Grading and Authentication.
5. Buy and Sell Cards Safely.
6. Protect and Document a Collection.
7. Baseball ecosystem.
8. Pokémon identification.
9. Responsible selling and content creation.
10. US recordkeeping questions, after qualified review.

Each pillar should have 4–8 focused spokes, one useful downloadable or interactive tool, one quiz/checklist, one product action, and a refresh owner.

### 9.2 Editorial workflow

1. **Brief:** persona, intent, canonical owner, differentiated claim, first-value action, sources, region, reviewer, distribution assets.
2. **Claim ledger:** each volatile or consequential statement gets source URL, source owner, access date, exact interpretation, region, and next review.
3. **Draft:** plain language, visible limitations, examples labeled hypothetical.
4. **Review:** subject editor; legal/tax/privacy/medical-quality reviewer where applicable; product/data owner for catalog claims.
5. **Prepublish QA:** links, facts, accessibility, mobile, title/H1, canonical, schema, OG image, analytics, CTA, static/runtime parity.
6. **Distribution package:** one email block, one long-video outline or demo, three short clips/posts, one community-first answer, one creator pitch.
7. **Postpublish:** inspect index status, search queries, engagement, tool completion, activation, feedback, corrections, and refresh date.

### 9.3 Editorial quality rules

- Name the source, date, condition, currency, and uncertainty for values.
- Separate fact, estimate, opinion, and user-entered scenario.
- Do not present sample prices or profit case studies as current outcomes without first-party/source evidence.
- Label US-specific tax, consumer, shipping, marketplace, and reporting information.
- Use qualified review for tax/legal content and never provide individualized advice.
- Preserve corrections and material update notes.
- Syndicate excerpts, not full duplicate articles; point to the canonical source.

---

## 10. Email lifecycle

### 10.1 Current state

The functional homepage endpoint validates, rate-limits, deduplicates, and stores email/source/IP (`/Users/endimac/cardsparky/server.js:4414-4452`). It does not model consent text/version, confirmation, status, preferences, unsubscribes, suppression, bounce/complaint, campaign attribution, or ESP identity. The standalone email service is in-memory and simulates sends (`/Users/endimac/cardsparky/src/services/emailMarketingService.js:6-42`; `/Users/endimac/cardsparky/src/services/emailMarketingService.js:214-248`).

The Newsletter page must not ship publicly in its current form. Its hard-coded subscriber counts, sample performance claims, dates, confirmation message, preference-save button, archive claim, and alert CTAs are not backed by the submit handler (`/Users/endimac/cardsparky/src/pages/NewsletterPage.jsx:17-108`; `/Users/endimac/cardsparky/src/pages/NewsletterPage.jsx:129-174`; `/Users/endimac/cardsparky/src/pages/NewsletterPage.jsx:232-311`).

### 10.2 Lifecycle design

| Stage | Trigger | Message/value | Primary action | Guardrail |
|---|---|---|---|---|
| Opt-in | public form | clear promise, cadence, privacy link | confirm email | no prechecked unrelated marketing consent |
| Welcome 0 | confirmation | deliver checklist/tool; set expectations | use resource | separate transactional confirmation from promotion |
| Welcome 1 | +1 day | choose collection goal/vertical | set preferences | no inferred sensitive profiling |
| Activation | +2–3 days | add first card or use comp worksheet | first-value action | stop sequence after success |
| Education | +5–7 days | relevant pillar and one tool | complete lesson/tool | frequency cap |
| Weekly “The Pull” | explicit subscription | sourced releases, one method, one product tip | read/use | source/region/date on volatile claims |
| Behavior alert | user-created alert | price/release/checklist change | inspect entity | no alert without clear opt-in and accuracy label |
| Progress | saved set/path | progress and next step | continue | do not shame or over-message |
| Win-back | inactivity threshold | useful new feature/content | return or reduce frequency | suppress after no response |
| Preference/sunset | user request or chronic inactivity | manage cadence/topics | save/unsubscribe | immediate, durable suppression |

The FTC’s CAN-SPAM guidance requires accurate headers/subjects, identification where required, a physical address, a clear opt-out, and timely honoring of opt-outs [W18]. Obtain counsel/ESP review and add stricter state/global requirements where applicable.

### 10.3 Email KPIs

Use delivered rate, unique click rate, confirmation rate, unsubscribe, complaint, bounce, first-value activation after click, and retained activation. Treat opens as directional only. Do not optimize subject lines toward deceptive urgency. Pause a campaign on provider complaint/bounce warnings, broken unsubscribe, incorrect personalization, or unsupported claim.

---

## 11. Social, video, communities, and partnerships

### 11.1 Channel roles

- **YouTube long form:** durable tutorials, product demos, checklist walkthroughs, price-method explanations, and source interviews.
- **YouTube Shorts / Reels / TikTok:** one identification clue, grading myth correction, checklist feature, or tool demonstration per clip. Use captions and a canonical resource link.
- **Instagram:** visual identification carousels, storage/photo examples, source-dated release summaries.
- **Reddit/forums:** listen, answer questions completely, disclose affiliation, link only when permitted and genuinely additive.
- **Podcasts/livestreams:** subject-matter interviews and transparent product workflow demos.
- **Newsletter swaps/creator collaborations:** co-created checklist, tool, or sourced guide with attributable landing page.
- **Shows, shops, graders, insurers, and industry groups:** educational resources or user research, not paid “expert” endorsements disguised as editorial.

YouTube’s official Shorts analytics exposes views, viewed-vs-swiped, subscribers, discovery sources, search terms, and format-specific comparisons; use those metrics rather than comparing Shorts directly with long-form video [W19]. Reddit prohibits repeated/unsolicited actions that harm communities; each community’s rules still control whether self-promotion is allowed [W20].

### 11.2 Community operating rule

Use the prior community directory’s small starting portfolio rather than broad posting. It prioritizes Sports Card Forum/Net54, Sports Card Nation/Sports Cards Live, Sports Collectors Daily, Sports Collectors Digest, selected shows, and official brand feeds (`/Users/endimac/cardsparky/docs/2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:39-57`).

For every external community:

1. Read rules and moderator guidance.
2. Observe recurring questions for two weeks.
3. Answer without a link first.
4. Disclose CardSparky affiliation in the post, not only the profile.
5. Ask permission before a resource drop, AMA, giveaway, or recurring series.
6. Never automate replies, seed fake praise, impersonate collectors, or mass-message members.
7. Record time, post, response, referral, activation, moderation feedback, and corrections.

### 11.3 Creator and industry partnerships

Prioritize fit and trust over follower count:

- beginner educator for Start Collecting;
- grading/auth specialist for reviewed scenarios;
- set-builder or shop for checklist workflow;
- responsible seller for listing/photo/shipping tools;
- TCG specialist for printing/region accuracy;
- data/research creator for pricing-method critique.

Every pilot brief needs audience/problem, one outcome, one guardrail, approved claims, disclosure, UTM/landing page, cash/time cap, dates, data owner, conflicts, and stop rule. This matches the existing directory standard (`/Users/endimac/cardsparky/docs/2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:417-430`).

FTC guidance requires disclosure when payment, free access/product, employment, family, affiliate compensation, or another material connection could affect credibility [W16][W17]. Put plain-language disclosure with the endorsement and require partners to follow it. Monitor contracted posts; do not buy reviews, suppress negative reviews, or condition rewards on sentiment.

### 11.4 Product-led sharing

The current social service can generate network URLs, and its posting/metrics are simulations. It is imported by an unmounted route, and no mounted production consumer was found (`/Users/endimac/cardsparky/src/services/socialMediaService.js:198-277,280-351`; `/Users/endimac/cardsparky/routes/socialMedia.js:6-9`). Replace prototype assumptions with user-controlled share objects:

- set-completion card;
- collection milestone with exact values hidden by default;
- saved comp worksheet with source/as-of context;
- wishlist or want-list with private fields removed;
- Learn quiz/path completion;
- public card/set/subject page;
- creator-ready chart/image with methodology link.

**Privacy requirements:** explicit preview, default redaction, revocable opaque URL, optional expiration, `noindex` for personal share pages, no owner/email/location/cost basis unless deliberately included, abuse reporting, and rate limits.

**Implementation behavior:** Web Share API where available, copy-link fallback, platform links, 1200×630 OG image, canonical public URL, `share_start`/`share_complete`, and downstream activation. Do not create indexable personal-page inventory at scale.

---

## 12. Conversion and retention design

### 12.1 Public conversion path

Each public page gets one primary CTA matched to intent:

| Entry | Primary CTA | Secondary CTA |
|---|---|---|
| Beginner guide | Start free collection / add first card | newsletter checklist |
| Pricing guide/tool | save comp worksheet | track card |
| Set page | save set / mark owned | view identification guide |
| Card page | add to collection or wishlist | view set/subject |
| Grading guide | use grade-or-not estimator | verify certificate |
| Selling guide | calculate net proceeds | open eBay workflow after auth |
| Release page | follow release | weekly newsletter |

Show the user what happens before requiring authentication. Preserve the intended entity/tool after signup and return the user to it.

### 12.2 Activation

Proposed first-value milestones:

- first card added;
- first 10 cards added/imported;
- first set saved;
- first wishlist/alert;
- first comp worksheet completed;
- first Learn lesson/quiz completed.

Use onboarding based on the user’s chosen job, not plan marketing. The current guest “Start Collecting” buttons send `learn101`, which is not a valid top-level tab (`/Users/endimac/cardsparky/src/pages/HomePage.jsx:329-343`; `/Users/endimac/cardsparky/src/pages/HomePage.jsx:578-587`; valid Learn tab is `/Users/endimac/cardsparky/src/context/AuthContext.jsx:12-13`). Fix this before any campaign sends traffic.

### 12.3 Retention loops

- collection health and unmapped-card cleanup;
- set completion and newly available checklist data;
- user-created price/release alerts;
- learning path progress;
- weekly source-reviewed digest;
- relevant community replies, with notification controls;
- saved searches and recently viewed entities;
- export/backup reminders for collection stewardship.

Avoid speculative price notifications designed to trigger trading. Optimize for accurate records, completed collection jobs, and useful return visits.

---

## 13. US-first global notes

1. Launch US English with USD, US marketplace examples, US carriers, and explicit US legal/tax scope.
2. Store source currency and observation time. Convert only with an identified FX source/date and preserve original currency.
3. Add localized pages only after real translation/local review and demand. Do not auto-translate thousands of catalog/Learn pages for indexation.
4. When localized equivalents exist, use reciprocal fully qualified `hreflang`, self-reference, and `x-default` as appropriate. Google says localized alternatives should point to each other; `hreflang` is not a substitute for actual translated main content [W9].
5. Separate regional product printings, set codes, release dates, grading firms, marketplace terms, fees, shipping, taxes, and consumer rights.
6. Build consent, retention, data-subject, cookie, and email rules per market before acquisition. US CAN-SPAM alone is not a global compliance program.
7. Obtain local review before publishing Canada, UK, EU/EEA, Australia, Japan, or other tax/legal claims.
8. Use local creators and communities only after language/cultural review and platform-rule verification.
9. Keep one global entity ID where it truly represents the same item, with regional/language variants modeled separately.
10. Start expansion with Canada/UK/Australia English demand analysis, then region-specific TCG/soccer markets. This is a research order, not a traffic forecast.

---

## 14. Prioritized technical and product fixes

| Priority | Recommendation | Acceptance test | Dependencies |
|---|---|---|---|
| P0 | Real 404/410/redirect routing for public paths | Random and missing entity URLs return correct status; no homepage canonical soft 404 | hosting route map |
| P0 | Standardize apex host and clean paths | redirect, canonical, sitemap, OG URL, and internal links all match | route/redirect inventory |
| P0 | Make prerender atomic and non-empty | unexpected zero blocks deploy or retains last good | Denick manifest/API reliability |
| P0 | Remove low-quality URLs from sitemap | only 200 canonical pages passing gate appear | quality scorer/provenance |
| P0 | Public product and signup path | visitor can understand product, create account, and return to intent without guest workaround | auth/product decision |
| P0 | Fix broken `learn101` CTAs | both CTAs open canonical beginner guide and are tracked | clean Learn route |
| P0 | Replace/remove hard-coded newsletter claims | all visible counts/issues/preferences reflect real backend or are absent | editorial/product owner |
| P0 | Analytics QA | one initial and one per-screen page view; no doubles; conversion events visible in DebugView | GTM/GA4 access |
| P1 | Add compression and route splitting | production sends Brotli/gzip; initial public JS meets approved budget | hosting + frontend |
| P1 | Repair Learn publishing | manifest count = file count = sitemap count; at least five reviewed pillars | CMS/editorial |
| P1 | Correct schema | no valuation-as-offer; visible/schema parity; Rich Results/validator pass | entity model |
| P1 | Add breadcrumb/internal-link graph | no indexable orphans; depth and broken-link gates pass | IA/templates |
| P1 | Real email lifecycle | confirmation, consent record, preference, suppression, unsubscribe, bounce/complaint handling | ESP + legal/privacy |
| P1 | Public-page analytics and RUM | static landings emit approved events and CWV without PII | consent + analytics |
| P1 | Catalog pilot | ≤200 manually reviewed pages, scored ≥80, observed for eight weeks | provenance + GSC/Bing |
| P2 | Product-led sharing | revocable/redacted shares, OG previews, attribution | privacy/abuse controls |
| P2 | Creator/community pilots | two pilots with disclosure, UTM, time/cash cap, stop rule | channel owner |
| P2 | Localization pilot | one demand-validated locale with reviewed content and reciprocal hreflang | local reviewer/compliance |

---

## 15. Twelve-week content and distribution calendar

Capacity assumption: one core deliverable per week, supported by one editor/SEO lead, product/data review, design/video support, and engineering for tools/templates. This matches the earlier plan’s four core deliverables per month (`/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:650-653`). Do not publish a week if its source/quality gate fails.

| Week | Core asset | Distribution package | Product action | Review/refresh |
|---:|---|---|---|---|
| 1 | Public product overview + methodology/limitations | founder demo; one community introduction only where permitted | create account / continue prior intent | analytics, canonical, signup QA |
| 2 | Start Collecting pillar | email lead magnet; 3 beginner shorts; forum answers without forced links | add first card | beginner language review |
| 3 | Exact-card identification guide + checklist | visual carousel; short demo; shop/creator feedback | catalog search | rights and identity QA |
| 4 | Sold-comps pricing method + worksheet | long tutorial; 3 clips; newsletter method block | complete/save worksheet | price-source and uncertainty review |
| 5 | Grading/authentication pillar | specialist interview; scenario carousel | cert verify / estimator | qualified grading review |
| 6 | Safe buying/scam guide | safety checklist; community Q&A with moderator permission | wishlist | fraud-source refresh |
| 7 | Storage/stewardship pillar | visual storage demo; printable checklist | document collection | materials/insurer review |
| 8 | Baseball ecosystem hub | creator walkthrough; subject/set pilot links | save set | licensing/checklist source review |
| 9 | Pokémon identity hub | region/printing carousel; TCG creator critique | exact printing search | regional official-source review |
| 10 | Responsible listing/photo/shipping guide | seller demo; photo before/after; email | net proceeds / eBay handoff | platform/carrier fee review |
| 11 | Creator disclosure/source checklist | creator roundtable; downloadable brief | join newsletter/community | FTC/platform policy review |
| 12 | Results and correction report | transparent monthly recap; partner follow-up | choose next path | index, quality, attribution, correction review |

**Always-on:** weekly official-source news curation; monthly fee/source/link review; quarterly schema/sitemap/grader/safety review; event-driven corrections. The expanded January–December 2027 theme plan remains in `/Users/endimac/cardsparky/docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:650-674`.

---

## 16. 30/90/180-day operating plan

### Days 0–30: establish truth and remove blockers

**Technical**

- fix soft 404s and define route/status map;
- standardize apex/clean canonical paths;
- make prerender atomic with last-good fallback and count gates;
- remove failing/thin pages from sitemaps pending review;
- enable compression and begin route splitting;
- fix `learn101` navigation;
- remove/replace unsupported newsletter claims;
- ensure service worker never stores authenticated API data.

**Measurement**

- secure access to GA4/GTM, GSC, and Bing Webmaster Tools;
- document event dictionary, PII policy, UTM rules, and channel owner;
- validate one page view per route transition in DebugView;
- instrument public static pages and key activation stages;
- start 28-day baseline dashboards by page type and channel.

**Content/operations**

- select five launch pillars and create claim ledgers;
- name editorial, data, legal/privacy, and correction owners;
- choose ESP and map consent/unsubscribe requirements;
- score first 200 catalog candidates, but do not index them yet;
- verify external community rules and creator shortlist.

**Day-30 exit:** no known soft 404 pattern; canonical/sitemap agreement; no unexpected empty Learn deployment; approved measurement contract; real account/conversion path defined; pilot content and catalog queue reviewed.

### Days 31–90: launch a controlled acquisition system

- publish five reviewed Learn pillars plus tools/checklists;
- launch at most 200 quality-gated catalog URLs;
- add public product, methodology, and pricing-transparency pages;
- implement real email confirmation, preferences, suppression, unsubscribe, and welcome/activation sequence;
- ship privacy-safe share cards for one use case;
- publish one long video and 2–3 short derivatives per core topic;
- contribute consistently to the small approved community portfolio;
- run one creator and one industry/community pilot with disclosures and UTMs;
- review GSC/Bing index/canonical data weekly and page-type activation monthly;
- test two conversion hypotheses, not cosmetic engagement changes.

**Day-90 exit:** every public page type passes status/canonical/schema/analytics QA; catalog pilot has eight-week observation or remains capped; email compliance path works end to end; at least one attributable non-search pilot reaches qualified users without trust/moderation failures.

### Days 91–180: scale only proven loops

- expand one catalog cohort at a time when it meets the 90-point scale gate;
- execute Baseball/Pokémon then the next vertical selected from first-party demand;
- add 6–10 more spokes/tools around winning pillars;
- extend video formats based on format-specific retention/activation;
- deepen two communities where contribution quality is recognized;
- renew only creator/partner pilots with acceptable activated-user cost and guardrails;
- add lifecycle alerts/progress messages only after preference and accuracy controls work;
- consider one English-language regional research/localization pilot;
- perform quarterly source, correction, indexation, bundle, CWV, and attribution audit.

**Day-180 exit:** a repeatable, measured content-to-first-value path exists; no channel/page type scales solely on impressions; staffing and spend follow retained activation and quality.

---

## 17. Experiments

All experiments need a pre-registered hypothesis, primary metric, guardrail, audience, start/end, analysis method, and owner. Use a power calculation from the baseline; do not invent a universal sample size. Run for at least two full weekly cycles when seasonality permits. Do not peek and stop on a favorable day.

| Experiment | Hypothesis | Primary metric | Guardrails | Decision rule |
|---|---|---|---|---|
| Public landing vs login-first | Showing value and intent-specific CTA before auth increases qualified signup | signup completion → first-value action | bounce, support, auth error | ship only if activation improves without trust/error regression |
| Beginner CTA | “Add your first card” beats generic “Start collecting” | first card added | signup completion, time-to-value | retain winner after powered result |
| Catalog context | Source/as-of/condition panel improves useful engagement | track/wishlist/tool action per landing | correction rate, exits, latency | stop if unsupported-price confusion rises |
| Set-page utility | missing-list/checklist beats generic set description | set save/completion action | page speed, data errors | scale only if QA and activation pass |
| Pricing worksheet | interactive worksheet beats article-only CTA | tool completion and save | erroneous outputs, support contacts | stop immediately on calculation/source defect |
| Newsletter offer | exact-card checklist beats generic updates promise | confirmed opt-in → activation | unsubscribe, complaint, bounce | choose on confirmed, not raw form submit |
| Welcome sequence | behavior-based stop-after-activation beats fixed sequence | first-value within approved window | complaint, unsubscribe, send volume | keep only if value rises without fatigue |
| Share card | private-by-default set progress share increases referred activation | share view → qualified activation | privacy incidents, abuse reports | stop on any material privacy leak |
| Video handoff | deep link to matching tool beats homepage link | video referral → tool start | low-quality sessions, platform policy | renew format if activated-user cost/time passes cap |
| Creator co-build | co-created sourced guide beats sponsored mention | qualified activation per total cost | disclosure compliance, correction, sentiment | no renewal after two pilots above cost cap |
| Community answer format | complete answer + optional resource beats link-led post | accepted engagement and qualified visits | removals/warnings | stop on moderator warning or negative trust signal |
| Subject-page gate | ≥3 cards/2 sets cohort outperforms one-card pages | indexation + useful action | duplicate/soft-404/correction | keep one-card pages noindex unless evidence reverses |

---

## 18. KPIs, guardrails, and stop criteria

### 18.1 KPI tree

**Discovery**

- valid indexed canonical URLs by page type;
- non-brand impressions/clicks and landing pages from GSC/Bing;
- crawl/index status distribution;
- video/community/creator attributable sessions;
- newsletter confirmed subscribers.

**Quality/usefulness**

- engaged public sessions by page type;
- article → tool/next article/product action;
- catalog search success and zero-result rate;
- tool start/completion/save;
- helpful/not-helpful with reason;
- correction rate and median correction time.

**Activation**

- signup start/completion;
- first-value completion;
- time to first value;
- activation by landing cluster/channel/cohort;
- cost per qualified activation.

**Retention**

- second value action;
- 7/30-day active retention by activation type;
- collection/path/set progress;
- alert usefulness and opt-out;
- email click → retained activation.

**Revenue, only when ready**

- plan request and paid conversion by qualified cohort;
- retained gross contribution after refunds/support/partner costs;
- disclosed affiliate click/revenue separately from editorial outcomes.

### 18.2 Technical and trust guardrails

- 0 soft 404s in release QA;
- 100% canonical/sitemap/internal-link host and path agreement;
- 100% published pages have owner, source, review date, and appropriate schema-visible parity;
- 0 unexpected empty/partial static deployments;
- 0 PII in analytics payload QA;
- 0 broken unsubscribe or suppression events;
- 0 undisclosed paid/material partner placements;
- 0 guaranteed-profit, unsupported “investment,” individualized tax/legal, or fabricated social-proof claims;
- Core Web Vitals p75 targets from [W11] after RUM has adequate volume;
- correction SLA: severe safety/legal/data error unpublished immediately; ordinary factual correction triaged within one business day and resolved under an approved severity SLA.

### 18.3 Stop criteria

Stop a page cohort, campaign, or channel when any applies:

- privacy/security incident, data leak, deceptive claim, missing disclosure, broken opt-out, or platform/moderator warning;
- source rights or provider terms are unresolved;
- page-type QA failure >20% in a reviewed sample;
- catalog cohort exceeds the 40% non-index/duplicate/soft-404 diagnostic threshold after adequate crawl opportunity;
- creator/channel cost exceeds its preapproved cap twice without qualified activation;
- email provider warning, abnormal complaint/bounce, or unverifiable list provenance;
- CWV or error-rate regression crosses the release budget;
- content correction rate exceeds the approved editorial error budget;
- measurement is missing or double-counting, making the result uninterpretable.

Do not stop solely because one week has low impressions. Diagnose crawl, seasonality, demand, quality, and measurement first.

---

## 19. Roles, capacity, and planning costs

These are planning bands in US dollars, not vendor quotes or payroll commitments.

### 19.1 Minimum accountable team

| Role | First 90 days | Ongoing | Accountability |
|---|---:|---:|---|
| Growth/SEO product lead | 20–30 h/week | 12–20 h/week | roadmap, IA, experiments, GSC/Bing, KPI review |
| Frontend/platform engineer | 25–40 h/week | 8–16 h/week | routes, prerender, performance, schema, analytics |
| Data/catalog owner | 8–16 h/week | 8–12 h/week | identity, provenance, quality gates, corrections |
| Managing editor | 20–30 h/week | 20–30 h/week | briefs, claim ledger, publishing, refresh |
| Subject-matter reviewers | 4–12 h/week | 4–12 h/week | grading, TCG, selling, legal/tax review |
| Designer/video producer | 8–16 h/week | 8–16 h/week | diagrams, OG/share cards, long/short video |
| Community/partnership lead | 6–10 h/week | 8–12 h/week | community trust, creators, disclosures, reporting |
| Analytics/CRM owner | 8–16 h/week | 4–8 h/week | event QA, attribution, ESP, dashboards |
| Privacy/legal advisor | 8–20 h setup | 2–6 h/month + issues | consent, email, endorsements, global review |

One person may hold multiple roles, but each accountability needs a named owner and backup.

### 19.2 Non-payroll planning bands

| Item | 90-day lean band | Notes |
|---|---:|---|
| Analytics/SEO/email tooling | $900–$4,500 | Prefer existing/free tiers until data volume requires more. |
| Specialist editorial review | $1,500–$6,000 | Grading, TCG, tax/legal, data methodology. |
| Design/video equipment or contract support | $1,500–$7,500 | Reusable templates first. |
| Creator/community pilots | $1,000–$6,000 | Two capped pilots; product access also counts as a material connection. |
| Privacy/legal setup | $2,000–$10,000 | Varies materially by scope and counsel. |
| Optional keyword/backlink dataset | $300–$2,000 | Not required before GSC/site-search baseline. |
| **Total external planning range** | **$7,200–$36,000** | Excludes employee time, hosting, paid search/social media, and major platform rebuild. |

Do not buy backlinks, bulk guest posts, reviews, scraped email lists, engagement, followers, or mass AI content.

---

## 20. Dependencies, blockers, and decisions needed

### Blocking before public growth spend

1. **Account acquisition path:** the current login screen has no create-account flow; define whether self-service registration exists elsewhere and add the correct public handoff (`/Users/endimac/cardsparky/src/pages/LoginPage.jsx:24-52`).
2. **Learn source of truth:** Denick returned zero published articles to the static build. Confirm site ID, manifest, publish states, and last-good deployment behavior (`/Users/endimac/cardsparky/scripts/prerender-learn.js:28-39`; `/Users/endimac/cardsparky/scripts/prerender-learn.js:162-187`).
3. **Catalog provenance and rights:** source maps are empty and broader provider terms/rights were not verified in the catalog audit (`/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:176-180`; `/Users/endimac/cardsparky/docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:201-211`).
4. **Analytics access:** GA4/GTM, GSC, Bing, and consent configuration must be inspected; code presence does not prove correct data.
5. **Email platform/compliance:** no real send, confirmation, suppression, or unsubscribe system exists.
6. **Production compression/edge:** live assets were not compressed during the check.
7. **Status routing:** catch-all 200 behavior must be fixed before adding public route volume.
8. **Data quality:** subject identity, set completeness, source date, condition, and value provenance must be modeled before catalog scale.
9. **Editorial authority:** name owners/reviewers and approve claims/corrections policy.
10. **Security/reliability prerequisites:** the separate architecture review lists higher-priority credential, authentication, dependency, and service-worker work that should precede large traffic acquisition (`/Users/endimac/cardsparky/docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:251-274`).

### Product decisions

- apex host and clean route plan;
- public site vs authenticated app boundary;
- indexable catalog entity types and threshold owner;
- account creation and free-tier promise;
- one primary newsletter and cadence;
- supported social channels, not every platform;
- approved first-value and retention definitions;
- US launch claims and first international research market.

---

## 21. Primary source register

All sources accessed **2026-12-31**. Consequential source content is paraphrased.

- **[W1] Google Search Central, SEO Starter Guide.** https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- **[W2] Google Search Central, Build and Submit a Sitemap.** https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- **[W3] Google Search Central, Specify a Canonical URL.** https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- **[W4] Google Search Central, JavaScript SEO Basics.** https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- **[W5] Google Search Central, Spam Policies, including scaled content abuse.** https://developers.google.com/search/docs/essentials/spam-policies
- **[W6] Google Search Central, Product Structured Data.** https://developers.google.com/search/docs/appearance/structured-data/product
- **[W7] Google Search Central, Article Structured Data.** https://developers.google.com/search/docs/appearance/structured-data/article
- **[W8] Google Search Central, Breadcrumb Structured Data.** https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- **[W9] Google Search Central, Localized Versions and `hreflang`.** https://developers.google.com/search/docs/specialty/international/localized-versions
- **[W10] Google Analytics, Measure Single-Page Applications.** https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications
- **[W11] Google web.dev, Web Vitals.** https://web.dev/articles/vitals
- **[W12] Microsoft Bing Webmaster Guidelines.** https://www.bing.com/webmasters/help/guidelines-30fba23a
- **[W13] Microsoft Bing Webmaster Tools, IndexNow.** https://www.bing.com/webmasters/help/indexnow-0z209wby
- **[W14] Schema.org, `Product`.** https://schema.org/Product
- **[W15] Schema.org, `BreadcrumbList`.** https://schema.org/BreadcrumbList
- **[W16] US Federal Trade Commission, Endorsement Guides: What People Are Asking.** https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
- **[W17] US Federal Trade Commission, Disclosures 101 for Social Media Influencers.** https://www.ftc.gov/system/files/ftc_gov/pdf/1001A_Influencer%20Guide_508.pdf
- **[W18] US Federal Trade Commission, CAN-SPAM Act Compliance Guide for Business.** https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
- **[W19] YouTube Help, Tips to Understand Shorts Performance.** https://support.google.com/youtube/answer/12942217?co=YOUTUBE._YTVideoType%3Dshorts&hl=en
- **[W20] Reddit Help, Spam.** https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam

---

## 22. Completion statement

Task #2846 is complete as a recommendation-only audit and strategy. The repository was unchanged except for this report. No code, database, tracker, GTM/GA4 container, email platform, production content, deployment, or live configuration was modified.
