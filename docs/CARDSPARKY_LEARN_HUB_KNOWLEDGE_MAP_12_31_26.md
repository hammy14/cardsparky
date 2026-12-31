# CardSparky Task #2841 — Learn Hub Knowledge Map and 12-Month Editorial Plan

**Task:** CardSparky #2841  
**Audit date:** 2026-12-31 (EST)  
**Repository revision:** `0f1f159` on `main`  
**Scope:** Read-only inventory of the existing Learn Hub and a proposed content/taxonomy/editorial operating plan. No application code, database, deployment, CMS, or tracker records were changed. This document is the only deliverable.

> **Important:** This document is educational product planning, not legal, tax, financial, or investment advice. Card values can fall as well as rise. CardSparky should avoid individualized recommendations, promises of profit, expected-return claims, and legal or tax conclusions. Readers should use current official sources and qualified professionals for their circumstances.

## 1. Executive decision

CardSparky has a broad Learn surface but not yet a coherent knowledge system. The repository contains **40 registered sections**, **eight Academy lessons**, several nested mini-hubs, two quiz engines, four hard-coded paths, local/server progress, and a Denick CMS rendering/prerender path. The breadth is concentrated in sports-card beginner, grading, buying, flipping, and selling content. TCGs, non-sports, insurance, data literacy, global commerce, and creator education are thin or absent.

The first editorial action should be a **trust reset**, not net-new publishing:

1. Unpublish or rewrite unsupported “expert” market reports, named return expectations, “strong buy” calls, and fictitious engagement/author data.
2. Re-source volatile fee, licensing, release, shipping, grading, and tax material.
3. Select one canonical URL and sitemap system and one canonical content source per slug.
4. Fix completion semantics and authenticated progress before promoting achievements.
5. Move evergreen articles into Denick only after each slug has an owner, primary sources, review date, and a working static rebuild path.
6. Then publish the 2027 calendar in this document, starting with high-demand, high-trust foundations.

### Measured snapshot

| Measure | Result | Evidence |
|---|---:|---|
| Registry categories | 8 | `src/components/LearnHub/learnRegistry.js:57-66` |
| Registered sections | 40 | `src/components/LearnHub/learnRegistry.js:69-170` |
| Sections by category | Academy 3; Grading 3; Releases 1; Reference 5; Selling 13; Start Here 7; Buying 7; Care 1 | Measured from `SECTIONS`; definitions at `src/components/LearnHub/learnRegistry.js:69-170` |
| Sections by level | Beginner 16; Intermediate 10; Expert 2; All 12 | Measured from `SECTIONS`; allowed labels at `src/components/LearnHub/learnRegistry.js:55` |
| Read-time coverage | 29 populated; 11 null | Measured from `SECTIONS`; field contract at `src/components/LearnHub/learnRegistry.js:1-3` |
| Hard-coded learning paths | 4 paths; 27 step placements; 20 unique section keys | `src/components/LearnHub/LearningPaths.jsx:7-71` |
| Academy | 8 lessons; 8 knowledge checks; 9 total questions | Measured from `src/components/LearnHub/LearnHubReorganized.jsx:17-673` |
| Academy difficulty | 4 beginner; 3 intermediate; 1 advanced | `src/components/LearnHub/LearnHubReorganized.jsx:27-673` |
| Glossary | 40 terms in 6 displayed categories including “All” | `src/components/LearnHub/GlossaryHub.jsx:6-49` |
| Sports product guide | 5 sports; 19 product rows | `src/pages/ProductGuideBySportPage.jsx:4-210` |
| Marketplace coverage | 6 buying venues plus a separate 12-platform selling comparison | `src/pages/MarketplaceGuidePage.jsx:6-205`; `src/components/LearnHub/WhereToSellGuide.jsx:6-27` |
| CMS widgets | 3 sports widgets | `src/components/LearnHub/sportsWidgets.js:1-13` |
| Learn-specific automated tests found | 0 | Repository filename scan for `*test*`/`*spec*` containing “learn” |
| Live Denick Learn payload | 0 articles; 0 paths | `https://denick.com/api/content/learn/1` (accessed 2026-12-31) |
| Legacy Learn sitemap | 34 URLs: hub plus 33 section URLs; 7 registry sections absent | `public/learn-sitemap.xml:1-38` |
| Current Denick-generated sitemap artifact | 1 URL: `/learn/` only | `dist/sitemap-learn.xml:1-9` |

## 2. Existing implementation inventory

### 2.1 Entry point, registry, and composition

The SPA mounts `LearnHubShell` when the Learn tab is selected (`src/App.jsx:27`, `src/App.jsx:72-74`). The registry is described as the single source of truth and gives each section a key, title, category, level, read time, tags, summary, and React component (`src/components/LearnHub/learnRegistry.js:1-3`, `src/components/LearnHub/learnRegistry.js:69-170`).

Registered inventory by category:

| Category | Count | Registered sections |
|---|---:|---|
| Start Here | 7 | Learning Paths; Track Your Cards with CardSparky; Card Collecting 101; Beginner Roadmap; Mistakes & Risks; Choosing Your Niche; Product Guide by Sport |
| Grading | 3 | Grading Hub; Certificate Verification; Counterfeit Detection |
| Buying | 7 | Buying Checklist; Singles vs. Wax; Marketplace Guide; How to Price a Card; Card Show Guide; Negotiation at Shows; Scam Prevention |
| Selling & Flipping | 13 | Expert Content; Where to Sell; Sell on eBay; Monetization; Flipping Hub; ROI Calculator; Timing the Market; Raw-to-Graded; Selling Strategy; Profit Case Studies; Investment Goals; Photographing Cards; Taxes & Recordkeeping |
| Care & Storage | 1 | Care & Storage |
| Reference | 5 | Knowledge Base; Hobby News; Research Tools & Sites; Card Glossary; Newsletter |
| Releases | 1 | Release Calendar |
| Academy | 3 | Learn Hub Academy; My Achievements; Progress Matrix |

The registry is useful for navigation, but it mixes at least five object types in one completion/search denominator: articles, nested hubs, tools, system pages, and live feeds. For example, the release calendar, newsletter, achievements, completion matrix, and certificate verifier are treated like lessons (`src/components/LearnHub/learnRegistry.js:90-134`, `src/components/LearnHub/learnRegistry.js:166-169`). The next content model needs an explicit `content_type` and `counts_toward_completion` flag.

Nested component hubs add substantial hidden coverage:

- Grading Hub has six tabs: overview, condition, company comparison, company details, imperfections, and population/value (`src/components/LearnHub/GradingHub.jsx:9-16`, `src/components/LearnHub/GradingHub.jsx:50-55`).
- Care & Storage has storage/protection, shipping supplies, and another imperfections reference (`src/components/LearnHub/CareStorageHub.jsx:7-13`, `src/components/LearnHub/CareStorageHub.jsx:25-27`).
- Mistakes & Risks combines beginner mistakes and risk warnings (`src/components/LearnHub/MistakesRisksHub.jsx:6-10`, `src/components/LearnHub/MistakesRisksHub.jsx:22-23`).
- Card Collecting 101 has nine tabs spanning basics, rookies, brands, grading, value, storage, buying, and parallels/inserts (`src/pages/CardCollecting101Page.jsx:4-15`).
- Knowledge Base contains seven hard-coded product-help articles with hard-coded engagement figures (`src/pages/KnowledgeBasePage.jsx:7-195`, `src/pages/KnowledgeBasePage.jsx:234-249`).

### 2.2 Shell behavior and navigation

The shell supports URL state through `?tab=learn&section=<key>`, category and level filters, metadata search, featured sections, “continue learning,” analytics-driven popular content, breadcrumbs, related links, and client-side head updates (`src/components/LearnHub/LearnHubShell.jsx:38-85`, `src/components/LearnHub/LearnHubShell.jsx:88-113`, `src/components/LearnHub/LearnHubShell.jsx:119-208`).

Important constraints:

- The shell can open only a key returned by `getSection`; an arbitrary published Denick slug is not discoverable in the SPA because `section` must resolve through the local registry (`src/components/LearnHub/LearnHubShell.jsx:86-91`; `src/components/LearnHub/learnRegistry.js:173-174`).
- Related content is a first-match heuristic based on category or shared tags, then sliced in registry order. It has no editorial weighting or user-state signal (`src/components/LearnHub/learnRegistry.js:178-183`).
- A section with any `readTime` is marked complete as soon as it is opened, before dwell, scroll, or quiz completion (`src/components/LearnHub/LearnHubShell.jsx:76-85`).
- “Most read” counts open events, not engaged reads, and the analytics endpoint is unauthenticated with an empty owner by default (`src/components/LearnHub/analytics.js:3-21`; `server.js:2478-2504`).

### 2.3 Denick CMS integration

The runtime integration is an override layer rather than a complete CMS-driven hub:

