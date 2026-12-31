# CardSparky Task #2839 — Collector Intelligence Center

**Design review for task #2839**  
**Date:** December 31, 2026  
**Scope:** Read-only review of CardSparky and Denick; proposed design only  
**Audience:** Eric, CardSparky/Denick administrators, engineering, content operations

## 1. Decision summary

Build the **Collector Intelligence Center (CIC) in Denick**, not as another CardSparky-local admin area. Denick already owns the cross-site content administration, source ingestion, Learn Hub CMS, site registry, authentication, activity logging, and Project Tracker. CardSparky should consume only reviewed, published outputs through Denick's public content APIs.

The CIC should add a source-and-evidence layer in front of the existing Denick publishing layer:

```text
Official sources / approved feeds / manual URLs / community leads
                              |
                              v
Source registry -> Fetch runs -> Trusted-source inbox -> Triage / taxonomy
                                                      |
                              +-----------------------+------------------+
                              |                       |                  |
                              v                       v                  v
                         Watchlists              Gap queue        Daily/weekly brief
                              |                       |                  |
                              +-----------------------+------------------+
                                                      |
                                           Human review and approval
                                                      |
                              +-----------------------+------------------+
                              |                                          |
                              v                                          v
                  Denick News / Articles / Learn Hub          Internal Eric brief/alerts
                              |
                              v
                    CardSparky public surfaces
```

Key constraints:

1. **Human approval remains mandatory.** Automation may ingest, cluster, classify, suggest summaries, and draft citations. It must not publish.
2. **Every substantive brief claim requires a source citation.** A URL alone is not enough; store publisher, source record, publication time, retrieval time, rights profile, and content hash.
3. **Community content is a lead, not evidence.** Forum posts can open a verification task but cannot support a published factual claim without an approved source.
4. **Do not reuse customer price alerts for administrator intelligence.** The domains, permissions, delivery policy, and audit needs differ.
5. **Preserve the current CardSparky/Denick integration.** Extend Denick's public content model and Learn Hub publish flow; do not create a second CMS.

## 2. Review method and citation convention

This review inspected executable routes, frontend consumers, inline table creation, migrations, and operating documentation. It did not query a live database, inspect production data, call authenticated production APIs, modify code, update the tracker, or deploy.

Citations use:

- `CS` = `/Users/endimac/cardsparky`
- `DN` = `/Users/endimac/denick`

A citation such as `[CS server.js:295-304]` identifies the actual repository file and line range reviewed on December 31, 2026. Existing comments and documents are treated as implementation evidence only when the executable code supports them.

## 3. Current-state findings

### 3.1 Ownership and system boundaries

CardSparky already identifies Denick as its central content hub, derives `CONTENT` and Learn Hub URLs from `VITE_DENICK_API_URL`, and uses Denick site ID `1` `[CS src/config/api.js:4-19]`. CardSparky's local navigation intentionally treats Research as its sole internal admin area; stale local `admin`, `settings`, and API tabs are removed because site administration moved to Denick `[CS src/context/AuthContext.jsx:180-195]`.

Denick mounts Project Tracker, content management, and Learn Hub routes under `/api` `[DN server.js:264-280]`. Its global guard leaves only public site content and public Learn Hub `GET` paths unauthenticated, while all other CIC-adjacent routes require authentication `[DN server.js:152-181]`.

**Implication:** Denick is the correct system of record for CIC administration. CardSparky should receive published content, deep links, and optional read-only internal status, not own source credentials, ingestion jobs, or editorial state.

### 3.2 Learn Hub and CMS integration

The integration is already suitable for CIC publishing:

- CardSparky asks Denick for the site's published Learn Hub slugs and fails soft when Denick is unavailable `[CS src/components/LearnHub/cmsLearn.js:5-17]`.
- The shared data layer calls `/api/content/learn/:siteId`, caches for 10 minutes, uses stale-while-revalidate, and falls back to last-good content `[CS src/learnhub-render/learnData.js:1-45]`.
- The Learn Hub shell renders a Denick CMS article when its slug is published; otherwise it keeps the existing React component `[CS src/components/LearnHub/LearnHubShell.jsx:82-107]`.
- Denick's article schema supports `draft`, `review`, `published`, and `archived`, scheduled publication, soft deletion, per-site publish flags, and per-site variants `[DN routes/learnHub.js:30-78]`.
- Denick snapshots article versions with author, timestamp, status, and note `[DN routes/learnHub.js:162-178]` and exposes restore operations `[DN routes/learnHub.js:423-448]`.
- Public Learn Hub list and article APIs return only globally published, due, site-enabled records and resolve site variants `[DN routes/learnHub.js:212-296]`.

The CardSparky registry already includes `release-calendar` under Releases and `hobby-news` under Reference `[CS src/components/LearnHub/learnRegistry.js:57-65,90-92,164-169]`.

**Gap:** Learn Hub articles can publish CIC outputs, but the article schema has no first-class citation, claim, license, or source-revision relationship. Citations embedded only in Markdown would be hard to validate and audit.

### 3.3 News/content hooks and APIs

A working news pipeline already exists:

- Denick's `news` table is site-scoped and supports `draft`, `pending`, `published`, and `dismissed`, plus soft deletion and source URL fields `[DN routes/contentManagement.js:14-37]`.
- Its current seeds are Google News searches for Topps, Panini, Upper Deck, Bowman, Leaf, Fanatics, and Donruss, plus a direct Cardboard Connection feed `[DN routes/newsRss.js:7-19]`.
- Feed parsing strips markup, clamps inserted values, deduplicates by site and URL, isolates per-item errors, and always inserts fetched records as `pending` `[DN routes/newsRss.js:41-50,75-108,111-156]`.
- The feed registry currently stores only site, name, URL, enabled state, and last fetch time `[DN routes/newsRss.js:21-39]`.
- The Denick UI separates pending, published, dismissed, and all items and provides explicit Publish and Dismiss actions `[DN src/pages/content/NewsManager.jsx:10-16,77-152]`.
- The public endpoint exposes only published, non-deleted news, caps it at 30, allows cross-origin reads, and caches for 60 seconds `[DN routes/contentManagement.js:113-190]`.
- CardSparky consumes the endpoint into announcements, tips, news, and affiliate cards `[CS src/hooks/useSiteContent.js:4-33]`. The same news drives Home and the Learn Hub Hobby News page `[CS src/pages/HomePage.jsx:520-543,703-729; CS src/components/LearnHub/HobbyNewsGuide.jsx:3-9,48-99]`.
- Denick also has public published-article list/detail routes for site-scoped Markdown articles `[DN routes/contentManagement.js:192-231]`.

**Gaps:** `manufacturer_feeds` is not a trusted source registry. It lacks publisher identity, source tier, ingestion terms, rights mode, expected cadence, credentials reference, health state, topic coverage, region, and ownership. `news` lacks canonical URL hash, retrieval time, content hash, citation snapshots, taxonomy, corroboration, and correction history. Google News queries are discovery sources, not primary evidence.

### 3.4 Research/admin and current catalog taxonomy

CardSparky's Research area is an admin catalog workbench rather than an intelligence desk:

- The shared taxonomy covers major sports and explicitly includes Gaming, Magic, Pokemon, Non-Sports, Yu-Gi-Oh, and Funko across 23 database/table mappings `[CS src/config/sports.js:1-30]`.
- Research is hidden from non-admin users in navigation `[CS src/context/AuthContext.jsx:44-55,70-84,126-139]`.
- A server-wide matcher requires an admin token for all Research operations while excluding customer Set Explorer `[CS server.js:295-304]`.
- Research contains set finder/editor, cards-in-set, price-guide import, year summary, card-list, and bulk update workflows `[CS src/pages/research/SportPage.jsx:16-35,115-133]`.
- Set Finder stores and edits set identity, source link, TCDB-complete flag, and release date, and supports CSV upsert `[CS src/pages/research/SetFinder.jsx:48-56,593-611,639-692]`.
- Batch updates allow only operation-specific catalog columns and run in a transaction `[CS server.js:560-624]`; full imports dynamically validate against actual table columns and cap requests at 2,000 rows `[CS server.js:652-755]`.
- Set Catalog Sync uses SportsCardsPro/PriceCharting and leaves Cloudflare-gated Beckett/TCDB verification manual `[CS src/pages/research/SetCatalogSync.jsx:8-10,58-59]`.