1. CardSparky uses Denick site ID `1` and an environment-configurable base URL (`src/config/api.js:4-18`).
2. `useCmsPublishedSlugs` fetches the public Learn payload and creates a set of published article slugs (`src/components/LearnHub/cmsLearn.js:1-18`).
3. If a published slug exactly equals a local registry key, the shell uses `CmsArticle`; otherwise it renders the React component fallback (`src/components/LearnHub/LearnHubShell.jsx:91-106`).
4. `CmsArticle` fetches the article, follows a redirect if supplied, passes three sports widgets to the shared renderer, and gates CMS article completion on a quiz pass when a quiz exists (`src/components/LearnHub/CmsArticle.jsx:9-34`; `src/components/LearnHub/sportsWidgets.js:9-13`).
5. The data layer caches the hub in memory/local storage for ten minutes, uses stale-while-revalidate for the index, and falls back to cached article data on fetch failure (`src/learnhub-render/learnData.js:1-18`, `src/learnhub-render/learnData.js:24-61`).
6. A CMS path fetch function exists, but CardSparky’s visible learning paths remain the local `PATHS` array; no CardSparky caller of `fetchLearnPath` was found (`src/learnhub-render/learnData.js:57-60`; `src/components/LearnHub/LearningPaths.jsx:7-71`).

**Current measured state:** Denick’s public site-1 response was `{"siteId":1,"levels":["Beginner","Intermediate","Expert","All"],"articles":[],"paths":[]}` on 2026-12-31. Therefore the current runtime falls back to all local React content, and the static generator has no CMS article pages to write. Source: `https://denick.com/api/content/learn/1` (accessed 2026-12-31).

**Operational implication:** publishing a Denick article with a new slug alone will put it in the static `/learn/` index after a successful rebuild, but it will not make it a registry card or routable SPA section. Publishing a Denick article whose slug matches a registry key overrides that React body at runtime. This constraint must be in the author checklist until product work unifies discovery.

### 2.4 Shared CMS renderer

The renderer provides:

- Safe React-based Markdown rendering without `dangerouslySetInnerHTML`, with headings, basic inline markup, links, images, lists, and rules (`src/learnhub-render/markdown.jsx:1-89`).
- `{{widget: key}}` embeds and `{{tool: key | label | context}}` deep-link tokens. Unknown widgets display a visible warning; unmapped tools disappear (`src/learnhub-render/renderBody.jsx:1-10`, `src/learnhub-render/renderBody.jsx:55-86`).
- An article heading/excerpt/level and optional knowledge check (`src/learnhub-render/LearnArticleView.jsx:1-30`).
- Three CardSparky widget keys: `grading-roi`, `price-calculator`, and `deal-finder` (`src/components/LearnHub/sportsWidgets.js:5-13`).

Limitations for editorial design:

- Markdown has no native tables, block quotes, citations/footnotes, callouts, definition lists, embedded video, or figure captions.
- CardSparky passes no tool-route map to `LearnArticleView`, so CMS `{{tool:...}}` links are currently skipped (`src/components/LearnHub/CmsArticle.jsx:31-33`; `src/learnhub-render/renderBody.jsx:64-73`).
- The widget named `price-calculator` renders the full pricing tutorial page, not a focused calculator (`src/components/LearnHub/sportsWidgets.js:5-12`).
- CMS content has no visible byline, reviewer, publication date, last-reviewed date, jurisdiction, source list, correction note, or disclosure in the current article view (`src/learnhub-render/LearnArticleView.jsx:10-29`).

### 2.5 Prerender and SEO flow

`npm run build` invokes Vite, then `postbuild` runs Learn and catalog prerenders (`package.json:5-12`). The Learn generator:

- Fetches only published Denick content from `/api/content/learn/1` and writes `/learn/index.html`, one `/learn/<slug>/index.html` per article, and `sitemap-learn.xml` (`scripts/prerender-learn.js:1-20`, `scripts/prerender-learn.js:29-39`).
- Escapes source Markdown, supports a limited subset, turns widgets into static callouts, and extracts a simple FAQ shape (`scripts/prerender-learn.js:41-103`).
- Emits title, description, canonical, Open Graph fields, Article/CollectionPage JSON-LD, and optional FAQ JSON-LD (`scripts/prerender-learn.js:105-158`, `scripts/prerender-learn.js:181-216`).
- On a Denick failure, deliberately writes an empty hub and sitemap and exits successfully (`scripts/prerender-learn.js:164-174`, `scripts/prerender-learn.js:239`).
- Gives every sitemap URL the build date as `lastmod`, not the article’s modification date (`scripts/prerender-learn.js:225-234`).

The SPA has a second SEO system that writes query-string canonicals and client-side Article JSON-LD for registry sections (`src/components/LearnHub/seo.js:1-75`). This creates two URL models:

- React registry: `https://www.cardsparky.com/?tab=learn&section=<key>`.
- CMS static: `https://cardsparky.com/learn/<slug>/`.

There are also two sitemap families:

- `public/learn-sitemap.xml` has 34 `www` query-string URLs and omits Academy, certificate verification, counterfeit detection, release calendar, achievements, completion matrix, and hobby news (`public/learn-sitemap.xml:1-38`).
- `dist/sitemap-learn.xml` has only non-`www` `/learn/` because Denick has no articles (`dist/sitemap-learn.xml:1-9`). The root sitemap index points to this newer filename, not the legacy file (`dist/sitemap.xml:1-5`).

**SEO decision:** choose clean `/learn/<slug>/` URLs on one hostname as canonical. Redirect equivalent query URLs, make internal links use clean URLs, generate one sitemap from the same publish manifest, and use article `updated_at` for `lastmod`. Google describes redirects and `rel=canonical` as strong canonicalization signals and sitemap inclusion as weaker; it also advises against conflicting canonical techniques. Source: Google Search Central, “How to Specify a Canonical,” `https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls` (accessed 2026-12-31).

Additional SEO gaps:

- Registry-only bodies are not statically rendered.
- The SPA JSON-LD lacks author, image, `datePublished`, and `dateModified`; the static JSON-LD lacks author/image and usually `datePublished` (`src/components/LearnHub/seo.js:45-59`; `scripts/prerender-learn.js:188-197`).
- Static layout always emits `og:type=article`, including the CollectionPage hub (`scripts/prerender-learn.js:105-119`, `scripts/prerender-learn.js:176-187`).
- Static `lastmod` is inaccurate whenever an article did not materially change on build day. Google says `lastmod` should reflect the last significant page update. Source: Google Search Central, “Build and submit a sitemap,” `https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap` (accessed 2026-12-31).
- Fail-soft runtime behavior is sensible; fail-soft generation that overwrites the last good static corpus with empty output risks deindexing during a CMS incident.

### 2.6 Learning paths

The four current paths are Beginner → Expert (8 steps), Collector (6), Flipper/Seller (7), and Side-Hustle → Full-Time (6), for 27 placements and 20 unique keys (`src/components/LearnHub/LearningPaths.jsx:7-71`). Repeated steps are reasonable, but the curriculum is commercially skewed: three paths include selling/flipping, while there is no dedicated sports, TCG, grading/authentication, data literacy, stewardship, or creator path.

The UI allows learners to manually mark any step complete and calculates the next incomplete step, but it does not enforce prerequisites (`src/components/LearnHub/LearningPaths.jsx:89-139`). The shared CMS quiz module contains a path-locking helper, but the local CardSparky paths do not use it (`src/learnhub-render/KnowledgeCheck.jsx:89-101`).

### 2.7 Progress and achievements

The local system stores completed section keys and a daily streak in local storage. It awards 10 points per completed key, advances a level every five keys, and defines seven badges (`src/components/LearnHub/learnProgress.js:8-26`, `src/components/LearnHub/learnProgress.js:56-79`). The completion matrix treats every registry section as completable (`src/components/LearnHub/CompletionMatrix.jsx:20-44`).

Server endpoints store `(owner, site_id, section_key)` completion and `(owner, site_id)` streak rows behind authentication (`server.js:5521-5554`, `server.js:5556-5635`). However, the CardSparky progress client checks for `cs_token` but does not attach `Authorization: Bearer <token>` on any progress request (`src/components/LearnHub/learnProgress.js:11-14`, `src/components/LearnHub/learnProgress.js:85-131`). The API derives authentication only from a Bearer header (`server.js:260-285`) and protects all `/api/learn` routes (`server.js:5554`). **Expected result:** signed-in progress sync requests receive 401 unless another unobserved network layer injects the header. The generic shared `progressClient` supports supplied auth headers, but CardSparky does not use it (`src/learnhub-render/progressClient.js:12-24`).

Other semantic problems:

- Opening any read-time section immediately marks it complete (`src/components/LearnHub/LearnHubShell.jsx:76-85`).
- A CMS article without a quiz completes as soon as its fetch resolves, not after reading (`src/components/LearnHub/CmsArticle.jsx:17-26`).
- Academy tracks its eight lesson IDs only in component state, so refresh loses them; passing or failing any Academy quiz can mark only the single `academy` registry key (`src/components/LearnHub/LearnHubReorganized.jsx:690-727`, `src/components/LearnHub/LearnHubReorganized.jsx:850-878`).
- The completion denominator includes non-lessons and the progress system accepts arbitrary keys.
- Badges and “Hobby Expert” measure opened registry keys, not demonstrated knowledge (`src/components/LearnHub/learnProgress.js:68-76`).

### 2.8 Quizzes

There are two implementations:

1. The Academy quiz uses a fixed 70% pass threshold and shows a result breakdown, but always presents “Continue Learning”; its parent ignores the score and marks `academy` complete (`src/components/LearnHub/KnowledgeCheck.jsx:42-81`; `src/components/LearnHub/LearnHubReorganized.jsx:717-727`).
2. The shared CMS quiz uses configurable `passThreshold`, invokes `onResult({passed, score})`, and CMS completion is gated on `passed` (`src/learnhub-render/KnowledgeCheck.jsx:12-35`; `src/components/LearnHub/CmsArticle.jsx:31-33`).

The Academy’s measured eight checks contain only nine questions, seven checks are one-question checks, and no question has an explanatory rationale. There is no persisted attempt, item-level analytics, randomization, accessibility-tested feedback, or question review date. Duplicate IDs such as `q1` are safe only because checks are isolated.

### 2.9 Search

Search is fragmented:

- Shell search matches only registry title, summary, and exact-substring tags; it does not search article body, CMS content, glossary terms, knowledge-base articles, or nested Academy body (`src/components/LearnHub/learnRegistry.js:193-200`).
- Academy has a separate title/description search and difficulty filter (`src/components/LearnHub/LearnHubReorganized.jsx:675-704`). Its `LearnHubSearch` starts with hard-coded “recent searches,” which are not recent, and offers `advanced`, while the registry uses `Expert` (`src/components/LearnHub/LearnHubSearch.jsx:5-15`, `src/components/LearnHub/LearnHubSearch.jsx:91-131`).
- Knowledge Base and Glossary each have separate local search indexes (`src/pages/KnowledgeBasePage.jsx:197-205`; `src/components/LearnHub/GlossaryHub.jsx:53-63`).
- No typo tolerance, synonyms, stemming, query analytics, zero-result reporting, recency ranking, or canonical result model exists.

**Recommendation:** Denick should expose a publish manifest/search document containing slug, title, excerpt, body text, taxonomy, level, content type, reviewed date, and canonical URL. Client search should merge only intentional non-article tools. Start with deterministic weighted text search; do not add semantic search until query logs show the need.

## 3. Current content coverage and quality

### 3.1 Coverage heat map

Legend: **Strong** = multiple usable modules; **Partial** = one or more shallow/scattered modules; **Trace** = a mention, glossary term, or venue row; **Absent** = no meaningful instructional unit found.

| Knowledge domain | Coverage | Current evidence | Main gap |
|---|---|---|---|
| Universal beginner basics | Strong but duplicated | Card Collecting 101, Beginner Roadmap, Academy fundamentals, Knowledge Base | One canonical curriculum and card-identification practice |
| Sports cards | Partial | Five-sport/19-product guide; generic rookie and product material | Licensing/source dates, vintage by sport, racing/golf/tennis/wrestling/MMA, checklists and variations |
| Pokémon | Trace | Generic Academy mention and TCGplayer directory row | Set/card anatomy, eras, rarity symbols, language/region, sealed, fakes, grading, pricing |
| Magic: The Gathering | Trace | Generic Academy mention and TCGplayer row | Formats/reprint literacy, editions, foils, Reserved List explanation from official sources, condition conventions |
| Yu-Gi-Oh! | Trace | Generic Academy mention and TCGplayer row | Set codes, rarities, 1st Edition/Unlimited, regional prints, reprints, authentication |
| Disney Lorcana | Absent | No dedicated content found | Complete beginner-to-expert track |
| One Piece Card Game | Absent | No dedicated content found | Complete beginner-to-expert track |
| Other TCGs | Trace | “Other TCGs” generic mention | Flesh and Blood, Digimon, Dragon Ball, Star Wars: Unlimited, new/dead-game risk |
| Non-sports | Trace | One Academy category bullet | Entertainment, historical, promo, sticker, sketch, autograph/provenance, manufacturer history |
| Rarity/inserts/parallels | Partial | Nine-tab 101 module and 40-term glossary | Odds, print-run uncertainty, case hits, variations, TCG-specific rarity, serial-number myths |
| Grading/condition | Strong, inconsistent | Six-tab Grading Hub, cert tool, counterfeit guide, Academy duplicates | Company-specific standards sourced separately; altered cards; submission economics; TCG condition vocabulary |
| Authentication/scams | Partial | Scam Prevention and Counterfeit Detection | Slab/label tampering, fake listings, payment/chargeback process, break scams, account takeover, AI images |
| Pricing/comps/data literacy | Strong at beginner level, weak quality | Pricing tutorial, research directory, ROI tool | Data cleaning, outliers, accepted offers, liquidity, time windows, population bias, uncertainty, reproducible examples |
| Buying/marketplaces | Strong but volatile | Buying checklist, marketplace guide, shows, negotiation | Current policy/fee source fields, TCG grading/condition policies, international duties/returns |
| Selling/operations | Strong but profit-led | 13 selling sections, eBay guide, photos, shipping | Ethical descriptions, inventory reconciliation, customer service, return reserves, multi-channel operations |
| Storage/preservation | Partial | Care & Storage and Academy lesson | Conservation sourcing, binder/card chemistry, disaster response, inventory documentation |
| Insurance/security | Trace | Brief inventory and shipping-insurance mentions | Home-policy limits, scheduling/appraisal questions, vault due diligence, theft/fire/flood response; no advice |
| Tax/legal caveats | Partial and high-risk | One US tax page | Accurate personal-sale vs business framing, sales tax/platform collection, imports/IP/privacy; jurisdiction gates |
| Collecting strategy | Partial | Niche, goals, singles vs wax, risk warnings | Budgeting, collection charter, completion math, exit planning without investment framing |
| Content creation | Absent/trace | Live selling mentioned in venue comparison | Photography/video, copyright/trademark, disclosure, sponsorship, audience safety, editorial ethics |
| Global collecting | Trace | Cardmarket and “global reach” mentions | Currency, VAT/GST, customs, language variants, regional releases, cross-border shipping and source localization |

### 3.2 Duplication to consolidate

| Duplicate family | Instances | Decision |
|---|---|---|
| Beginner/collecting basics | Card Collecting 101, Beginner Roadmap, Academy Collecting 101 and Types of Cards, Knowledge Base welcome | Make one canonical “Start Collecting” pillar; keep the roadmap as a path, not a second article. |
| Condition/grading scale | Academy condition and grading lessons, Grading Hub, Knowledge Base grading guide, Card Collecting 101 grading tab | Keep Grading Hub as canonical; Academy should be short lessons that deep-link to it and use one shared quiz bank. |
| Imperfections | Grading Hub and Care & Storage both render the same component; Academy has another imperfection lesson | One canonical defects reference; expose it from both hubs through links, not duplicate body ownership. |
| Pricing | Academy pricing lesson, pricing tutorial, Knowledge Base price article, Research Tools guide, sell-on-eBay comps step | Canonical pillar + practical tool; other surfaces use excerpts and links. |
| Storage | Academy storage lesson, Card Collecting 101 tab, Care & Storage hub, storage guide | Canonical preservation pillar with a beginner summary and advanced disaster/insurance spokes. |
| Marketplace/fees | Marketplace Guide, Where to Sell, Sell on eBay, Research Tools | Separate by intent: buy safely, choose a selling venue, operate on a venue, research data. One shared policy table. |
| Risk/investment | Mistakes & Risks, Expert Content, Investment Goals, Timing, Flipping, profit case studies | Replace “investment” promises with risk, budgeting, data literacy, and scenario analysis. |
| Glossary | Glossary plus definitions repeated in nearly every beginner page | Maintain definitions centrally and use linked term cards in articles. |

### 3.3 Stale-risk and trust findings

| Severity | Finding | Evidence | Required action |
|---|---|---|---|
| **Critical** | “Expert Content” presents unsupported Q2 market performance, pseudonymous experts, static views/ratings, “strong buy” recommendations, and expected-return ranges. | `src/pages/ExpertContentPage.jsx:18-44`, `:124-130`, `:145-208`, `:221-277`, `:304-355` | Remove from publication until every claim has a reproducible dataset and named accountable reviewer. Prohibit buy/hold/sell calls and expected returns. |
| **Critical** | Tax page makes categorical Schedule C, deduction, loss-offset, audit-window, and classification claims. | `src/pages/TaxesRecordkeepingPage.jsx:10-27`, `:54-84`, `:96-115`, `:220-241` | Replace with neutral recordkeeping education, official links, effective date, US/federal scope, state/local caveat, and CPA/EA review. |
| **High** | Pricing examples look static/unverifiable, including “1989 Topps Ken Griffey Jr. Rookie” and fixed condition percentage adjustments. | `src/pages/PricingTutorialPage.jsx:18-58`, `:112-169` | Use labeled fictional examples or source snapshots with card identity, venue, date, shipping, condition, sample size, and outlier method. Never present a stale comp as current. |
| **High** | Marketplace facts conflict across pages and lack claim-level links. | `src/pages/MarketplaceGuidePage.jsx:6-205`; `src/components/LearnHub/WhereToSellGuide.jsx:12-27`; `src/components/LearnHub/SellOnEbayGuide.jsx:7-15` | Centralize policy facts, store URL/access/effective date, and review monthly. |
| **High** | Sports product prices, license statements, and upside language have no dates or sources. | `src/pages/ProductGuideBySportPage.jsx:4-210`, `:339-356` | Replace prices with “check current MSRP/market price” unless sourced. Review licensing each release cycle. Remove upside language. |
| **High** | Completion/progress can overstate learning and likely fails authenticated sync. | `src/components/LearnHub/LearnHubShell.jsx:76-85`; `src/components/LearnHub/learnProgress.js:85-131`; `server.js:260-285` | Define completion by content type; attach auth; test guest-to-account merge; exclude utility pages. |
| **High** | Static generation can replace good pages with empty pages on a Denick outage. | `scripts/prerender-learn.js:164-174`, `:239` | Fail closed for publish artifacts: retain last-good output or fail deploy when a previously nonempty manifest becomes empty unexpectedly. |
| **Medium** | Storage contains volatile prices, universal humidity targets, arbitrary shipping-value thresholds, and loosely described holders. | `src/pages/StorageProtectionGuidePage.jsx:6-169`, `:304-333` | Source conservation guidance, distinguish product sizes/materials, and make shipping rules carrier/service-specific. |
| **Medium** | Glossary has sport-centric and contestable superlatives. | `src/components/LearnHub/GlossaryHub.jsx:6-47` | Add game/region facets and sources where definitions are proprietary or company-specific. |
| **Medium** | Hobby news feed source list includes Google News searches and secondary aggregation. | `docs/HOBBY_NEWS_PROCESS.md:21-35` | Prefer official manufacturer feeds and label secondary reports; preserve manual review. |