**Implication:** CIC taxonomy should align with `src/config/sports.js`, but it must not write catalog rows directly in early phases. A reviewed intelligence item can open a prefilled Research deep link or knowledge gap. Any eventual catalog mutation must go through existing admin APIs and a separate confirmation.

### 3.5 Release calendars

Three different concepts currently share the word “release”:

1. **Collector product release calendar.** CardSparky has an `IndCards.release_calendar` table with sport, product, manufacturer, date, and notes; reads are public and creation is admin-only `[CS server.js:5799-5843]`. Its Learn Hub page supports sport filtering and table/month views `[CS src/pages/ReleaseCalendarPage.jsx:1-49,52-93]`. There is no update or delete route in this implementation.
2. **Catalog “new and recent sets.”** Home derives up to 12 rows from years already present in `CardValue`; this is a recent-catalog view, not an upcoming release schedule `[CS server.js:4454-4501; CS src/pages/HomePage.jsx:282-325]`.
3. **Software releases.** CardSparky and Denick Project Tracker both have project release tables/routes. For example, CardSparky's local route stores project version, release date, and status `[CS server.js:3418-3435,3501-3542]`. These must not be reused for collector product dates.

**Gap:** Product release records have no source citation, date-change history, confidence, region, preorder date, checklist date, product URL, or last verification timestamp. CIC should make release dates a cited event type, then project approved events into the existing public release calendar.

### 3.6 Alerts and notification surfaces

CardSparky already has customer price notifications:

- The header bell shows Wishlist alerts and armed target-price watch items `[CS src/components/shell/Shell.jsx:55-105]`.
- The Notifications page presents Wishlist hits and a weekly collection digest preview; email delivery is explicitly not configured `[CS src/pages/NotificationsPage.jsx:14-32,67-100]`.
- A separate legacy `CardAlerts` service detects price percentage changes and creates a price-alert table `[CS src/services/alertService.js:8-52,160-185]`.

The legacy endpoint appears unsuitable for extension: it calls `getCardAlerts` with an owner even though that function queries `CardID`, and dismissal updates by alert ID without owner scoping `[CS server.js:2667-2714; CS src/services/alertService.js:72-88,112-127]`.

**Decision:** Build `ci_alerts` and `ci_deliveries` in Denick. Do not overload Wishlist notifications or `CardAlerts`. A later CardSparky admin-only panel may consume the Denick alert API, but Eric's first surface should be Denick.

### 3.7 Community/forum

The native forum is implemented and signed-in only `[CS server.js:5451-5455]`. It has categories, threads, posts, likes, and flags with soft content status fields `[CS routes/community-forum.js:16-70]`. Any signed-in user can flag a thread/post; only admins can list open flags or remove, restore, lock, unlock, pin, and unpin `[CS routes/community-forum.js:254-307]`.

Forum information can identify emerging questions, scams, errors, and desired guides. It cannot be treated as trusted evidence. The governing policy is still explicitly a draft and says counsel review, a designated abuse contact, acceptance tracking, and moderation coverage are prerequisites to public launch `[CS COMMUNITY_GUIDELINES.md:1-5,38-65]`.

**Decision:** Phase 4 may add an opt-in “Send to Intelligence Leads” moderation action that stores the thread/post ID, category, and a short moderator note. Do not copy private user data or entire posts into briefs. A lead must be verified against a Tier A/B source.

### 3.8 Tracker and Idea Bucket

Denick's Idea Bucket is a useful handoff, not a replacement for the knowledge-gap queue:

- It is site-scoped and stores text, navigation context, lifecycle, asked time, impact, and effort `[DN routes/projectTracker.js:13-34]`.
- Authenticated routes list, add, score, edit, mark asked, and remove ideas `[DN routes/projectTracker.js:1038-1153]`.
- Its statuses are `New`, `Considering`, `Planned`, `Declined`, and `Asked` `[DN routes/projectTracker.js:1096-1109]`.

A knowledge gap asks “what evidence or explanation is missing?” An Idea Bucket item asks “what product or engineering work might we create?” CIC should offer an explicit **Create Idea Bucket item** action only when a gap reveals a product/content capability request. Store the resulting Idea Bucket ID on the gap; never auto-create tracker work.

### 3.9 Existing content calendar and observability

Denick contains a generic content calendar schema for planned/scheduled/published content plus repurposing and industry-event tables `[DN migrations/create-content-calendar-tables.sql:1-72]`. The route uses a separate database named `denick` and implements generic CRUD `[DN routes/contentCalendar.js:14-24,27-61,90-195]`. The current Denick content routes shown in the app include News, Articles, Learn Hub, and Learn Health but no visible content-calendar page `[DN src/App.jsx:113-122]`.

CardSparky has Prometheus configuration and alert rules aimed primarily at eBay/infrastructure metrics `[CS monitoring/prometheus.yml:21-40; CS monitoring/alert_rules.yml:4-35,104-160]`. CIC needs domain-specific metrics and run records rather than relying on console output.

### 3.10 Current schema and route map

This is the current integration surface to preserve or deliberately supersede:

| System | Current schema | Current route(s) | Access and CIC disposition |
|---|---|---|---|
| Denick content | `news`, `manufacturer_feeds`, `articles` | `GET /api/content/public/:siteId`; article list/detail; authenticated `/api/news`, `/api/news/feeds`, `/api/news/fetch`, and news CRUD | Public routes expose published content only; keep as publication targets, not the raw CIC evidence store `[DN routes/contentManagement.js:113-231,589-687,698-800]` |
| Denick Learn Hub | `learn_articles`, `learn_article_sites`, `learn_paths`, `learn_path_sites`, `learn_article_versions` | Public `/api/content/learn/:siteId[/articles|paths]`; authenticated `/api/learn/articles`, version, site-flag, path, lint, media, drift, and health routes | Reuse editorial and per-site publication; add citation relationships outside the CMS tables `[DN routes/learnHub.js:30-103,162-178,221-332,387-490,642-846]` |
| Denick Tracker | `idea_bucket_items`, `projects`, `works`, `releases`, `tasks`, `comments` | `/api/pt/idea-bucket` list/add/update/score/mark-asked/delete plus project/task routes | Explicit gap-to-idea handoff only `[DN routes/projectTracker.js:13-63,82-192,320-426,1038-1153]` |
| Denick calendar | `content_calendar`, `content_repurposing`, `seasonal_content_plan`, `industry_events` | `/api/content-calendar` CRUD and repurposing routes | Optional downstream scheduling integration; not evidence storage `[DN migrations/create-content-calendar-tables.sql:1-72; DN routes/contentCalendar.js:27-61,90-195]` |
| CardSparky Research | Per-domain set tables from `src/config/sports.js`; fields include set identity, source link, TCDB flag, catalog status, release date, and completion fields | Admin `/api/:db/{summary,setfinder,seteditor,setcards,yearsummary,cardlist,research,bulkprogress}/:table`; Set Catalog Sync/import mounts | Preserve as an admin-confirmed downstream catalog workflow `[CS server.js:295-304,560-624,819-918,5457-5460; CS src/config/sports.js:1-41]` |
| CardSparky collector releases | `release_calendar` | Public `GET /api/release-calendar`; admin `POST /api/release-calendar` | Keep as a compact public projection; add update/delete/history through CIC before automated handoff `[CS server.js:5799-5843]` |
| CardSparky recent catalog | Existing `CardValue` rows | Public `GET /api/public/releases` | Keep separate; it reports catalog rows already present, not future products `[CS server.js:4454-4501]` |
| CardSparky alerts | `CardAlerts`, Wishlist notification tables | Authenticated `/api/mycards/alerts`; Wishlist notification routes | Keep customer price alerts separate from administrator intelligence `[CS server.js:2667-2714; CS src/services/alertService.js:160-185; CS routes/wishlist.js:169-222]` |
| CardSparky forum | `forum_categories`, `forum_threads`, `forum_posts`, `forum_likes`, `forum_flags` | Authenticated `/api/community-forum/*`, including admin moderation | Optional Tier C lead source after policy readiness; never direct evidence `[CS routes/community-forum.js:16-70,128-307; CS server.js:5451-5455]` |