The IRS currently says third-party settlement organizations generally issue Form 1099-K above **both** $20,000 and 200 transactions, may issue below that level, and that receipt of a form is not what determines whether income must be reported. This can change and does not decide an individual seller’s tax treatment. Source: IRS, “Understanding your Form 1099-K,” `https://www.irs.gov/businesses/understanding-your-form-1099-k` (accessed 2026-12-31). This illustrates why CardSparky must not hard-code a threshold without an access/effective date and full context.

## 4. Proposed beginner-to-expert knowledge taxonomy

### 4.1 Controlled dimensions

Every item should carry these dimensions rather than rely on one category:

- **Pillar:** foundations; sports; TCG; non-sports; card anatomy/rarity; grading/authentication; pricing/data; buying; selling; stewardship; safety; compliance; creator/business; CardSparky product education.
- **Vertical:** all; baseball; basketball; football; hockey; soccer; racing/F1; golf/tennis/wrestling/MMA/other sport; Pokémon; Magic; Yu-Gi-Oh!; Lorcana; One Piece; other TCG; entertainment; historical; art/promo.
- **Level:** Beginner, Intermediate, Expert. “All” is an audience scope, not a learning level.
- **Intent:** learn, identify, compare, calculate, verify, buy, sell, preserve, troubleshoot, current update.
- **Format:** pillar, article, reference, checklist, case study, tool, quiz, glossary, release/update, path.
- **Volatility:** evergreen, annual, quarterly, monthly, event-driven.
- **Jurisdiction/region:** US-federal, US-state-dependent, global, Canada, EU/EEA, UK, Japan/APAC, other.
- **Risk class:** ordinary; money/market; grading/authentication; legal/tax; safety/scam; child/creator privacy.
- **Lifecycle:** idea, brief, draft, fact-check, specialist review, SEO/a11y review, scheduled, published, refresh due, archived, redirected.

### 4.2 Universal collecting curriculum

| Pillar | Beginner | Intermediate | Expert |
|---|---|---|---|
| Foundations | Why collect; goals and budget; card vs sticker vs digital item; set/card/checklist anatomy; exact-card identification; condition basics; hobby vocabulary | Build a collection charter; choose a niche; set completion; collection eras; licensed vs unlicensed; provenance; opportunity cost; avoiding hype | Collection architecture; provenance records; institutional-quality cataloging; collection deaccession plan; methodology critique |
| Product and pack literacy | Singles vs packs/boxes; retail vs hobby; base set; checklist; odds language; guarantees vs averages | Coalition of formats, configurations, waves, print-to-demand, collation, redemptions, group breaks; calculate expected contents without promising value | Print-run inference limits; distribution-channel analysis; checklist/version reconciliation; sealed provenance and tamper evidence |
| Rarity, inserts, parallels, variations | Base, insert, parallel, short print, serial number, autograph, relic, promo, rookie | Color/foil families; case hits; image variations; errors vs corrections; unnumbered scarcity; odds and checklist reading | Population vs print run; survival bias; undocumented variations; manufacturer-specific taxonomies; statistical uncertainty |
| Collecting strategy | Budget; wish list; buy what you enjoy; prevent duplicate purchases; simple inventory | Set/player/team/theme collecting; trade strategy; collecting across eras; liquidity and transaction costs; exit scenarios | Portfolio-like analysis only as descriptive recordkeeping, not advice; concentration measurement; scenario/stress testing; collection succession |
| Community and ethics | Respectful trading; disclose flaws; source claims; protect minors and personal data | Trade references; conflicts; breaks/live-sale ethics; affiliate disclosures; corrections | Moderation, research transparency, provenance disputes, expert conflicts, community governance |

### 4.3 Sports-card verticals

Each sport gets one canonical “ecosystem” pillar plus era/product spokes. Do not copy generic grading/pricing text into each sport; link to shared pillars and add sport-specific examples.

| Vertical | Beginner | Intermediate | Expert |
|---|---|---|---|
| Baseball | Major eras; flagship/prospect/rookie concepts; card number and checklist; licensed/unlicensed basics | Bowman prospect vs rookie distinctions; parallels/inserts; vintage issues; team sets; autograph/relic language | Prewar/postwar identification; regional issues; census/population interpretation; variation/checklist research; provenance |
| Basketball | Era map; rookie and insert basics; flagship/product families; identify year/set/parallel | 1990s inserts; modern parallel ladders; international players; redemption and autograph issues | Scarce-insert identification; licensing transitions; population/liquidity analysis; regional issues |
| Football | Rookie timing; positions and demand; product/parallel basics | Draft/college/pro uniforms; short careers/injury risk as uncertainty; inserts/autographs; licensing transitions | Vintage regional sets; scarcity vs player demand; checklist and variation research |
| Hockey | Young Guns/rookie vocabulary without value claims; flagship basics; card identification | French/Canadian and regional variants; parallels; update/extended products; condition patterns | Vintage issues; international releases; population and provenance research |
| Soccer | Club vs national-team products; leagues/competitions; rookie/debut terminology ambiguity | Stickers vs cards; multilingual/regional issues; licensing; global marketplaces and condition standards | Pre-modern issues; regional checklists; customs/currency/data normalization; provenance |
| Racing/F1 | Driver/team/season/product identification; rookies/prospects terminology | Parallels, serials, relics/autographs; schedule-driven interest without price predictions | Historic motorsport issues; provenance; thin-market comp methods |
| Golf, tennis, wrestling, MMA, Olympics/other | Product maps and exact identification | Release history, licensing, autos/relics, thin-market buying | Specialist catalog sources, population limits, provenance, auction research |

### 4.4 TCG taxonomy

Separate **collecting** knowledge from **gameplay/rules**. Rules and legality must link to each publisher’s current official documents; CardSparky should not become a stale rules authority.

| Game | Beginner | Intermediate | Expert |
|---|---|---|---|
| Pokémon | Card/set number, expansion symbol/code, rarity markers, language, holo/reverse holo, condition, official database use; player vs collector goals | Eras and set structure; promos; 1st Edition where applicable; modern rarity families; sealed product; grading; common counterfeit checks; price sources | Japanese/international print differences; errors and variants; print-wave uncertainty; high-end authentication; provenance and population/data bias |
| Magic: The Gathering | Set code/symbol, collector number, color/rarity, foil/nonfoil, language, condition; official card database | Editions/reprints; treatments; promo stamps; serialized cards; sealed products; format legality as a current official link; marketplace condition | Early sets and printings; artist proofs/test prints; rebacking/alteration; provenance; reprint and thin-market data analysis; high-end transaction safety |
| Yu-Gi-Oh! | Set code, card number, rarity, language/region, 1st Edition/Unlimited concepts, condition | Reprints and rarity upgrades; promo/tournament cards; North American vs other prints; sealed products; counterfeit checks | Early/rare print identification; prize cards; authentication/provenance; population and auction methodology |
| Disney Lorcana | Card/set/collector number, rarity, foil, Enchanted/special treatments as officially defined, language, starter/booster basics | Chapter/set structure; promos; organized-play items; sealed; condition/grading; reprints and regional products | Early promo/prototype provenance; high-end authentication; thin-market analysis; global release differences |
| One Piece Card Game | Product/set code, card number, rarity, parallel/art variants, language/region, starter vs booster | Manga/alternate-art terminology from official checklist; promos; tournament cards; sealed; counterfeit checks | Regional print differences; prize/promotional provenance; authentication and thin-market comp analysis |
| Other active TCGs | Common card anatomy plus game-specific official database; examples: Flesh and Blood, Digimon, Dragon Ball, Star Wars: Unlimited | Product lifecycle, promos, reprints, organized play, condition/marketplace differences | Game-sustainability risk without predictions; scarce promos, provenance, regional markets |
| Dormant/legacy CCGs | Identify game, set, publisher, date, checklist source | Dead-game marketplace liquidity, storage, community archives | Archival research, provenance, counterfeit/reprint distinctions |

Official product pages should anchor volatile release/product facts: Pokémon `https://www.pokemon.com/us/pokemon-tcg`; Magic `https://magic.wizards.com/en/products`; Yu-Gi-Oh! `https://www.yugioh-card.com/en/products/`; Lorcana `https://disneylorcana.com/en-US/product/`; One Piece `https://en.onepiece-cardgame.com/products/` (all accessed 2026-12-31). Region-specific dates, names, contents, and availability must be labeled.

### 4.5 Non-sports taxonomy

| Level | Curriculum |
|---|---|
| Beginner | Entertainment, film/TV, comic, music, historical, political, military, nature, art, promotional, food/tobacco, and sticker categories; set/card/promo identification; licensed vs unlicensed; condition and storage. |
| Intermediate | Sketch cards; printing plates; manufactured vs screen/production-used relics; autograph types; redemption cards; convention and dealer promos; regional releases; checklist research; artist/celebrity authentication. |
| Expert | Vintage tobacco/non-sport issues; provenance chains; archival catalogs; autograph and relic documentation; restored/altered material; legal/ethical handling of sensitive historical material; auction methodology for thin markets. |

### 4.6 Grading, authentication, and condition

| Level | Curriculum |
|---|---|
| Beginner | Raw vs graded; centering/corners/edges/surface; card-size and stock differences; why company scales are not interchangeable; cert lookup; safe submission basics. |
| Intermediate | Company-specific standards linked to primary sources; qualifiers/designations; subgrades; minimum size/no-grade/altered outcomes; cleaning/restoration; autograph authentication; crossover/reholder; submission cost and insurance inputs. |
| Expert | Detect slab/label tampering; vintage and TCG manufacturing norms; provenance; population-report limitations; grader consistency studies with transparent samples; legal-safe authenticity language; dispute escalation. |

CGC’s current public scale, for example, distinguishes Pristine 10 and Gem Mint 10 and gives sport/non-sport and TCG criteria; this reinforces the need for company-specific, sourced guidance rather than a universal blended scale. Source: CGC Cards, “Grading Scale,” `https://www.cgccards.com/card-grading/grading-scale/` (accessed 2026-12-31).

### 4.7 Pricing, comps, and data literacy

| Level | Curriculum |
|---|---|
| Beginner | Identify the exact item; sold vs asking; match grade/condition/language/parallel; include shipping; use multiple recent observations; report a range, not false precision. |
| Intermediate | Accepted-offer uncertainty; auction vs fixed price; outliers; sample size; time window; seasonality; fees/taxes excluded or included; currency conversion date; marketplace condition standards; thin markets. |
| Expert | Median/trimmed mean and when not to use them; hedonic differences; population and survivorship bias; liquidity and days-to-sale; stale prices; data provenance; confidence bands; reproducible query logs; manipulation/shill indicators. |

Tool outputs must say “estimate,” expose inputs, show fees separately, provide data timestamp, and avoid “undervalued,” “buy,” “sell,” or guaranteed-profit labels.

### 4.8 Marketplaces, selling, and creator curriculum

| Pillar | Beginner | Intermediate | Expert |
|---|---|---|---|
| Buy safely | Venue types; seller feedback; exact-item match; payment protection; returns; inspect photos | Card shows/LCS/auctions/marketplaces; bids/offers; consignment; vaults; cross-border landed cost | Auction terms; provenance packets; escrow/high-value due diligence; dispute evidence |
| Sell responsibly | Accurate title; photos; flaw disclosure; price range; packaging; tracking; simple records | Venue selection; fee calculator; offers/returns; inventory reconciliation; consignment; customer service; cash-flow reserve | Multi-channel controls; high-value consignment due diligence; fraud controls; documented procedures; no earnings promises |
| Content creation | Photo/video basics; cite sources; distinguish fact/opinion; protect personal information | Editorial calendar; scripts; thumbnails; accessibility; affiliate/sponsor disclosure; platform rules; community moderation | Data journalism; corrections policy; rights clearance; expert review; conflicts register; revenue diversification without earnings claims |

Marketplace fees are complex and seller-program dependent. TCGplayer’s official page currently describes marketplace, Pro, Direct, sync, and transaction fees with seller-specific combinations, which is why one static percentage is inadequate. Source: TCGplayer, “TCGplayer Fees,” `https://help.tcgplayer.com/hc/en-us/articles/201357836-TCGplayer-Fees` (accessed 2026-12-31).

### 4.9 Storage, insurance, tax, legal, and safety

| Pillar | Beginner | Intermediate | Expert/specialist-reviewed |
|---|---|---|---|
| Storage | Correct-size sleeve/holder; dark, stable, clean storage; avoid PVC/chemical claims unless sourced; inventory | Material compatibility; binder/box tradeoffs; environmental monitoring; display/light risk; slab storage | Disaster plan; archival consultation; mold/water response; large-collection facility controls |
| Insurance/security | Home inventory, photos, receipts, certs, storage location; ask insurer what is covered | Policy-limit questions, scheduled property/appraisal concepts, transit/vault/consignment questions, theft prevention | Broker/insurer-reviewed checklist; business inventory and custody questions; incident response. Never state that a claim will be covered. |
| US tax/records | Gross proceeds vs gain/loss are different concepts; keep purchase/sale/fee/shipping records; 1099-K is an information form; seek current guidance | Personal items vs activity for profit/business questions; inventory/cost records; federal/state/local scope; estimated-tax awareness | CPA/EA-reviewed scenario articles only. No classification, deduction, basis allocation, or filing conclusion for a reader. |
| Legal/compliance | Platform terms; truthful descriptions; counterfeit reporting; privacy | Sales tax marketplace-facilitator questions; business registration; IP in photos/content; sweepstakes/giveaways; import/export | Attorney-reviewed only: contracts, licensing, employment, entity choice, regulated promotions, disputes. |
| Scams | Too-good-to-be-true, off-platform payment, fake card/slab, switched item, non-delivery | Account takeover, fake escrow, return fraud, shill bidding, break manipulation, counterfeit postage, AI/manipulated images | Evidence preservation, platform/carrier/FTC/USPIS reporting map, business controls; avoid guaranteeing recovery. |

USPS service, insurance, signature, limits, prices, and claim windows vary by mail class and can change; every shipping article should link to the current official page instead of hard-coding one rule. Source: USPS, “Shipping Insurance and Delivery Services,” `https://www.usps.com/ship/insurance-extra-services.htm` (accessed 2026-12-31).

For US buyers importing cards, customs responsibility and duty can depend on item, value, origin, and entry method. CardSparky should offer a neutral checklist and link to current CBP guidance, not calculate legal liability. Source: US Customs and Border Protection, “Internet Purchases,” `https://www.cbp.gov/trade/basic-import-export/internet-purchases` (accessed 2026-12-31).

## 5. Proposed SEO topic clusters

| Pillar page | Primary user intent | Supporting spokes | Tool/quiz | Internal conversion |
|---|---|---|---|---|
| Start Collecting Trading Cards | Beginner education | Exact identification; budget; niche; singles vs packs; glossary | Collection-plan builder; fundamentals quiz | Add first card / learning path |
| Sports Card Guide | Sport discovery | One ecosystem guide per sport; rookies; products; licensing; vintage | Card identifier checklist; sports quiz | Set Explorer / My Cards |
| Pokémon Card Collecting Guide | Identify/collect | Set symbols; rarity; eras; Japanese vs English; fakes; grading | Pokémon identifier; quiz | Add/search cards |
| Magic Card Collecting Guide | Identify/collect | Set codes; editions/reprints; treatments; condition; sealed | Printing identifier; quiz | Add/search cards |
| Yu-Gi-Oh! Collecting Guide | Identify/collect | Set codes; rarities; editions; region; fakes | Card-code decoder; quiz | Add/search cards |
| Lorcana & One Piece Collecting | Emerging TCG education | Separate game hubs, product anatomy, promos, region, fakes | Identifier checklist; game quizzes | Add/search cards |
| Card Rarity, Inserts & Parallels | Terminology/identify | Sports parallels; TCG rarities; odds; serials; errors/variations | Rarity decision tree; quiz | Glossary / inventory detail |
| Card Grading & Authentication | Compare/decide | Condition; companies; certs; altered cards; submission economics | Grade-or-not estimator; auth quiz | Cert verify / grading ROI |
| How to Price Trading Cards | Price/research | Sold comps; data cleaning; condition matching; thin markets | Comp worksheet/calculator; data quiz | Price mapping / research tools |
| Buy and Sell Cards Safely | Transaction | Venue comparisons; eBay; TCGplayer; shows; photos; shipping; returns | Net proceeds calculator; scam quiz | eBay Manager / marketplace |
| Protect and Insure a Collection | Preserve | Sleeves/holders; environment; inventory; disaster; insurance questions | Storage-plan checklist; quiz | My Cards documentation |
| Records, Tax Questions & Compliance | Recordkeeping | US records; 1099-K explainer; state/local links; imports | Downloadable neutral record log; no tax calculator | Export records / professional resources |
| Create Card Content Responsibly | Creator | Photo/video; sourcing; disclosure; copyright; live selling; moderation | Disclosure checklist; quiz | Community/newsletter |