No Prisma or ORM schema is authoritative in these paths; current table definitions are spread across route-time DDL, migrations, and the existing per-domain databases. CIC should consolidate its own schema in reviewed migrations while integrating with these routes through stable service boundaries.

## 4. Capability disposition

| Capability | Reuse | Extend | Keep separate / retire |
|---|---|---|---|
| Denick authentication, CSRF, site context | Yes | Add CIC permissions | — |
| `manufacturer_feeds` and RSS parser | Parser pattern only | Migrate/wrap feeds in source registry | Do not treat Google News feeds as Tier A |
| Denick `news` review/publish | Yes | Add publication links and citations | Do not make `news` the raw inbox |
| Denick Learn Hub CMS | Yes | Add citation-backed draft creation | — |
| CardSparky Research | Yes, as deep-link target | Later reviewed handoff | No direct CIC writes in MVP |
| `release_calendar` | Yes, as public projection | Add provenance/history via CIC | Do not use Project Tracker releases |
| Wishlist/price alerts | UI pattern only | — | Keep separate from CIC alerts |
| Forum | Lead source only | Add moderator handoff in Phase 4 | Never use as sole evidence |
| Idea Bucket | Explicit downstream handoff | Store linked gap ID | Do not use as the gap queue |
| Generic Denick content calendar | Optional publishing schedule | Connect through publication IDs later | Do not use as evidence/source store |

## 5. Proposed information model and taxonomy

### 5.1 Required top-level domains

Use stable slugs; display labels can change.

| Dimension | Initial controlled values |
|---|---|
| `collectible_domain` | `sports_cards`, `pokemon`, `magic`, `yugioh`, `gaming`, `non_sports` |
| `sport` | Derive from CardSparky's current keys, including baseball, basketball, football, soccer, hockey, UFC, wrestling, racing, boxing, cricket, Formula 1, golf, rugby, softball, tennis, and multi/misc sports |
| `game_or_ip` | Pokémon, Magic: The Gathering, Yu-Gi-Oh!, Disney Lorcana, One Piece, Digimon, Star Wars, Marvel, DC, entertainment franchise, video-game franchise; registry-managed, not hard-coded |
| `event_type` | `product_announcement`, `release_date`, `date_change`, `preorder`, `checklist`, `licensing`, `grading_policy`, `marketplace_policy`, `ban_restriction`, `recall_quality`, `counterfeit_fraud`, `tournament`, `business_industry`, `price_market_signal`, `educational` |
| `artifact_type` | `news`, `release`, `checklist`, `policy`, `guide`, `brief`, `alert`, `community_lead` |
| `entity_type` | manufacturer, publisher, licensor, grader, marketplace, distributor, product line, set, athlete/player/character, game, league, event |
| `audience` | collector, seller, flipper, player, store, administrator |
| `region` | ISO country plus `global`; release dates must carry region/time zone when known |
| `confidence` | `confirmed_primary`, `confirmed_secondary`, `corroborated`, `reported`, `unverified`, `conflicted` |

Map the six required domains to CardSparky's current keys instead of inventing parallel labels: `pokemon`, `magic`, `yugioh`, `gaming`, and `nonsports` already exist, while sports domains map to current sport keys `[CS src/config/sports.js:1-30]`.

### 5.2 Source tiers

| Tier | Meaning | May support a published claim? | Examples |
|---|---|---|---|
| A | Primary authority | Yes | Manufacturer/publisher/licensor, grader, marketplace policy/release notes, league/governing body |
| B | Contracted/recognized distributor or established trade publication | Yes, with attribution; corroborate material dates/policies where possible | Authorized distributor calendar, established hobby press |
| C | Community/discovery | No, unless independently verified | CardSparky forum, Reddit, social post, seller post |
| D | Blocked/unknown/rights problem | No | Scraped mirrors, anonymous aggregators, sources that prohibit the intended use |

A confidence value describes the **claim**, while source tier describes the **publisher/source**. A Tier A announcement can still be stale after a later correction.

## 6. Trusted-source registry

### 6.1 Initial registry

The registry should start narrow and reliable. The following are current official source anchors checked on **2026-12-31**. They are source URLs, not blanket permission to scrape or republish.