SEO rules:

1. One canonical pillar owns each broad query; spokes answer narrower intent.
2. Titles promise learning or a method, never profit or an outcome.
3. Use clean canonical URLs, breadcrumbs, Article or appropriate schema, visible author/reviewer/review date, and one H1.
4. Include author, image, publish/modified dates when applicable. Google’s Article guidance recommends applicable properties and validation with Rich Results Test. Source: `https://developers.google.com/search/docs/appearance/structured-data/article` (accessed 2026-12-31).
5. FAQ markup only when the visible page contains genuine FAQs; do not mass-produce search snippets.
6. Internal links follow the path: beginner pillar → specialist spoke → tool → next lesson. Avoid circular “related” links selected only by registry order.
7. Release/news pages use event-driven updates; evergreen guides do not chase news keywords.
8. Validate demand with Search Console, first-party search queries, and a documented keyword source before changing the priority scores below.

## 6. User learning paths

Paths should reference atomic lesson/article slugs and use explicit prerequisites. A reader may browse locked content; “locked” should mean recommended sequence, not an access barrier.

| Path | Audience | Ordered outcome modules | Completion evidence |
|---|---|---|---|
| New Collector | First 30 days | Goals/budget → exact-card ID → products/singles → rarity → condition → safe buying → storage → inventory → fundamentals review | 8 module completions + 8-question quiz |
| Sports Collector | New/intermediate sports | Sports ecosystem → chosen sport → rookies/prospects → inserts/parallels → grading → comps → shows/marketplaces → stewardship | Scenario-based sport quiz + saved checklist |
| TCG Collector | Pokémon/MTG/YGO/Lorcana/OP | Shared TCG anatomy → choose game branch → rarity/printing → condition → counterfeit → marketplace → storage → pricing data | Branch quiz; no gameplay-rules certification |
| Grading & Authentication | Submitter/buyer | Condition → company scales → alterations → cert/slab checks → submission economics → population limits → dispute evidence | 10-item image/scenario quiz; pass 80% |
| Price & Data Literacy | Buyer/seller | Exact match → sold comps → fees/shipping → outliers/sample size → trends/liquidity → uncertainty → reproducible worksheet | Completed comp worksheet + 8-item quiz |
| Responsible Seller | Casual to repeat seller | Listing → photos/disclosure → venue → net proceeds → packaging/carrier → returns/scams → records → creator/live-selling ethics | Listing checklist + shipping scenario quiz |
| Collection Steward | Long-term owner | Inventory → materials → environment → security → insurance questions → disaster plan → succession/deaccession | Saved plan checklist; annual review |
| Card Content Creator | Creator/seller | Source hierarchy → fact/opinion → photos/video → accessibility → IP/disclosure → moderation/safety → corrections → analytics | Publish-ready brief + ethics quiz |
| Advanced Researcher | Experienced collector | Checklist reconciliation → provenance → population limits → thin-market methods → data reproducibility → correction/review | Reviewed case study, not a profit score |

## 7. Editorial templates

### 7.1 Article template

**Proposed Denick metadata** (some fields require CMS/product work and are not present in the current CardSparky renderer):

```yaml
site_id: 1
content_type: pillar|article|reference|case-study|update
slug: stable-lowercase-slug
title: reader-first title
excerpt: 140-180 character summary
pillar: pricing-data
verticals: [all]
level: Beginner|Intermediate|Expert
intent: learn|identify|compare|verify|preserve|sell
region: US|global|EU|UK|CA|JP|other
jurisdiction: informational|US-federal|US-state-dependent|none
volatility: evergreen|annual|quarterly|monthly|event-driven
risk_class: ordinary|market|grading|tax-legal|scam-safety
owner: named editor
reviewers: [subject specialist]
status: draft|fact-check|review|scheduled|published|refresh-due|archived
published_at: ISO-8601
updated_at: ISO-8601
last_reviewed_at: ISO-8601
next_review_at: ISO-8601
primary_sources: [{publisher, title, url, accessed_at, effective_at, claim_ids}]
seo_title: unique title
seo_description: specific description
canonical_url: https://cardsparky.com/learn/slug/
redirect_from: []
disclosure: none|affiliate|sponsored
counts_toward_completion: true|false
estimated_minutes: integer
quiz: optional
```

**Body order:**

1. H1/title and one-sentence promise.
2. “At a glance”: level, time, last reviewed, region, named author/reviewer.
3. Scope and caveat where money, grading, legal, tax, safety, or current policy is involved.
4. Learning objectives, two to four observable outcomes.
5. Definitions/exact identification before recommendations.
6. Numbered method or decision framework.
7. Sourced examples with date, venue/region, and limitations.
8. Common mistakes and red flags.
9. Practical checklist.
10. Tool embed if it shortens work.
11. Knowledge check.
12. Primary sources and methodology.
13. Related next step and correction link.

### 7.2 Tool template

```yaml
name: Net Proceeds Estimator
audience: seller
question_answered: "What remains after user-entered costs?"
inputs:
  - sale_price: currency, required
  - platform_fee: percent_or_amount, user-confirmed
  - payment_fee: percent_or_amount
  - shipping_charged: currency
  - shipping_cost: currency
  - insurance_packaging: currency
  - acquisition_cost: optional currency
outputs:
  - net_cash_before_tax
  - gain_or_loss_before_tax_if_cost_entered
assumptions: visible and editable
source_links: platform/carrier primary URLs
source_accessed_at: date
data_timestamp: date or "user supplied"
privacy: calculate client-side unless storage is explicitly requested
analytics: start, complete, error; never log card value without consent
disclaimer: estimate only; excludes tax treatment and unentered costs
```

Tool acceptance gates:

- Units, currency, region, and timestamps are visible.
- No default fee is silently treated as universal.
- Formula is shown and independently tested with boundary/rounding cases.
- Input errors are explained; zero/negative/extreme values are handled.
- Keyboard/screen-reader operation and mobile layout pass.
- Output avoids “profit guaranteed,” “buy,” “sell,” or individualized advice.
- An article explains when the tool is inappropriate, such as thin comps.

### 7.3 Quiz template

Use one quiz implementation and the existing CMS-compatible shape, extended with rationale and source IDs:

```json
{
  "title": "Pricing data check",
  "passThreshold": 80,
  "version": "2027-01",
  "reviewed_at": "2027-01-15",
  "questions": [
    {
      "id": "pricing-exact-match-01",
      "objective": "Match the exact card before comparing price",
      "question": "Which sale is the closest comparable?",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": "...",
      "rationale": "Explains why and why alternatives fail.",
      "hint": "Check year, set, card number, parallel, grade, and language.",
      "source_ids": ["src-ebay-policy-2027-01"]
    }
  ]
}
```

Quiz standard:

- 5–8 questions for a normal lesson, 8–12 for a path assessment; never one-question “mastery.”
- At least 70% application/scenario questions; no trivia-only certification.
- Four plausible choices where multiple choice is used; no “all of the above.”
- Explain every answer after submission.
- Default pass 80%; retries allowed; keep best and latest result separately.
- Persist `quiz_id`, version, score, pass, timestamp, and attempt count for signed-in users; preserve guest privacy.
- Completion requires a pass only when the lesson promises assessed mastery. Reading-only references use a meaningful end-of-article action, not open-on-load completion.
- Re-review questions whenever their source article changes materially.

## 8. Denick editorial workflow

### 8.1 Roles

| Role | Responsibility |
|---|---|
| Managing editor | Calendar, assignment, duplicate prevention, final publish decision |
| Author | Draft, claim ledger, source capture, corrections |
| Fact checker | Every factual/numeric/current claim; exact-card and example verification |
| Domain reviewer | Sports/TCG/grading/storage expertise as applicable |
| Tax/legal reviewer | Qualified professional review for specialist-risk pieces; CardSparky still gives no individualized advice |
| SEO/accessibility editor | Intent, title/meta, headings, links, alt text, reading clarity, structured-data fields |
| Product QA | CMS preview, widgets, quiz, canonical, sitemap, progress, mobile/a11y smoke test |

One person may hold multiple roles on low-risk evergreen content, but the author cannot be the only approver of tax/legal or market-performance content.

### 8.2 State flow

`Idea → scored backlog → brief → draft → fact-check → domain/risk review → SEO/a11y → preview → scheduled → published → post-publish QA → monitored → refresh due → refreshed or archived/redirected`

**Brief gate:** search intent, user problem, taxonomy, level, format, non-goals, sources, competing/duplicate CardSparky content, tool/quiz need, conversion, risk, reviewer, review interval.

**Prepublish gate:**

- Slug is unique and either matches a registry key or the product supports CMS-only discovery.
- No unsupported rate, fee, price, release date, license, population, return, grading, tax, legal, safety, or superlative claim.
- Claim ledger has primary URL, access date, geography, and effective date when available.
- Facts and opinions are labeled; examples are sourced or plainly fictional.
- No individualized legal/tax/investment recommendation.
- Affiliate/sponsor conflicts are visible.
- Article metadata, canonical, byline/reviewer, review date, quiz, and next step render in preview.
- All tool/widget keys exist for CardSparky; current valid keys are only the three in `src/components/LearnHub/sportsWidgets.js:9-13`.
- Static preview contains the same core body and metadata as runtime.

### 8.3 Publish mechanics and current constraints

1. Publish in Denick to site 1.
2. Confirm the public hub response includes the slug and the article endpoint returns body/metadata.
3. If the slug is a local registry key, confirm the SPA switches from React fallback to CMS body.
4. Trigger a production build; static pages are build-time artifacts, so CMS publish alone does not refresh `/learn/<slug>/`.
5. Compare article count before/after. Abort or retain last-good artifacts if the new manifest unexpectedly drops to zero.
6. Validate canonical, robots, rendered body, Article schema, sitemap `lastmod`, quiz, widget/tool, progress, and internal links.
7. Submit/monitor the single sitemap and inspect representative URLs.
8. Review analytics after 7 and 30 days; record zero-result searches and corrections.

**Required product work before CMS becomes authoritative:** CMS-only slug discovery in the SPA, one canonical routing model, CMS paths consumed by CardSparky, proposed metadata fields rendered, authenticated progress fixed, and a rebuild/webhook or scheduled publish pipeline. These are recommendations only; task #2841 made no code or database changes.

### 8.4 Migration sequence

- **Wave 0, safety:** remove/hold critical stale-risk pages and add visible reviewed dates/disclaimers.
- **Wave 1, canonical foundations:** migrate start collecting, grading, pricing/data, safety, storage, and selling foundations.
- **Wave 2, verticals:** sports ecosystem pages and five TCG hubs.
- **Wave 3, specialist:** non-sports, provenance, expert data methods, creator curriculum.
- Keep the React component fallback until a CMS article passes preview and static QA. After a stable period, archive duplicate bodies rather than maintaining both indefinitely.

## 9. Source and claims standard

### 9.1 Hierarchy

1. **Primary/controlling:** manufacturer/publisher product database and rules; grader standard/cert database; marketplace fee/policy; carrier service guide; IRS/state revenue/customs/consumer-protection agency; statute/regulation/court only with legal reviewer.
2. **Primary market evidence:** completed transaction record or auction-house result with exact item, date, price treatment, and terms. A sold record is evidence of that transaction, not universal value.
3. **High-quality secondary:** named trade reporting, recognized catalogs, conservation institutions, or specialist books. Use for context and triangulation, not to override controlling policy.
4. **Community/social:** leads and lived experience only. Verify material claims elsewhere and label anecdotes.

### 9.2 Claim ledger

For every volatile or consequential claim, store:

`claim_id | exact claim | article/section | source publisher/title/URL | primary/secondary | quoted evidence | accessed_at | effective_at | geography | reviewer | next_review_at`

Rules:

- Primary source required for fee, policy, release date, checklist, odds, official rarity, grading criterion, tax threshold, carrier service, and legal requirement.
- Two independent transaction sources or a disclosed sample for market summaries. Report method, sample size, window, exclusions, currency, and uncertainty.
- Never infer print run from population report, listing count, or a serial number alone.
- Never describe a card as an “investment,” “safe,” “stable,” “guaranteed,” “strong buy,” or expected to return a percentage.
- “Best,” “largest,” “most recognized,” “iconic,” and similar claims need a defined measure and source or should be removed.
- Deep-link to the exact policy/page, not a domain home page.
- Capture access date in displayed sources and retain an internal snapshot/quote where policy permits.
- If no reliable source exists, state uncertainty or omit the claim.

### 9.3 Review cadence

| Content | Cadence | Trigger |
|---|---|---|
| Marketplace fees/policies, carrier prices/services, release dates | Monthly | Platform notice, failed link, reader correction |
| Tax/legal/compliance | Before each US filing season and at least quarterly | Law/agency update; qualified reviewer required |
| Grading standards, fees, labels, submission services | Quarterly | Grader announcement or label/service change |
| Scam/safety | Quarterly | New pattern, platform/carrier/FTC alert |
| Product/licensing/checklist/rarity | Per release plus quarterly roll-up | Manufacturer checklist/news |
| Pricing examples/data methods | Methods semiannual; examples timestamped and not called current after 30 days | Source/data drift |
| Storage/insurance questions | Semiannual | Carrier/insurer/conservation guidance change |
| Beginner foundations/glossary | Annual | Taxonomy/product terminology change |
| Hobby news | 2–3 review sessions weekly | Existing process at `docs/HOBBY_NEWS_PROCESS.md:37-55` |

Display `Last reviewed`, not merely `Last updated`. When the review SLA expires, mark the page “Review due,” suppress volatile callouts, or archive/redirect it.

## 10. Priority model and backlog

Scores below are **editorial hypotheses**, not measured search demand. Validate them with Search Console, Learn search logs, product events, support questions, and a documented keyword source. Score each 1–5:

- **D: demand**, 45%: expected audience/search/support need.
- **U: user value**, 40%: prevents loss/confusion or completes a common job.
- **R: responsible revenue potential**, 15%: product activation, retention, or disclosed commercial fit without distorting advice.
- **Priority score:** `0.45D + 0.40U + 0.15R`.

| Rank | Initiative | D | U | R | Score | Why/next action |
|---:|---|---:|---:|---:|---:|---|
| 1 | Pricing & comps pillar + worksheet | 5 | 5 | 5 | 5.00 | Core job; rewrite examples and methods first |
| 2 | Responsible selling + net proceeds tool | 5 | 5 | 5 | 5.00 | High task and product fit; source every fee |
| 3 | Grading/authentication pillar | 5 | 5 | 4 | 4.85 | High demand and loss prevention |
| 4 | Start Collecting canonical pillar/path | 5 | 5 | 4 | 4.85 | Consolidates largest duplication family |
| 5 | Pokémon collecting hub | 5 | 5 | 4 | 4.85 | Major missing vertical; broad acquisition |
| 6 | Scam/counterfeit transaction safety | 4 | 5 | 2 | 4.10 | High harm prevention; low commercial bias |
| 7 | US records/tax questions rewrite | 4 | 5 | 2 | 4.10 | Critical trust fix; specialist review required |
| 8 | Sports ecosystem + licensing refresh | 4 | 4 | 4 | 4.00 | Existing audience and stale current page |
| 9 | Lorcana/One Piece starter hubs | 4 | 4 | 4 | 4.00 | Missing game-specific coverage; validate demand separately |
| 10 | Collection storage/disaster/insurance questions | 4 | 4 | 3 | 3.85 | Stewardship and retention |
| 11 | Magic collecting hub | 4 | 4 | 3 | 3.85 | Deep evergreen opportunity |
| 12 | Rarity/inserts/parallels pillar | 4 | 4 | 3 | 3.85 | Cross-vertical identification need |
| 13 | Content creator path | 3 | 4 | 4 | 3.70 | New persona and responsible monetization |
| 14 | Yu-Gi-Oh! collecting hub | 3 | 4 | 3 | 3.40 | Important gap; demand validation needed |
| 15 | Non-sports pillar | 2 | 3 | 2 | 2.40 | Valuable breadth, lower initial demand assumption |

**P0 blockers before P1 publication:** critical-content safety cleanup, canonical/sitemap decision, Denick slug/discovery rule, progress auth/semantics, and source/review metadata. These are not scored because they are release gates.

## 11. 12-month US-first editorial calendar, January–December 2027

Capacity assumption: **four core deliverables per month**: two major articles/pillars, one tool/checklist/reference, and one quiz/path package. Each month also includes one refresh block. This yields **48 planned deliverables** plus refreshes. Do not ship volume at the expense of the source gate.