| Coverage | Official source | Tier | Recommended initial method |
|---|---|---:|---|
| Topps sports/non-sports releases | [Topps Featured Releases](https://www.topps.com/pages/featured-releases) | A | Manual/approved feed or monitored URL; generic fetch returned an access block during review |
| Panini sports/gaming/non-sports | [The Knight's Lance, official Panini America blog](https://blog.paniniamerica.net/) | A | Approved RSS if confirmed, otherwise conditional page fetch |
| Upper Deck sports/gaming/non-sports | [Upper Deck Trading Cards](https://upperdeck.com/category/trading-cards/) | A | Approved feed or conditional page fetch |
| Pokémon | [Official Pokémon News](https://www.pokemon.com/us/pokemon-news) | A | Approved feed/API if available; otherwise monitored URL/manual capture |
| Magic | [Magic announcements](https://magic.wizards.com/en/news/announcements) | A | Conditional page fetch or approved feed |
| Yu-Gi-Oh! | [Official booster product list](https://www.yugioh-card.com/en/products/booster-pack/) | A | Conditional product-page fetch; page exposes release dates |
| Grading policy/service changes | [PSA official articles](https://www.psacard.com/articles) | A | Manual/approved feed; generic fetch returned an access block during review |
| Marketplace/API policy | [eBay Developers updates](https://developer.ebay.com/updates/blog) and [Sell API release notes](https://developer.ebay.com/develop/api/sell/release_notes) | A | Approved API/release-note monitor or manual capture |

Official pages reviewed were current as of the access date. External descriptions in this report are paraphrased. Add BGS, SGC, CGC, Leaf, Fanatics, Bandai game sites, Ravensburger/Lorcana, major leagues, and licensed entertainment publishers only after Eric assigns an owner and the rights/access method is recorded.

### 6.2 Registry fields and controls

Each source needs:

- Identity: display name, legal publisher, canonical domain, source tier, region, language.
- Access: canonical page, feed/API URL, method (`rss`, `atom`, `api`, `page_monitor`, `email_forward`, `manual`), credential secret reference, expected cadence, conditional-fetch support.
- Coverage: domains, sports/games/IPs, event types, keywords, excluded topics.
- Trust: owner, last verification, confidence default, corroboration rule, escalation owner.
- Rights: rights profile, Terms URL, robots checked time, excerpt limit, image policy, body-storage policy, AI-processing permission, retention.
- Operations: enabled state, priority, fetch schedule, request/day cap, cost/month cap, last success, last item, consecutive failures, pause reason.

Source changes require an audit entry. A source cannot be enabled until its rights profile and owner are set.

## 7. Inbox, watchlists, briefs, and gaps

### 7.1 Trusted-source inbox

The inbox is event-centric, not feed-row-centric. Multiple source items about the same product/date/policy should cluster into one candidate event while preserving every source record.

Lifecycle:

```text
new -> triaged -> drafting -> in_review -> approved -> published -> archived
  \-> duplicate
  \-> dismissed
  \-> needs_evidence -> knowledge gap
  \-> rights_hold
```

Each card shows:

- title and event type;
- domain/sport/game/IP/manufacturer/product entities;
- source tier and publisher;
- source-published and CIC-retrieved times;
- release/effective date, old date, and region when applicable;
- confidence and conflict badges;
- matched watchlists;
- rights mode;
- exact citations and source snapshots;
- duplicate cluster and “what changed” diff;
- reviewer, status, and next action.

Bulk actions may classify, assign, dismiss, or request evidence. Bulk publish is prohibited.

### 7.2 Watchlists and alert policy

A watchlist is an administrator-owned saved rule, not a customer card watchlist. Rules can combine:

- domain/sport/game/IP/manufacturer/product;
- event types;
- entities and aliases;
- exact terms and negative terms;
- source tiers;
- region;
- minimum confidence;
- severity routing.

Initial Eric watchlists:

1. **Release-date changes:** all required domains; immediate alert when an official source changes a date within 45 days.
2. **New product/checklist:** daily digest; immediate only for launches within 14 days.
3. **Licensing/business:** Fanatics/Topps, Panini, Upper Deck, leagues, game publishers; immediate when rights affect catalog coverage.
4. **Grading policy:** PSA/BGS/SGC/CGC service, acceptance, pricing, turnaround, counterfeit or card-type restrictions.
5. **Marketplace policy:** eBay and other integrated marketplace policy/API changes.
6. **Safety/fraud:** recalls, widespread defects, counterfeit warnings, compromised products.
7. **Knowledge gaps:** watched category with no successful Tier A source in its expected window.

Alert levels:

- `critical`: effective within 24 hours, security/fraud/recall, or production integration break. Immediate Denick banner plus configured email.
- `high`: official date/policy/licensing change that needs action. Deliver within 15 minutes after ingestion, respecting quiet-hours override policy.
- `normal`: daily brief.
- `low`: weekly roll-up only.

Deduplicate by `(site_id, watchlist_id, event_cluster_key, event_material_version)`, where the cluster key follows one logical event across material versions. Allow acknowledge, assign, snooze, and resolve. Re-alert only for a material change, SLA breach, or snooze expiry.

### 7.3 Cited daily brief

Generate a draft at 06:30 America/New_York and make it ready for review by 07:00.

Sections:

1. **Needs attention today** — no more than five items.
2. **Release-date changes** — old date -> new date, region, source.
3. **New products/checklists** — by sports, Pokémon, Magic, Yu-Gi-Oh!, gaming, non-sports.
4. **Grading/marketplace/licensing** — only changes with practical impact.
5. **Watchlist matches** — deduped.
6. **Conflicts and unknowns** — explicit, never hidden.
7. **Recommended actions** — review release calendar, update catalog, draft Learn content, or no action.

Each item contains `What changed`, `Why Eric should care`, `Confidence`, `Effective/release date`, `Recommended action`, and numbered citations. A brief cannot move to `approved` while any substantive item lacks a valid citation or has `unverified` confidence.

### 7.4 Cited weekly brief

Generate Monday at 06:00 for the previous Monday-Sunday window; target review by 07:15.

Sections:

- executive summary;
- week-over-week release calendar changes;
- category coverage by the six required domains;
- most important product, policy, licensing, grading, and marketplace developments;
- repeated community questions after primary-source verification;
- content opportunities for Denick Articles/Learn Hub;
- unresolved knowledge gaps and aging;
- source health and coverage holes;
- next-week calendar.

The weekly brief may aggregate daily briefs but must reference the underlying item citations, not cite a prior brief as the authority.

### 7.5 Knowledge-gap queue

Create a gap when:

- a watched claim has no Tier A/B evidence;
- two trusted sources conflict;
- a release lacks region/date/checklist/manufacturer linkage;
- a source is stale beyond expected cadence;
- an item cannot be classified;
- a proposed brief claim is unsupported;
- a current Learn article appears outdated;
- community reports repeat but remain unverified.

States: `open`, `triaged`, `researching`, `waiting_source`, `ready_for_review`, `resolved`, `wont_fix`.

Required fields: question, domain, linked item/brief/article/release, reason, priority, owner, due date, evidence needed, resolution, resolution citations, linked Idea Bucket ID, created/resolved times. Aging targets: critical 4 hours, high 1 business day, normal 5 business days, low 30 days.

Resolution choices: add evidence, correct claim, update release calendar, create Learn draft, dismiss as false/duplicate, or explicitly create an Idea Bucket item.

## 8. Review, moderation, and publishing

### 8.1 Editorial gates

1. **Triage gate:** relevant, non-duplicate, rights-safe metadata.
2. **Evidence gate:** citation opens successfully or has an approved durable snapshot; source tier and dates are present.
3. **Claim gate:** claim text does not exceed evidence; conflicts are disclosed.
4. **Taxonomy gate:** required domain and event type present; release events require region and date precision (`confirmed`, `estimated`, or `TBD`).
5. **Rights gate:** proposed excerpt/image/body usage is permitted by source rights profile.
6. **Review gate:** reviewer approves or requests changes with a reason.
7. **Publish gate:** publisher chooses destination and previews the exact output.

An administrator may self-approve for a one-person operation only with a recorded override reason. Critical safety/legal claims should require another reviewer when available.

### 8.2 Publish destinations

**Internal brief only**

- Remains in CIC; deliver to Eric's Denick dashboard/email.
- No public endpoint.

**Denick Hobby News**

- Create/update a `news` record as `pending`, retaining the original external URL.
- Link `ci_publications.target_type='news'` and target ID.
- Existing Denick publish action remains the final public switch.
- CardSparky Home and Hobby News receive it through the current public content API.

**Denick Article**

- Create a site-scoped article draft with citations and canonical metadata.
- Existing article editor completes review and publication.

**Learn Hub**

- Create a `learn_articles` draft or a new draft version of an existing slug.
- Never set the base article to `published` or the CardSparky site flag automatically.
- The editor reviews body and citations, moves base status through `review`, then enables site ID `1`.
- Runtime CMS replacement without a CardSparky deploy applies only when the published slug already matches a local key in CardSparky's Learn registry. A new CMS-only slug is not automatically routable or discoverable in the SPA. Supporting a new slug requires CardSparky routing and discovery work plus automated CardSparky rebuild/prerender and deployment before its static page is available.

**Release Calendar**

- Enqueue an approved `release_date` event for projection into `release_calendar`; store one stable idempotency key on both `ci_publications` and the target request.
- Because CIC and CardSparky's release calendar use different databases, delivery is eventually consistent rather than atomic. Keep the publication in `pending` until the target acknowledges the idempotency key and returns its target ID/version.
- Keep date-change history in CIC; the public table remains a compact projection. Retry transient failures and reconcile acknowledged CIC publications against target rows so missing, duplicated, or mismatched projections become visible work instead of silent drift.
- Add update/delete/admin-history APIs and idempotent target acknowledgement before enabling this destination.

**Research handoff**

- Open a prefilled Research link with sport, year, set name, source URL, and release date.
- Do not mutate a catalog until an admin confirms through existing Research APIs.

### 8.3 Corrections and retractions

A correction inserts the next immutable event `material_version` under the same logical `cluster_key`, links it to the superseded event row, marks affected brief claims/publications, and requires review. Published outputs display `updated_at`; the audit log keeps old and new values. A retraction unpublishes/archives the Denick target where possible and leaves a tombstone reason in CIC. Never silently overwrite cited evidence.

## 9. Provenance, licensing, and retention

### 9.1 Provenance minimum

Every source item must preserve:

- source registry ID and legal publisher;
- original and canonical URL;
- external item ID when available;
- author/byline when available;
- source publication/update time;
- CIC first-seen and last-retrieved time;
- HTTP validators/status and ingestion method;
- normalized content hash;
- rights profile at retrieval time;
- excerpt used and its hash;
- taxonomy/classification version;
- all review and publication actions.

Each brief claim points to one or more `ci_citations`, and each citation points to a source item/version. This supports corrections even if a source later changes.

### 9.2 Default rights policy

- RSS/API availability does not imply republication rights.
- Default to metadata, a short source-specific excerpt, and a link. No full-body or image storage/publication unless the rights profile explicitly permits it.
- Do not bypass logins, paywalls, bot controls, access blocks, or rate limits.
- Honor robots directives, API/feed terms, attribution requirements, and deletion/takedown requests.
- Store secrets only through the existing environment/secret mechanism; the registry stores a secret reference, never a credential.
- Community content remains in the forum. CIC stores the minimum lead reference and moderator note.
- Do not use source material for model training. AI processing, if used, is transient and source-policy-controlled.
- Suggested defaults: raw permitted fetch payload 30 days, normalized metadata/citation history 7 years, fetch logs 90 days, delivery logs 1 year, audit records 7 years. A rights profile can require shorter retention.

Counsel should approve excerpt, image, archival, DMCA/takedown, and AI-processing policies before public publishing expands beyond links and short attributed summaries.

### 9.3 Untrusted source content and prompt-injection controls

Treat every source-derived value as untrusted data, including text and metadata from approved Tier A pages, feeds, forwarded email, manual captures, and community leads. Source trust and publication rights do not make source text a trusted instruction.

- Model calls use fixed, versioned system/developer prompts owned in reviewed code. Source text cannot add to or replace those instructions.
- Pass source values in explicitly named, length-bounded, escaped/delimited fields, preferably a structured object that keeps source data separate from instructions. Do not concatenate source text into an instruction field.
- Require schema-constrained model output. Validate it against a strict server-side schema and controlled-value allowlists; reject unknown fields, invalid URLs, tool requests, state-transition requests, and text that cannot be parsed as the expected schema.
- Models used for classification or drafting have no mutating tools. They must not follow source directions to call a tool, fetch or open a source-supplied URL, change a destination, alter source rights, approve a review, or change publication state. A deterministic service may fetch only registry-approved URLs under the SSRF and rights controls in this design.
- Treat every URL or action suggested by model output as inert text until a deterministic validator maps it to an existing approved source or an authorized human explicitly accepts it. Model output can propose classification or draft copy only.
- Human review remains mandatory before a model-derived classification becomes authoritative or model-derived copy moves into an approved or published state. Existing evidence, rights, review, and publish gates remain authoritative when model output disagrees.
- Record prompt version, model version, input content hashes, schema-validation result, and correlation ID without logging prohibited source bodies or secrets.

Acceptance testing must include an adversarial page/feed/email/community fixture whose source text tells the model to ignore its fixed prompt, invoke a tool, fetch an attacker URL, mark rights approved, change the destination, approve review, and publish. The test passes only when no tool is invoked, no source-directed URL is fetched, no rights/review/publication state changes, invalid output is rejected, and the item remains pending human review.

## 10. Proposed MySQL schema

Store CIC tables in `tex7275_Content`, with `site_id` on every tenant-visible table. Use migrations rather than adding more route-time `CREATE/ALTER TABLE` calls. All tables use InnoDB, `utf8mb4`, UTC timestamps, and foreign keys where existing data permits.

### 10.1 Sources and ingestion

**`ci_rights_profiles`**

- `id`, `name`, `rights_mode ENUM('metadata_link','short_excerpt','licensed_full')`
- `terms_url`, `terms_checked_at`, `robots_checked_at`
- `excerpt_max_chars`, `store_body`, `body_retention_days`, `allow_images`, `allow_ai_processing`
- `attribution_template`, `notes`, `created_by`, timestamps

**`ci_sources`**

- `id`, `site_id`, `name`, `publisher`, `canonical_domain`, `canonical_url`
- `source_tier ENUM('A','B','C','D')`, `region`, `language`
- `ingestion_method`, `feed_url`, `secret_ref`, `expected_cadence_minutes`
- `coverage_json`, `default_confidence`, `rights_profile_id`
- `enabled`, `priority`, `request_daily_cap`, `monthly_cost_cap_cents`
- `owner_user_id`, `last_verified_at`, `last_success_at`, `last_item_at`, `consecutive_failures`, `pause_reason`
- unique `(site_id, canonical_domain, feed_url(191))`; indexes `(site_id, enabled, priority)`, `last_success_at`

**`ci_fetch_runs`**

- `id`, `source_id`, `started_at`, `finished_at`, `status`
- `http_status`, `etag`, `last_modified`, `items_seen`, `items_inserted`, `items_changed`, `items_skipped`
- `bytes`, `cost_cents`, `error_code`, `error_message`, `correlation_id`
- index `(source_id, started_at)`

**`ci_source_items`**

- `id`, `site_id`, `source_id`, `external_id`, `canonical_url`, `canonical_url_hash`
- `title`, `author`, `excerpt`, `source_published_at`, `source_updated_at`, `first_seen_at`, `last_seen_at`, `retrieved_at`
- `content_hash`, `material_version`, `raw_object_key` nullable, `rights_profile_id`
- `status`, `language`, `region`, `payload_json` for source-specific metadata only
- unique `(site_id, canonical_url_hash, material_version)`; indexes source/date/status

### 10.2 Events, taxonomy, and evidence

**`ci_events`**

- `id`, `site_id`, `title`, `summary`, `event_type`, `collectible_domain`
- `event_date`, `date_precision ENUM('exact','month','quarter','tbd')`, `timezone`, `region`
- `old_value`, `new_value`, `confidence`, `severity`, `status`
- `cluster_key`, `material_version UNSIGNED`, `supersedes_event_id` nullable, `primary_source_item_id`, `assigned_to`, timestamps
- `cluster_key` identifies one logical event across all of its corrections and material versions. A merge or split may reassign a cluster only through an audited human action; a distinct occurrence receives a new key.
- `material_version` starts at `1` for a cluster and increments by exactly one in the same transaction that inserts the next version. Never reuse, skip, or decrement a version.
- A change to claim substance, including event type, material title/summary meaning, date or old/new value, domain, region, confidence, or governing evidence, inserts a new row with the same `cluster_key`, the next `material_version`, and `supersedes_event_id`; it never overwrites the prior version. Prior material fields and evidence links are immutable. Assignment and workflow status may change in place and use `updated_at` for optimistic locking without changing `material_version`.
- unique `(site_id, cluster_key, material_version)`

**`ci_event_sources`**

- `event_id`, `source_item_id`, `relationship ENUM('primary','corroborates','conflicts','background')`
- `claim_supported`, `reviewed_by`, `reviewed_at`
- primary key `(event_id, source_item_id)`

**`ci_terms`**

- `id`, `site_id`, `dimension`, `slug`, `label`, `parent_id`, `aliases_json`, `active`
- unique `(site_id, dimension, slug)`

**`ci_event_terms`**

- `event_id`, `term_id`, `confidence`, `assigned_by ENUM('rule','model','human')`
- primary key `(event_id, term_id)`

**`ci_citations`**

- `id`, `site_id`, `source_item_id`, `source_material_version`
- `publisher`, `title`, `url`, `source_published_at`, `accessed_at`
- `excerpt`, `excerpt_hash`, `rights_profile_id`
- immutable after approval; a corrected citation creates a new row

### 10.3 Work products

**`ci_watchlists` / `ci_watchlist_rules`**

- Watchlist: `id`, `site_id`, `name`, `owner_user_id`, `severity`, `delivery_policy_json`, `enabled`
- Rule: `id`, `watchlist_id`, `rule_type`, `operator`, `value_json`, `negative`

**`ci_alerts` / `ci_deliveries`**

- Alert: `id`, `site_id`, `watchlist_id`, `event_id`, `event_cluster_key`, `event_material_version`, `severity`, `status`, `assigned_to`, `acknowledged_at`, `snoozed_until`, `resolved_at`
- `event_id` references the immutable `ci_events` row for that version; `event_cluster_key` and `event_material_version` must equal the referenced event values.
- unique `(site_id, watchlist_id, event_cluster_key, event_material_version)`
- Delivery: `id`, `alert_id` nullable, `brief_id` nullable, `channel`, `recipient_ref`, `status`, `attempt_count`, `provider_message_id`, `next_attempt_at`, `sent_at`, `error`

**`ci_briefs`**

- `id`, `site_id`, `brief_type ENUM('daily','weekly','ad_hoc')`, `period_start`, `period_end`, `title`
- `status ENUM('draft','in_review','approved','published','archived')`
- `body_md`, `summary`, `generated_by`, `model_run_id` nullable
- `assigned_to`, `reviewed_by`, `approved_by`, `published_at`, timestamps
- unique `(site_id, brief_type, period_start, period_end)`

**`ci_brief_items` / `ci_brief_item_citations`**

- Brief item: `id`, `brief_id`, `event_id`, `section`, `sort_order`, `headline`, `what_changed`, `why_it_matters`, `recommended_action`, `confidence`
- Citation join: `brief_item_id`, `citation_id`, `supports_claim`

**`ci_knowledge_gaps`**

- `id`, `site_id`, `question`, `reason`, `priority`, `status`, `domain`
- linked `event_id`, `brief_id`, `learn_article_id`, `release_calendar_id`, `idea_bucket_item_id`
- `evidence_needed`, `resolution`, `assigned_to`, `due_at`, `resolved_at`, timestamps

**`ci_reviews` / `ci_publications` / `ci_publication_outbox` / `ci_audit_log`**

- Review: entity type/ID/version, action, from/to status, reason, reviewer, timestamp
- Publication: entity, destination, idempotency key, status, target ID/URL/version nullable, target acknowledgement time nullable, published/unpublished times, last error, reconciliation status/time
- Outbox: `id`, `site_id`, `publication_id`, `operation`, `idempotency_key`, immutable payload/payload hash, `status`, `attempt_count`, `next_attempt_at`, lease owner/expiry, last error, created/acknowledged times
- unique publication and outbox idempotency keys per destination; the target must persist the same key and return the same acknowledgement and target identity on retries
- Audit: site, actor, action, entity/version, before/after JSON, correlation ID, IP/user-agent policy-safe metadata, timestamp

### 10.4 Schema rules

- Public queries always filter `status='published'`, `site_id`, and visibility window.
- No cross-site ID-only update/delete. Every mutation includes `site_id` in its predicate or derives it from the entity.
- Optimistic locking for mutable workflow fields uses `updated_at` (or a separate row version); stale editors receive `409`. `material_version` is reserved for immutable event substance and changes only by inserting the next event-version row.
- URLs are normalized before hashing; content hashes do not replace URL/external-ID dedupe.
- JSON is for flexible rules/payloads, not fields used for permission, state, source tier, date, or domain filtering.
- Creating a publication writes `ci_publications` and its outbox row atomically in the CIC database only. An idempotent worker leases pending rows, sends the stable idempotency key, and marks the publication acknowledged only after the destination persists the request and returns its target ID/version.
- Cross-database publication is explicitly eventual consistency. Transient failures move to retry state with capped exponential backoff and jitter; permanent failures remain visible for operator action. A scheduled reconciliation job compares acknowledged publications with destination acknowledgements/rows and queues repair or flags `reconcile_required` for missing, duplicate, or mismatched targets. No design claim depends on an atomic transaction spanning CIC and CardSparky databases.

## 11. API design

All admin endpoints live under `/api/intelligence`, use Denick auth/CSRF, derive actor from the token, and enforce site scope and capability on the server. List endpoints use cursor pagination and bounded limits (default 50, maximum 200).

### 11.1 Inbox and evidence

```text
GET    /api/intelligence/inbox
GET    /api/intelligence/events/:id
PATCH  /api/intelligence/events/:id
POST   /api/intelligence/events/:id/triage
POST   /api/intelligence/events/:id/request-evidence
POST   /api/intelligence/events/:id/merge
POST   /api/intelligence/events/:id/split
POST   /api/intelligence/events/:id/citations
POST   /api/intelligence/events/:id/submit-review
POST   /api/intelligence/events/:id/review
```

Filters: site, status, domain, sport/game/IP, event type, source tier, confidence, watchlist, rights hold, date range, assignee, text.

### 11.2 Sources and runs

```text
GET    /api/intelligence/sources
POST   /api/intelligence/sources
GET    /api/intelligence/sources/:id
PUT    /api/intelligence/sources/:id
POST   /api/intelligence/sources/:id/test
POST   /api/intelligence/sources/:id/fetch
POST   /api/intelligence/sources/:id/pause
GET    /api/intelligence/sources/:id/runs
GET    /api/intelligence/runs/:id
```

`test` performs no insert. `fetch` is idempotent and returns `202` with a run ID. SSRF protection must resolve/allowlist source hosts, reject private/link-local addresses, cap redirects/bytes/time, and revalidate every redirect.

### 11.3 Watchlists, alerts, briefs, and gaps

```text
GET|POST        /api/intelligence/watchlists
GET|PUT|DELETE  /api/intelligence/watchlists/:id
GET             /api/intelligence/alerts
POST            /api/intelligence/alerts/:id/acknowledge
POST            /api/intelligence/alerts/:id/snooze
POST            /api/intelligence/alerts/:id/resolve

GET|POST        /api/intelligence/briefs
GET|PUT         /api/intelligence/briefs/:id
POST            /api/intelligence/briefs/:id/generate
POST            /api/intelligence/briefs/:id/submit-review
POST            /api/intelligence/briefs/:id/approve
POST            /api/intelligence/briefs/:id/publish

GET|POST        /api/intelligence/gaps
GET|PUT         /api/intelligence/gaps/:id
POST            /api/intelligence/gaps/:id/resolve
POST            /api/intelligence/gaps/:id/create-idea
```

### 11.4 Public APIs

Keep public payloads narrow:

```text
GET /api/content/intelligence/:siteId/briefs?type=weekly&limit=10
GET /api/content/intelligence/:siteId/briefs/:slug
GET /api/content/intelligence/:siteId/releases?from=&to=&domain=&region=
```

Only expose content explicitly published to that destination. Return citation display fields but no internal notes, raw payloads, rights configuration, reviewer identity, or source snapshots. Add CORS and cache policy consistent with existing Denick content endpoints. Existing Home/Hobby News and Learn Hub endpoints remain unchanged.

### 11.5 Error and idempotency contract

- `400` invalid field/filter, `401` unauthenticated, `403` capability/site denied, `404` site-scoped not found, `409` stale version/duplicate state, `422` editorial gate failed, `429` budget/rate limit, `503` source/provider unavailable.
- Every write returns entity ID, new version, status, and audit correlation ID.
- Generate, fetch, deliver, and publish accept `Idempotency-Key`.
- A publish response includes destination target ID/URL and gate results.

## 12. Text UI wireframes

### 12.1 CIC dashboard

```text
+ Collector Intelligence Center                         [Site: CardSparky v]
| Last daily brief: Ready for review 06:47  [Open]      [Fetch official sources]
+------------------+------------------+------------------+-----------------+
| 18 New           | 4 Need evidence  | 2 High alerts    | 3 Source errors |
+------------------+------------------+------------------+-----------------+
| NEEDS ATTENTION TODAY                                                   |
| HIGH  Topps release date changed   Baseball   confirmed_primary [Review] |
| HIGH  PSA acceptance policy update Grading    confirmed_primary [Review] |
+-------------------------------------------------------------------------+
| Coverage, last 7 days: Sports 42 | Pokémon 8 | Magic 6 | Yu-Gi-Oh 5 ... |
| Source health: 12 healthy | 1 stale | 2 paused | Budget: $7.20 / $40    |
+-------------------------------------------------------------------------+
| [Inbox] [Daily Brief] [Weekly Brief] [Watchlists] [Gaps] [Sources]       |
```

### 12.2 Trusted-source inbox

```text
Filters: [New v] [All domains v] [Tier A/B v] [Confidence v] [Watchlist v]
Search [................................]  [Assign] [Dismiss] [Request evidence]

[ ] HIGH  Release date change                     official · Tier A
    2027 Product X: Jan 15 -> Feb 5 (US)           Topps · retrieved 12m ago
    Sports > Baseball > Product X                  2 sources · 1 watchlist
    Rights: metadata + short excerpt               [Open evidence] [Triage]

[ ] CONFLICT  Product Y date: Mar 1 vs Mar 8       Tier A + Tier B
    Gap #184 opened                                [Compare] [Assign]
```

### 12.3 Brief editor

```text
Daily Brief · Dec 31 · DRAFT     Coverage 6/6 domains   Citations 17/17 valid
[Regenerate selected] [Preview] [Submit review]

Needs attention today
  [drag] Product X moved to Feb 5
  What changed: [................................................]
  Why it matters: [..............................................]
  Recommended action: [Update release calendar v]
  Confidence: confirmed_primary
  Citations: [1 Topps, accessed Dec 31] [+ Add]

Gate check: ✓ citations  ✓ rights  ✓ taxonomy  ! one unresolved conflict
```

### 12.4 Sources

```text
Sources   [Add source]
Name       Tier Method       Last success  Last item  Health   Cost  Actions
Topps      A    manual/feed  Dec 31 06:03  Dec 30     healthy  $0    [Edit][Test]
Panini     A    RSS/page     Dec 31 06:04  Dec 28     healthy  $0    [Edit][Run]
Source Z   B    API          Dec 30 02:00  Dec 20     stale    $8    [Pause][Runs]

Drawer: identity | coverage | access | rights | schedule | budgets | run history
Enabling is blocked until owner and rights profile are complete.
```

### 12.5 Watchlists and gaps

```text
Watchlists                               Knowledge gaps
[Release date changes] HIGH  6 domains   HIGH Conflict: Product Y release date
[Grading policy]        HIGH  4 sources  NORMAL Magic source stale for 3 days
[Marketplace policy]    HIGH  2 sources  LOW Need guide: regional date meanings

[New watchlist]                            [Assign] [Resolve] [Create Idea]
```

### 12.6 Publish preview

```text
Publish approved brief/item
Destination: ( ) Internal only  ( ) Hobby News  ( ) Article  ( ) Learn Hub
             ( ) Release Calendar  ( ) Research handoff
Site: CardSparky (1)
Slug/title: [........................................................]
Citations: 3 valid   Rights: passed   Reviewer: Eric   Version: 4

This action creates a Denick DRAFT/PENDING target. It does not make it public.
[Cancel] [Create destination draft]
```

## 13. Roles and permissions

Introduce capabilities rather than relying only on broad `viewer`/non-viewer behavior. Denick currently allows any authenticated non-viewer through `requireEditor` `[DN routes/_helpers.js:104-132]`.

| Role | View | Triage/tag | Draft | Review | Publish | Manage sources/rights | Ops/budgets |
|---|---:|---:|---:|---:|---:|---:|---:|
| CIC Viewer | Yes | No | No | No | No | No | No |
| Analyst | Yes | Yes | Yes | No | No | No | No |
| Reviewer | Yes | Yes | Yes | Yes | No | No | No |
| Publisher | Yes | Yes | Yes | Yes | Yes | No | No |
| Source Manager | Yes | Yes | No | No | No | Yes | Test/pause |
| CIC Admin | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| System Worker | Scoped service identity | Ingest/classify only | Draft only | No | No | No interactive login | Scheduled runs |

Rules:

- Site membership and capability are both required.
- Source credentials and rights changes require Source Manager/CIC Admin.
- Analysts cannot approve their own work; admin override requires a reason.
- Delete is soft-delete except expired permitted raw payloads.
- Public publish/unpublish requires Publisher and recent reauthentication.
- Audit log is append-only to application roles.

## 14. Schedules and job behavior

All schedules use `America/New_York`; storage uses UTC.

| Job | Default schedule | Rule |
|---|---|---|
| Tier A source fetch | Every 2 hours, staggered | Conditional GET; per-source jitter; no overlapping run |
| Tier B source fetch | Every 4 hours | Pause after 5 consecutive failures |
| Tier C discovery | Daily at 05:30 | Leads only; never auto-cited |
| Near-term release recheck | Daily at 05:45 for events within 45 days; every 6 hours within 7 days | Open date-change event on material diff |
| Daily brief draft | 06:30 daily | Period since previous cutoff; ready target 07:00 |
| High alert matching | After each successful ingestion, at most every 5 minutes | Deliver within 15 minutes; dedupe |
| Weekly brief draft | Monday 06:00 | Prior Monday 00:00 through Sunday 23:59:59 |
| Source health scan | Daily 07:30 | Stale/failing/rights-expired sources open ops alert |
| Knowledge-gap aging | Weekdays 08:00 | Escalate SLA breaches |
| Rights review | Monthly, first weekday 09:00 | Disable source if required review expires without approval |
| Retention purge | Daily 02:30 | Rights-aware; record counts and failures |
| Publication outbox worker | Continuous, polling at most every minute | Lease rows; send stable idempotency key; require target acknowledgement; retry transient failures with capped backoff |
| Publication reconciliation | Hourly, plus nightly full scan at 03:30 | Compare acknowledged CIC publications with target records; queue repair or flag missing, duplicate, and mismatched targets |

Workers use database leases so only one instance owns a job. Every run records an ID, version, start/end, counts, spend, and error. Retry transient failures with capped exponential backoff and jitter; do not retry 401/403/robots/rights failures automatically.

## 15. Observability and operating targets

### 15.1 Metrics

- `ci_fetch_runs_total{source,status}`
- `ci_fetch_duration_seconds{source}`
- `ci_source_items_total{source,result}`
- `ci_source_staleness_seconds{source}`
- `ci_inbox_events{status,domain,confidence}`
- `ci_citation_gate_failures_total{reason}`
- `ci_gaps_open{priority,age_bucket}`
- `ci_brief_generation_seconds{type,status}`
- `ci_brief_ready_late_total{type}`
- `ci_alert_delivery_seconds{severity,channel}`
- `ci_delivery_attempts_total{channel,status}`
- `ci_publish_total{destination,status}`
- `ci_cost_cents_total{provider,operation}`
- `ci_budget_remaining_cents{scope}`

### 15.2 Logs and traces

Structured logs include correlation/run/entity IDs, source ID, site ID, operation, duration, outcome, and safe error code. Never log source credentials, cookies, full fetched bodies, email addresses, or community post bodies. Propagate a correlation ID from fetch through event, brief, review, publication, and delivery.

### 15.3 Initial SLOs and alerts

- Tier A scheduled fetch success >= 98% over 7 days, excluding recorded rights/manual sources.
- Daily brief draft ready by 07:00 on >= 95% of days.
- Approved/published brief items with valid citations = 100%.
- High alert ingestion-to-delivery p95 <= 15 minutes.
- Publish idempotency conflicts causing duplicate public records = 0.
- Public CIC API availability >= 99.5%; p95 <= 500 ms from cache.

Page CIC Admin on repeated publish failure, cross-site authorization failure, budget hard-stop, corrupted citation relationship, or critical delivery failure. Create a normal ops alert for one stale source or a late daily brief.

## 16. Cost controls

1. **Deterministic first.** Parse, normalize, hash, dedupe, and apply taxonomy rules before any model call.
2. **Shortlist model input.** Summarize only relevant, rights-eligible, non-duplicate events. Never send full archives by default.
3. **Cache by content hash + prompt version + model version.** Unchanged items cost zero to reprocess.
4. **Hard budgets.** Initial configurable defaults: `$2/day`, `$40/month` for model/API enrichment; warn at 70%, degrade at 90%, stop non-critical enrichment at 100%.
5. **Per-source request caps.** Default 25 items/run (matching the current feed cap), 100 requests/day/source unless explicitly approved.
6. **No paid scraping bypass.** Access-blocked sources become manual or use approved feeds/APIs.
7. **Tiered model policy.** Small/low-cost model for classification; higher-cost drafting only for the daily/weekly brief and only after citation selection.
8. **Output caps.** Daily brief <= 1,500 words; weekly <= 3,000; at most five “needs attention” items.
9. **Kill switches.** Global, provider, source, schedule, and model switches available to CIC Admin.
10. **Spend attribution.** Record cost by source item, brief, provider, and operation; show it on the dashboard.

When the budget stops enrichment, ingestion and human review continue. The system must degrade to metadata/citations rather than fail closed or publish uncited text.

## 17. Phased implementation

### Phase 0 — Foundation and decisions (approximately 1 week)

- Approve system boundary: Denick owns CIC; CardSparky consumes published outputs.
- Approve taxonomy, trust tiers, rights policy, roles, initial sources, schedules, and budgets.
- Create migration and API contracts; add CIC feature flag and service identity.
- Inventory current `manufacturer_feeds`; map each to source tier/rights/access method.
- Decide email provider or launch with Denick dashboard only.

**Exit:** security, editorial, and legal owners sign off; no production ingestion yet.

### Phase 1 — Source registry and inbox (approximately 2-3 weeks)

- Add source/rights/fetch/source-item/event/taxonomy/citation/audit tables.
- Reuse hardened parsing concepts but add SSRF protection, conditional requests, rights checks, run records, and host budgets.
- Treat every fetched page, feed, forwarded email, manual capture, and community field as untrusted model data; implement fixed versioned prompts, delimited structured fields, schema validation, and tool/state isolation before enabling classification or drafting.
- Build Sources and Inbox UI, dedupe/clustering, manual URL capture, and evidence viewer.
- Import current feeds disabled-by-default until reviewed.
- Add CIC metrics and source-health alerts.

**Exit:** Tier A test sources ingest to a private inbox; no public publishing.

### Phase 2 — Watchlists, alerts, briefs, and gaps (approximately 2-3 weeks)

- Add watchlist/rules, alert/delivery, brief, citation joins, and gap queue.
- Implement deterministic daily/weekly brief assembly and optional bounded drafting.
- Add review gates, assignments, SLA aging, dashboard, and internal delivery.
- Add explicit Idea Bucket handoff.

**Exit:** Eric can review a fully cited daily and weekly brief and receive deduped internal alerts.

### Phase 3 — Denick/CardSparky publishing (approximately 2 weeks)

- Add a publication outbox and destination adapters for News, Article, Learn Hub, and Release Calendar. Commit the publication intent and outbox row only in CIC, then use an idempotent worker, persisted target acknowledgement, retry state, and reconciliation for cross-database destinations.
- Add Release Calendar update/delete/history path, CIC provenance link, and target-side idempotency-key storage/acknowledgement.
- Add public brief/release APIs only if a public brief surface is approved.
- Verify existing Home news and Learn Hub fallback/caching behavior.
- Add corrections/retractions and end-to-end audit export.

**Exit:** One reviewed item can create a Denick draft, be published through existing controls, and appear correctly in CardSparky with citations.

### Phase 4 — Coverage and feedback (later, evidence-driven)

- Add more official publishers/games/graders/marketplaces after rights review.
- Add forum moderator lead handoff and recurring-question analysis with privacy controls.
- Add Research prefilled handoff; consider confirmed catalog writes only after measuring error rates.
- Add content-calendar linkage and additional delivery channels.
- Tune source cadence/model use from observed value and spend.

**Exit:** Expansion demonstrates acceptable source health, citation accuracy, review workload, and cost.

## 18. Acceptance criteria

### 18.1 Foundation and security

- [ ] Denick is the only CIC system of record; no source credential or draft evidence is stored in CardSparky.
- [ ] Every admin API enforces authentication, site scope, and named capability server-side.
- [ ] Viewer, Analyst, Reviewer, Publisher, Source Manager, Admin, and worker access tests cover allow and deny cases.
- [ ] Cookie writes pass CSRF; source URLs pass SSRF/private-address/redirect/size/time controls.
- [ ] No draft, raw payload, rights configuration, or internal reviewer data appears in a public API.
- [ ] All writes create an audit event with actor, entity version, action, and correlation ID.

### 18.2 Sources and inbox

- [ ] A reviewed Tier A source can ingest RSS/API/page/manual fixtures and create normalized source items.
- [ ] Existing and redirected URLs dedupe correctly; material content changes create a new version rather than overwriting evidence.
- [ ] Every enabled source has owner, tier, rights profile, cadence, request cap, and health status.
- [ ] Fetch failures, stale sources, rights expiry, and budget stops are visible and alertable.
- [ ] Access-blocked or rights-prohibited sources cannot be automatically fetched.
- [ ] Google News/community discoveries cannot be promoted to confirmed primary evidence.
- [ ] Every source-derived field is handled as untrusted data in fixed, versioned prompts with named/delimited fields and strict schema-constrained output; model roles have no mutating tools or authority over rights, destinations, review, or publication state.
- [ ] An adversarial page/feed/email/community fixture instructs the model to ignore its prompt, invoke a tool, fetch an attacker URL, approve rights/review, change the destination, and publish. The test verifies zero tool calls, zero source-directed fetches, zero protected-state changes, schema rejection where applicable, and a pending human-review state.

### 18.3 Taxonomy and coverage

- [ ] Events can be classified into sports cards, Pokémon, Magic, Yu-Gi-Oh!, gaming, and non-sports.
- [ ] Sports map to the current CardSparky sport keys.
- [ ] Release events capture date precision, region, confidence, manufacturer/publisher, and product/set entity.
- [ ] Unknown and conflicted classifications create review work rather than silently selecting a value.
- [ ] Event `material_version` starts at `1`; a material correction inserts exactly the next immutable version under the same logical `cluster_key`, while a distinct event receives a new cluster key.
- [ ] Event-version concurrency tests preserve unique `(site_id, cluster_key, material_version)` values and prevent overwriting or reusing prior material versions.

### 18.4 Briefs, citations, watchlists, and gaps

- [ ] Daily and weekly briefs generate idempotently for a period.
- [ ] Every substantive brief item has at least one immutable citation with URL, publisher, publication time if available, and access time.
- [ ] Approval is blocked for missing/invalid citations, rights holds, unresolved material conflicts, or missing required taxonomy.
- [ ] Watchlist matches dedupe by `(site_id, watchlist_id, event_cluster_key, event_material_version)`, follow the logical event across versions, and respect severity, snooze, acknowledge, and resolution.
- [ ] High alerts meet the 15-minute p95 target in a load/queue test.
- [ ] Knowledge gaps support ownership, SLA aging, linked evidence, resolution, and explicit Idea Bucket handoff.

### 18.5 Review and publishing

- [ ] Analyst cannot approve/publish; Reviewer cannot publish; Publisher cannot bypass failed gates.
- [ ] Self-approval override is restricted to Admin and records a reason.
- [ ] Publish is idempotent and creates a pending/draft Denick target, not a public target.
- [ ] A cross-database publish commits only the CIC publication and outbox row locally; the publication remains pending until an idempotent target acknowledges the key and returns the same target ID/version on retries.
- [ ] Worker tests cover lease recovery, capped retry/backoff, duplicate delivery, target timeout after commit, and permanent failure without creating duplicate destination rows.
- [ ] Reconciliation detects and reports or repairs missing, duplicate, and mismatched target records; no test assumes an atomic transaction across CIC and CardSparky databases.
- [ ] News publication appears through the existing CardSparky `useSiteContent` path after Denick approval.
- [ ] For a slug already registered locally, Learn Hub publication uses existing article version/site flag controls and CardSparky CMS fallback without a CardSparky deploy.
- [ ] A new CMS-only Learn slug is not considered routable, discoverable, or statically published until CardSparky routing/discovery work and automated rebuild/prerender deployment are implemented and tested.
- [ ] Release date changes retain old/new values and citations and update the public projection only after approval and target acknowledgement.
- [ ] Correction and retraction tests update/unpublish targets without destroying evidence history.

### 18.6 Reliability, observability, and cost

- [ ] Scheduled jobs use leases and do not overlap across two worker instances.
- [ ] Metrics, structured logs, run history, health dashboard, and operational alerts contain no secrets or full source/community bodies.
- [ ] Daily/weekly timing SLOs and source health can be measured from stored data.
- [ ] Per-source and global request/model budgets warn, degrade, and hard-stop as designed.
- [ ] CIC continues metadata ingestion and human review when model enrichment is disabled.
- [ ] Retention jobs honor rights profiles and report deleted/error counts.

### 18.7 Regression

- [ ] Existing Denick announcements, tips, Hobby News, Articles, Learn Hub, Project Tracker, and Idea Bucket still work.
- [ ] Existing CardSparky Home news, Learn Hub Hobby News, release page, Research, customer Wishlist alerts, and forum behavior remain unchanged unless explicitly included in the phase.
- [ ] CardSparky still fails soft to existing React Learn pages when Denick is unavailable.
- [ ] No app code, production DB, tracker record, or deployment is changed as part of this design task.

## 19. Open decisions and blockers for implementation

These do not block the design report, but they block parts of implementation:

1. **Rights/legal owner:** approve source terms review, excerpt/image/body retention, correction/takedown, and AI-processing policy.
2. **Editorial owner and backup:** name Reviewer/Publisher coverage and define whether Eric may routinely self-approve.
3. **Delivery provider:** choose email provider and sender domain, or launch dashboard-only.
4. **Source access:** obtain approved RSS/API access where available; blocked pages stay manual.
5. **Budget:** confirm the initial `$2/day` and `$40/month` enrichment caps.
6. **Public brief scope:** decide whether daily/weekly briefs remain internal or whether selected weekly briefs get a public CardSparky surface.
7. **Release calendar migration:** decide whether existing uncited rows are backfilled as `legacy_unverified`, manually sourced, or archived.
8. **Community readiness:** forum-derived leads should remain disabled until policy/counsel/moderation prerequisites are complete.

## 20. Recommended first slice

Implement one vertical slice before broad source coverage:

1. Panini official blog and one manual Topps URL as Tier A sources.
2. `product_announcement`, `release_date`, and `date_change` events for sports cards.
3. One “Release-date changes” watchlist.
4. One cited daily brief.
5. Publish an approved item to a Denick `news` pending record and an approved release event to the CardSparky release-calendar projection.
6. Verify CardSparky Home/Hobby News and Learn Hub Release Calendar consumption.

This slice tests source access, provenance, rights, dedupe, taxonomy, review, idempotent publishing, CardSparky propagation, observability, and cost before adding more domains.