| Month/theme | Article/pillar 1 | Article/pillar 2 | Tool/reference | Quiz/path and refresh | Global note |
|---|---|---|---|---|---|
| **Jan — Trust reset & foundations** | Start Collecting: goals, budget, exact-card ID | Singles vs packs/products, with odds caveats | Collection charter + first-30-days checklist | New Collector path/fundamentals quiz; remove or hold unsupported Expert Content | Use neutral universal basics; region-label retailer/product examples |
| **Feb — Price and data literacy** | How to build an exact comp set | Outliers, sample size, shipping, condition, liquidity, uncertainty | Comp worksheet + transparent range calculator | Price & Data path/8-item quiz; replace fabricated price examples | Add currency/date fields; explain VAT/GST and exchange-rate exclusion without advice |
| **Mar — Grading & authentication** | Condition factors and company-specific scales | Altered cards, cert/slab checks, autograph authentication | Grade-or-not cost estimator using user-entered current fees | Grading path/10-item scenario quiz; consolidate duplicate grading bodies | Include sport/TCG and regional grader differences; no universal scale |
| **Apr — Baseball and sports launch** | Baseball collecting ecosystem and eras | Rookies/prospects, inserts, parallels, variations | Exact sports-card identifier + checklist-reading reference | Sports path module/quiz; refresh official product/license sources | Note Japanese/Latin American/regional issues and international shipping |
| **May — Multi-sport depth** | Basketball + football ecosystem hub pair | Hockey + soccer + racing/other-sport map | Sport/product comparison framework without price promises | Sports branch quizzes; refresh release calendar and product guide | Soccer stickers/cards and multilingual/regional releases need dedicated labels |
| **Jun — Pokémon** | Pokémon card/set/rarity identification | Eras, promos, language/region, sealed, counterfeit basics | Pokémon identifier/reference using official database links | Pokémon branch quiz; review marketplace condition sources | Separate US English, Japanese, and other regional products; use official regional pages |
| **Jul — Magic** | Magic set codes, editions, collector numbers, treatments | Reprints, condition, promos, sealed, authentication | Printing/edition identification checklist | Magic branch quiz; refresh TCG fee/policy sources | Link to current official rules/legality by region; do not restate stale rules |
| **Aug — Yu-Gi-Oh! and other TCGs** | Yu-Gi-Oh! set codes, editions, rarities, regions | Other active and legacy TCG collector map | TCG cross-game anatomy/condition reference | Yu-Gi-Oh!/other-TCG quiz; glossary expansion | Identify North American vs EU/OCG/other print context explicitly |
| **Sep — Lorcana and One Piece** | Lorcana collector starter/rarity/promo guide | One Piece collector starter/parallel/promo guide | Regional product/checklist verification checklist | Two short branch quizzes; review all official release links | Dates/products can differ by region; show region and access date beside claims |
| **Oct — Non-sports, fakes, and scams** | Non-sports cards: entertainment, historical, sketch, autograph, relic | Transaction scams, fake cards/slabs, manipulated photos, account takeover | Evidence-preservation/reporting checklist | Safety path/quiz; quarterly counterfeit and fraud-source refresh | Provide US reporting first, then links by country; do not promise recovery |
| **Nov — Selling and content creation** | Responsible listings: photos, disclosure, returns, customer service | Card content creation: sourcing, rights, disclosure, moderation | Net proceeds estimator + creator disclosure checklist | Responsible Seller/Creator quizzes; monthly venue-fee refresh | Cross-border selling needs customs, returns, currency, and consumer-law caveats |
| **Dec — Stewardship and records** | Storage, inventory, disaster recovery, insurer questions | US recordkeeping/1099-K explainer, professionally reviewed | Home inventory/export checklist; no tax-liability calculator | Steward path + annual knowledge review; archive/redirect stale 2027 updates | Add Canada/EU/UK/APAC resource links only after local review; never transpose US tax rules |

### Always-on lanes

- **Weekly:** curate Hobby News from primary manufacturer feeds first; deduplicate; label source and region.
- **Monthly:** marketplace/carrier fees, release links, zero-result search report, broken links, due-review queue.
- **Quarterly:** grader standards, scams, tax/legal, structured-data and sitemap checks, quiz item quality.
- **Event-driven:** official licensing/product/checklist changes, major platform policy changes, security/fraud alerts, corrections.

## 12. Measurement plan

### Discovery and usefulness

- Organic entrances by canonical cluster and non-brand query.
- Learn landing → article click-through.
- Search success rate, reformulation rate, and zero-result queries.
- Article helpful/not-helpful with optional reason, not fabricated static percentages.
- Checklist/tool completion and next-step click.

### Learning

- Started/completed by atomic lesson slug and version.
- Quiz first-attempt pass, retry improvement, item difficulty, and distractor selection.
- Path completion and 7/30-day return.
- Exclude utility pages, news, newsletter, release calendar, achievements, and the matrix from lesson completion.

### Trust and quality

- Percentage with named owner, reviewer, primary source, last/next review, and region.
- Refresh SLA compliance and broken-source rate.
- Corrections per 1,000 views and median correction time.
- Static/runtime parity and sitemap/article count drift.
- Unsupported-claim lint failures caught before publish.

### Responsible revenue

- Product activation after education: add first card, use cert verify, save comp worksheet, open eBay Manager.
- Retention after path completion.
- Affiliate clicks only with clear disclosure and no ranking bias.
- Never optimize on trading volume, speculative purchase, or claimed return.

## 13. Delivery sequence and acceptance criteria

### First 30 days

- Freeze unsupported expert/investment content.
- Build claim ledger for every current volatile page.
- Choose canonical hostname/URL/sitemap and document redirects.
- Define Denick required metadata and current slug compatibility rule.
- Rewrite tax page as recordkeeping/questions, with qualified review.
- Test and repair authenticated progress; define true lesson completion.

### Days 31–90

- Publish canonical Start, Pricing/Data, Grading/Auth, Safety, and Storage pillars.
- Consolidate duplicate React/CMS bodies.
- Launch one quiz engine with rationale and versioned attempts.
- Add CMS-only discovery or keep all CMS slugs explicitly registered.
- Add static build count guard and article-modified `lastmod`.

### Months 4–12

- Execute the sports and TCG vertical calendar.
- Add non-sports and creator paths.
- Expand controlled glossary and synonyms.
- Use first-party demand data to re-score backlog quarterly.

**Program acceptance criteria:**

- 100% published articles have content type, level, pillar, region, owner, reviewer, source list, last reviewed, next review, and canonical URL.
- 100% volatile/consequential claims have primary-source records.
- 0 published expected-return, “strong buy,” guaranteed-profit, or individualized legal/tax recommendations.
- One canonical URL and one sitemap entry per indexable item.
- Static page count equals published manifest count; unexpected zero fails or retains last-good output.
- Search covers CMS body/metadata plus intentional tools and reports zero-result queries.
- Progress requests authenticate; guest merge is tested; completion measures atomic lessons.
- Normal lesson quizzes have 5–8 reviewed questions with rationales.
- Accessibility, mobile, links, canonical, JSON-LD, and quiz/tool smoke checks pass before publish.

## 14. Primary web source register

All URLs below were accessed **2026-12-31**. They are starting points, not permission to copy, and each claim still needs the exact applicable page, region, and effective date.

| Topic | Primary URL | Use |
|---|---|---|
| Current CardSparky Denick Learn manifest | `https://denick.com/api/content/learn/1` | Published article/path count and slugs |
| IRS Form 1099-K | `https://www.irs.gov/businesses/understanding-your-form-1099-k` | Current federal information-form threshold/context |
| IRS estimated taxes | `https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes` | Current federal overview; do not individualize |
| IRS hobby income overview | `https://www.irs.gov/newsroom/tips-for-taxpayers-who-make-money-from-a-hobby` | General hobby/business factors; page itself is dated, so verify current law |
| IRS gig/online selling | `https://www.irs.gov/businesses/small-businesses-self-employed/manage-taxes-for-your-gig-work` | Federal record/income overview |
| USPS insurance/services | `https://www.usps.com/ship/insurance-extra-services.htm` | Current service, limit, price, signature, and claim links |
| USPIS counterfeit postage | `https://www.uspis.gov/news/scam-article/counterfeit-stamps` | Shipping scam warning/reporting |
| FTC fraud reporting | `https://reportfraud.ftc.gov/` | US consumer fraud reporting |
| CBP internet purchases | `https://www.cbp.gov/trade/basic-import-export/internet-purchases` | US import questions and declarations |
| CGC grading scale | `https://www.cgccards.com/card-grading/grading-scale/` | Company-specific current grading criteria |
| TCGplayer fees | `https://help.tcgplayer.com/hc/en-us/articles/201357836-TCGplayer-Fees` | Current seller-program fee structure |
| Pokémon TCG | `https://www.pokemon.com/us/pokemon-tcg` | Official US product/news entry point |
| Magic products | `https://magic.wizards.com/en/products` | Official product/release entry point |
| Yu-Gi-Oh! products | `https://www.yugioh-card.com/en/products/` | Official North American product taxonomy |
| Disney Lorcana products | `https://disneylorcana.com/en-US/product/` | Official US product entry point |
| One Piece products | `https://en.onepiece-cardgame.com/products/` | Official English product/release entry point |
| Google canonical guidance | `https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls` | Canonical/redirect/sitemap consistency |
| Google sitemap guidance | `https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap` | Canonical URLs and accurate `lastmod` |
| Google Article structured data | `https://developers.google.com/search/docs/appearance/structured-data/article` | Article fields and validation workflow |

## 15. Known blockers and decisions needed

1. **Denick is empty for site 1.** No current CMS article or path can be inventoried beyond the API shape and CardSparky client integration.
2. **CMS-only discovery is missing.** Editorial cannot safely create arbitrary new slugs without registry or routing work.
3. **Static refresh requires a build.** A CMS publish does not itself regenerate static HTML/sitemap; no publish webhook was found in this repository.
4. **Canonical strategy is undecided.** Query and clean URLs, `www` and non-`www`, and two sitemap families conflict.
5. **Progress sync appears unauthenticated.** Verification in a running authenticated environment is required; code paths currently omit the Bearer header.
6. **No first-party demand dataset was supplied.** Priority demand scores are hypotheses and must be recalibrated.
7. **Qualified tax/legal review is not identified.** High-risk pages should remain held until an accountable specialist reviews them.
8. **No Learn-specific automated tests were found.** A content manifest, renderer, quiz, progress, canonical, sitemap, and static parity test suite is a prerequisite for scaling publication.

These blockers do not prevent editorial briefing and source collection. They do prevent calling the current Denick/SEO/progress system production-ready for a large publishing cadence.
