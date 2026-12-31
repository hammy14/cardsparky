# CardSparky Task #2848 — 2027 Major Review: Product, Authority, Growth, and Revenue Roadmap

**Project Tracker:** Project 148, task #2848
**Planning horizon:** January–December 2027
**Market:** United States first, with controlled global research notes
**Evidence date:** 2026-12-31
**Artifact:** Validated Markdown source with generated HTML and PDF companion editions.
**Change boundary:** This roadmap changes no application code, database, Project Tracker record, credential, configuration, or deployment.

## 1. Executive verdict

**Verdict:** Focus CardSparky on becoming the most trusted US education-led collection tracker for trading-card hobbyists. Lead with **Learn → identify → track → understand value → sell when ready**. Do not broaden the product into a generic collectibles platform. Reliability, security, data provenance, public publishing, and first-value activation must precede catalog scale or revenue scale.

**“Number one” and passive revenue are goals, not promises.** “Number one” should mean the product earns a leading position on measurable trust, usefulness, retained collector activity, and source-backed organic authority. It does not mean a guaranteed ranking, traffic level, market share, or competitor outcome. “Passive revenue” should mean recurring revenue with low marginal delivery cost after the system is built. It does not mean maintenance-free income: subscriptions, affiliate links, content, catalog data, security, compliance, and partnerships all require ongoing operations.

The 2027 strategy has six decisions:

1. **Protect trust first.** Close the remaining security, authorization, reliability, backup, and test gaps before driving material new traffic.
2. **Narrow the promise.** Position CardSparky around education, collection tracking, transparent value estimates, and an optional eBay selling path.
3. **Build authority before volume.** Repair public routing and Learn publishing, then publish a small set of sourced pillar pages and quality-gated catalog pages.
4. **Treat data as a product.** Define completeness, provenance, identity, and source rights before claiming catalog breadth or automating ingestion.
5. **Use AI only behind deterministic and human gates.** Kiro, the Collector Intelligence Center, and feedback synthesis may assist research and drafting; they must not autonomously approve sources, publish, mutate canonical data, or start work.
6. **Monetize after measurement and disclosure.** Validate subscription packaging first. Run affiliate and partnership pilots only after account, disclosure, attribution, privacy, and reconciliation gates pass.

The end-of-2027 success condition is not “more features.” It is a repeatable, measured path from a trustworthy public answer to a retained collector, with reliable operations and at least one validated revenue loop.

## 2. How to read this roadmap

This document uses five evidence labels so plans do not get mistaken for facts.

| Label | Meaning | Approval consequence |
|---|---|---|
| **Current fact** | Directly observed in current source, generated output, Git history, or the dated Project Tracker task #2102 remediation note re-read during task #2848. | May be used as the operating baseline, subject to its date. |
| **Validated finding** | A report conclusion independently rechecked in one of the validation reports. | May drive prioritization; implementation still requires normal design and testing. |
| **Assumption** | A planning input without measured CardSparky evidence. | Must be measured or explicitly accepted before financial or staffing commitment. |
| **Recommendation** | The chosen trade-off for 2027. | May be approved now unless a decision gate says otherwise. |
| **Decision gate** | A legal, provider, data, security, or user-validation condition that must pass before the next stage. | Work stops or remains in discovery if the gate fails. |

All report evidence is a 2026-12-31 snapshot. External factual claims in this roadmap are limited to claims already traced to dated primary sources in tasks #2838–#2847. This roadmap introduces no market-size, search-volume, competitor-share, conversion, or revenue claim.

## 3. Current baseline and reconciliation

### 3.1 Baseline scorecard

| Area | Known baseline | Status and interpretation | Primary evidence |
|---|---|---|---|
| Product scope | 18 top-level tabs and five broad jobs: learn, discover, track/value, native buy/sell, and eBay selling. | **Validated finding:** breadth is real; education plus tracking is the clearest lead. | `docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:17-55`; validation at `docs/CARDSPARKY_AUDIT_REPORTS_VALIDATION_REVIEW_12_31_26.md:127-134` |
| Architecture | Express API centered in a 6,331-line `server.js`; 8 of 60 route modules mounted; about 30 configured databases in the audited app. | **Validated finding:** the monolith and dormant route surface raise operational and audit cost. | `docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:31-76,183-187` |
| Tests and dependencies | Audit run: build passed; 79 of 241 tests failed, including 78 environment-dependent failures and one component failure; production audit showed one critical, two high, one moderate advisory. | **Validated finding, dated snapshot:** rerun after remediation before treating counts as current release status. | `docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:78-119`; validation at `docs/CARDSPARKY_AUDIT_REPORTS_VALIDATION_REVIEW_12_31_26.md:93-98` |
| Catalog breadth | 585,486 set-table rows at variation granularity across 23 categories. | **Validated finding:** this is not a count of distinct releases and does not prove completeness. | `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:15-25,27-88`; validation at `docs/CARDSPARKY_AUDIT_REPORTS_VALIDATION_REVIEW_12_31_26.md:99-108` |
| Card depth | 23,534 catalog-card rows in only Baseball and Pokémon, across 45 card-bearing set IDs. | **Validated finding:** the other 21 categories are sets-only in their category databases. | `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:27-88` |
| User-held data | 43,166 owned-card rows, 3 distinct owners, 15 sports; 607 rows linked to a catalog card. | **Validated finding with uncertainty:** the audit could not determine whether owners/rows are production, seed, or test data. Do not call this the user count. | `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:89-105` |
| Demand queue | 2,289 queue rows covering 36,674 owned cards; 7 marked done. | **Validated finding:** `done` and `full` do not prove full checklists. | `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:89-105,107-160` |
| Metadata quality | Manufacturer and Brand empty on about 86% of set rows; 40,640 rows have missing/zero `TotalCards`; source maps are empty in all 23 category databases. | **Validated finding:** identity and provenance are prerequisites to scale. | `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:107-160,201-213` |
| UX and accessibility | Two button systems, 2,104 literal inline-style occurrences, 13 breakpoint values, broad light-theme contrast failures, and incomplete dialog/focus/mobile consistency. | **Validated finding:** static counts identify migration scope; rendered testing is still required for focus, target, and operability conclusions. | `docs/2836_CARDSPARKY_UX_ACCESSIBILITY_REVIEW_12_31_26.md:17-52,90-177,179-280`; validation at `docs/CARDSPARKY_AUDIT_REPORTS_VALIDATION_REVIEW_12_31_26.md:115-126` |
| Learn inventory | 40 registered sections, eight Academy lessons, four hard-coded paths, 29 sections with read time, and no Learn-specific automated tests. | **Validated finding:** broad in-app inventory exists, but it is not yet a coherent authority system. | `docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:10-43` |
| Public Learn | Denick site 1 returned 0 articles and 0 paths; generated Learn sitemap contained only `/learn/`. | **Validated finding:** in-app breadth and public organic authority are currently different realities. | `docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:84-143,746-782`; `docs/CARDSPARKY_TASKS_2838_2841_VALIDATION_12_31_26.md:41-45,73-75` |
| Public catalog | Captured output: 5,157 catalog URLs, including 4,000 card and 1,154 subject/player pages, zero set pages; 2,186 card pages lacked market value and 342 subject pages represented one card. | **Validated finding:** publication is volume-capped, not quality-gated. | `docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:11-41,95-118`; validation at `docs/CARDSPARKY_TASKS_2846_2847_VALIDATION_12_31_26.md:82-99` |
| Acquisition path | Root is an SPA shell; unauthenticated visitors see sign-in first; no self-serve account creation is visible there. | **Validated finding:** discovery and activation are disconnected. | `docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:51-55,70-76`; `docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:11-41` |
| Organic/traffic evidence | GA4/GTM code exists, but no GSC, Bing, GA4 export, rank, keyword, conversion, or retention data was supplied. | **Current fact:** traffic and growth baselines are unknown. | `docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:1-9,43-93` |
| Affiliate implementation | Two current eBay buyer exits append affiliate parameters; central public IDs are configured; affiliate-card feeds were empty; no click/conversion/reversal/settlement ledger exists. | **Validated finding:** configuration does not prove account approval or revenue. | `docs/2847_CARDSPARKY_AFFILIATE_REVENUE_STRATEGY_12_31_26.md:27-111,154-189`; validation at `docs/CARDSPARKY_TASKS_2846_2847_VALIDATION_12_31_26.md:214-245` |
| Community | A vetted US-first starting portfolio and a five-hour weekly operating model exist. | **Recommendation, not audience proof:** source activity does not establish CardSparky reach or conversion. | `docs/2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:13-56,201-268,389-464` |

### 3.2 Post-audit security remediation

The architecture report’s credential finding is now historical context, not the current incident state.

- **Current fact from the Project Tracker task #2102 remediation note:** the exposed database password was rotated and the old value was confirmed rejected.
- **Current fact from the Project Tracker task #2102 remediation note and a read-only CardSparky check:** the note records migration of the six active applications to shared `CardApp`; the current check confirms `CardApp` authentication and that `CardApp` currently has a global database grant across 36 visible non-system databases. This is incident containment, not least privilege.
- **Current fact:** tracked database/JWT literals were removed from CardSparky in commit `0f1f1595cc1bc39fc29ade67fe1b4051c4d48651` (`security: remove committed DB/JWT defaults from Docker and Kubernetes manifests`). The current Compose manifest requires runtime values, and the Kubernetes manifest requires an out-of-band Secret (`docker-compose.yml:12-15,49-59`; `k8s-deployment.yaml:28-34`).
- **Current fact and open risk:** CardSparky still contains a hard-coded JWT fallback at `server.js:234`, so repository-manifest cleanup did not finish application-level JWT hardening.
- **Decision gate:** task #2102 remains open for per-application least-privilege database users, per-deployment JWT decisions and rotation, repository/history scanning and cleanup, and backup/restore verification. The runbook defines those controls at `/Users/endimac/denick/docs/SECRET_ROTATION_RUNBOOK.md:33-68`, but its lines 3–16 describe the pre-remediation state and must not be treated as current status.
- **Separate operations issue:** Dark History backend health remains an independent operations problem. It is not evidence that CardSparky’s database remediation failed, and it should not block CardSparky product planning unless a shared infrastructure dependency is demonstrated.

**Reconciled security verdict:** the immediate exposed-password incident is contained, and tracked manifest literals are removed. The environment remains over-privileged because active apps share `CardApp`; per-app least privilege, JWT hardening, secret/history scanning, automated backups, restore drills, and runtime verification remain P0 work. The architecture review’s other authorization and reliability findings also remain open unless separately verified closed (`docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:133-240,251-277`).

### 3.3 Report conflicts and resolved interpretation

| Apparent conflict | Resolution for 2027 |
|---|---|
| 585,486 set rows suggest breadth, while only 23,534 card rows suggest shallow coverage. | Both are true. Set tables are variation-granularity inventory; card-level checklist depth exists only in Baseball and Pokémon. Never use one number as a denominator for the other. |
| `catalog_status='full'` and queue `done` suggest completeness. | Treat them as workflow states until an expected checklist and reconciliation rule prove completeness. Publish `verified complete`, `source-limited partial`, or `in progress`. |
| The catalog plan says preserve `set_source_map`; the coverage audit says its one-row schema cannot represent arbitrary provider identities. | Preserve the concept, not the current limitation. Use a generic one-to-many provider/key identity model and migrate approved legacy mappings into it. |
| The product critique supports demand-driven catalog work, while the growth report requires authoritative public pages. | Continue demand-driven ingestion for product utility. Index only the subset that passes identity, provenance, utility, and quality gates. Product breadth and public index breadth are separate controls. |
| Learn has 40 sections, but public Learn has zero articles. | The first number measures local React content; the second measures public CMS/prerender publication. The 2027 authority program must unify them behind one manifest, route model, and claim standard. |
| Dormant AI grading/counterfeit code exists, while AI-assisted ingestion and intelligence are recommended. | Do not market dormant heuristic code as a customer AI feature. Use AI only as an internal, no-tools proposal/drafting layer behind deterministic validation and human approval. |
| CardSparky has both native C2C and eBay selling paths. | Make eBay the primary selling attachment after authorization hardening. Hold native C2C expansion until measured usage and legal/payment/operations readiness justify it. |
| Affiliate IDs are live, but revenue is unknown. | A configured public ID proves configuration only. Require account evidence, visible disclosure, first-party click IDs, network conversions, reversals, settlements, and payout reconciliation. |
| The 2026 architecture audit called the tracked DB credential Critical; the password is now rotated. | Preserve the finding as incident history and proof of why scanning is required. Current roadmap risk is shared-account blast radius and incomplete task #2102, not continued validity of the old password. |

## 4. Positioning, personas, jobs, and defensibility

### 4.1 Positioning

**Recommended position:**

> CardSparky is the education-led collection tracker for trading-card hobbyists: learn the hobby, identify and record what you own, understand source-labeled value estimates, and sell when you are ready.

This narrows the product without discarding strong assets. It uses the validated strengths in Learn, collection entry, portfolio tracking, and eBay integration while removing the expectation that CardSparky must become a comprehensive marketplace, autonomous grader, or universal collectibles database (`docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:124-145`).

### 4.2 US-first personas and jobs

| Persona | Primary job | First value | Retained value | Product boundary |
|---|---|---|---|---|
| Beginner collector | “Teach me enough to identify, buy, and store cards without avoidable mistakes.” | Completes Start Here and adds a first card. | Returns to learn, track, and build a wishlist. | Do not push Elite eBay features during first-run onboarding. |
| Serious collector | “Keep an accurate, source-labeled record of what I own, what is missing, and how estimates change.” | Imports/adds a meaningful collection slice and sees provenance. | Updates holdings, set progress, value history, and alerts. | Never imply exhaustive checklist or sold-comps coverage without evidence. |
| Seller/flipper | “Price, list, and reconcile sales with fees and cost basis.” | Completes a transparent comp/net-proceeds workflow. | Uses eBay listing and seller operations repeatedly. | Active asking prices are not sold comps; payout cannot influence ranking. |
| Creator/educator | “Publish or share source-backed card education and build trust.” | Uses a cited guide/checklist or contributes a reviewed collaboration. | Returns through content, community, or partnership workflows. | Creator publishing and payouts remain later-stage; no user-generated CMS in the core plan. |
| CardSparky operator | “Know what changed, which source supports it, and which work deserves attention.” | Receives a cited, reviewable brief or feedback cluster. | Uses CIC, source health, corrections, and Project Tracker handoff. | Automation drafts and routes; humans approve and start work. |

The first four persona definitions synthesize task #2837 (`docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:57-103`). The operator persona comes from the CIC and feedback designs (`docs/2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:8-45`; `docs/2844_CARDSPARKY_FEEDBACK_TO_AI_PIPELINE_DESIGN_12_31_26.md:8-55`).

### 4.3 Strengths and potential moats

No current feature is assumed to be an unassailable moat. The defensible strategy is to combine assets that become harder to reproduce as evidence and usage accumulate.

| Asset | Current strength | Defensible form to build | Proof required |
|---|---|---|---|
| Education + tracking loop | Broad Learn inventory and collection workflows exist. | Sourced curriculum that moves users into first-party collection actions and measures durable learning. | Content trust coverage, activation, path return, retention. |
| Owned collection graph | 43,166 owned rows provide real workflow context, though user status is uncertain. | Stable-user-ID, source-linked holdings and set progress that improve as users correct and enrich records. | Production-user classification, data consent, linkage and correction rates. |
| Provenance-first catalog | Existing source fields and import workflows provide a base. | Versioned provider identities, raw/staged evidence, approved mappings, completeness semantics, and correction history. | Provider rights, mapping precision, replay/idempotency, source coverage. |
| Transparent valuation | Mapped provider prices and history already exist. | Every estimate shows source, condition, time, method, and uncertainty; asking/sold/provider data stay distinct. | Accuracy/error policy, freshness, correction and trust metrics. |
| Learn → track → sell workflow | Add Cards and eBay integration are meaningful engineering assets. | A coherent path from education to inventory to fee-aware selling without channel confusion. | Activation, retained use, authorization hardening, seller outcomes. |
| Editorial intelligence | Denick already controls content and Project Tracker. | CIC creates a cited source/event graph that improves corrections, release updates, and content speed. | Source rights, brief usefulness, correction latency, operator adoption. |
| Feedback provenance | Forum/moderation patterns and Idea Bucket exist. | Customer feedback retains immutable source, duplicate and decision history, with approved internal handoff. | Identity/RBAC, moderation SLA, merge quality, shipped-feedback loop. |

## 5. Stop, start, continue, and explicit exclusions

### 5.1 Stop

- Stop adding indexed catalog volume until status, canonical, provenance, identity, and page-quality gates pass.
- Stop using `full`, `done`, row counts, or sitemap inclusion as shorthand for comprehensive coverage.
- Stop presenting provider values or active listings as universal market value or sold comps.
- Stop leading public acquisition with a login wall and no visible signup path.
- Stop maintaining native C2C and eBay as equal primary selling bets without usage evidence.
- Stop activating or marketing dormant grading/counterfeit heuristics as CardSparky AI.
- Stop adding generic Home affiliate tiles, unverified programs, or undisclosed paid exits.
- Stop introducing new raw styles, generic component selectors, or one-off breakpoints while the design-system migration is pending.
- Stop treating community participation as a broadcast channel or copying community text into intelligence systems.

### 5.2 Start

- Finish task #2102 and the broader P0 security/reliability backlog.
- Establish stable user identity, self-service account creation, first-value definitions, and activation/retention instrumentation.
- Define provider/key identity, provenance, completeness, and price-observation models.
- Repair public routes, status codes, canonicals, prerender atomicity, and public analytics.
- Execute the Learn trust reset, claim ledger, canonical curriculum, and clean publishing flow.
- Build the shared compact UI primitives and migrate by feature slice with visual/accessibility tests.
- Build CIC in Denick, starting with a small source registry and cited brief.
- Build a dedicated CardSparky feedback domain only after identity, RBAC, rate-limit, and schema gates pass.
- Run community, subscription, catalog, and affiliate experiments with prewritten stop rules.

### 5.3 Continue

- Continue the education-led collection tracking strategy.
- Continue demand-driven ingestion, but separate product availability from public index eligibility.
- Continue improving Add Cards efficiency and owner-scoped collection workflows.
- Continue eBay as the primary selling attachment after endpoint classification, authorization, throttling, and valuation-label fixes.
- Continue Denick as the reviewed content, intelligence, monetization-control, and planning system.
- Continue manual review for provider mappings, catalog imports, intelligence publication, feedback handoff, and consequential content.

### 5.4 Do not build now

| Item | Decision | Reconsideration gate |
|---|---|---|
| LEGO inside CardSparky | **No-go.** It conflicts with the card-first brand and requires a separate domain model. | None. Even validated LEGO demand should use a separate neutral brand. |
| Production LEGO product | **No-go now.** A capped separate-brand discovery experiment is the maximum responsible commitment. | Written catalog/image/price rights, counsel clearance, and every interview/landing/concierge gate in task #2842. |
| New native marketplace depth/payments | Hold. | Measured C2C liquidity, support demand, legal/payment readiness, and a decision that it outperforms eBay focus. |
| Customer-facing AI grading or counterfeit detection | Do not activate current scaffolding. | Production-grade validated model, claim review, error policy, human appeal, and naming that matches capability. |
| Universal scraper or autonomous catalog agent | Prohibited. | No reconsideration; use authorized provider adapters and human-approved promotion. |
| Autonomous AI publishing or task execution | Prohibited. | No reconsideration; human approval and normal task-start controls remain mandatory. |
| Mass programmatic SEO or auto-translated international pages | Hold. | Quality-gated US cohorts, real demand, local review, compliant data flows, and reciprocal locale architecture. |
| User affiliate/referral/payout program | Do not revive dormant code. | Separate business decision, fresh secure design, tax/payout/fraud/privacy review. |
| Generic semantic search, embeddings, or recommendation AI | Hold. | First-party query logs show deterministic search cannot meet a defined need; privacy/model review passes. |
| Creator CMS/revenue share | Hold. | Core publishing, moderation, attribution, rights, and accounting systems are stable and creator demand is validated. |

The LEGO decision follows the explicit no-go in `docs/2842_CARDSPARKY_LEGO_VERTICAL_FEASIBILITY_12_31_26.md:13-36,417-447,557-568` and its final validation (`docs/CARDSPARKY_TASKS_2842_2845_VALIDATION_12_31_26.md:62-69`).

## 6. 2027 strategic pillars

### 6.1 Technical, security, and reliability

**Objective:** make CardSparky safe to scale and possible to operate from evidence rather than inference.

Priority work:

1. Close task #2102: per-app DB users and grants, per-deployment JWT decisions, old-account retirement plan, history/secret scanning, and backup/restore verification.
2. Remove JWT fallback and fail startup on missing/weak configuration.
3. Classify every mounted eBay endpoint as public webhook, authenticated user, or admin; derive identity from token; add signature checks and rate limits.
4. Add login throttling, global and route-specific rate policies, and a shared limiter where multiple instances run.
5. Upgrade vulnerable dependencies and verify MySQL mode/behavior.
6. Exclude authenticated API responses from service-worker runtime cache and clear caches on logout.
7. Move runtime DDL to reviewed migrations and reduce application DB privileges.
8. Add DB-aware readiness, central error middleware, controlled shutdown, structured logs, request IDs, and alerting.
9. Split unit and integration tests, provision deterministic fixtures, fix the component failure, and turn `validate:all` into a real gate.
10. Automate encrypted/offsite backups and run restore drills with RPO/RTO decisions.

**Gate:** no material acquisition spend until credential/JWT/eBay/service-worker/dependency findings are either closed or accepted by a named security owner with an expiry date.

### 6.2 Data and catalog coverage

**Objective:** improve useful owned-card coverage while making every completeness and value claim auditable.

- Define stable internal set/card identities and generic one-to-many provider identities.
- Separate checklist completeness, owned-card mapping, source coverage, and price presence.
- Populate provenance only from approved provider mappings with retrieval and rights metadata.
- Prioritize the 2,289 demand-queue rows by owned-card impact, then source feasibility and mapping confidence.
- Correct high-impact Manufacturer/Brand/`TotalCards` gaps before broad browse/filter claims.
- Reconcile collisions; never delete based on the six-column collision count alone.
- Model price observations with provider, condition, currency, timestamp, and rights/retention metadata.
- Pilot Baseball/Pokémon first; expand category depth only after source and schema gates.
- Publish indexable pages only when they meet the quality policy from task #2846.

**Gate:** no category may be called comprehensive until a vertical-specific expected checklist, variant policy, source, and reconciliation test pass.

### 6.3 UX, design, accessibility, and icons

**Objective:** make the product feel like one trustworthy system without a high-risk big-bang redesign.

- Adopt one component system with customer-comfortable and workbench-compact density contexts.
- Use navy for primary actions; reserve amber as an accent with accessible foreground treatment.
- Build Button, IconButton, Field, Card, Toolbar, Tabs/SegmentedControl, Dialog, Drawer, and DataTable primitives.
- Fix muted/status/focus contrast, dialog focus behavior, reduced motion, mobile navigation, and touch targets.
- Declare every table’s density and mobile mode.
- Ratchet down raw colors, `transition: all`, inline visual recipes, and generic selectors.
- Use the icon audit’s hybrid: self-hosted SVG plus visible labels in browse contexts; text only in selects, dense tables, reports, and headings.
- Resolve category taxonomy and `YuGiOh`/`Yu-Gi-Oh` compatibility before replacing icon metadata.

**Gate:** migrated reference pages have no critical/serious axe findings, pass keyboard and coarse-pointer checks, and pass light/dark/responsive screenshot review.

### 6.4 Learn Hub and content authority

**Objective:** turn the existing Learn inventory into a sourced, canonical, measurable knowledge system.

Order of work:

1. Hold or rewrite unsupported expert returns, “strong buy,” fabricated social proof, stale pricing, and categorical tax content.
2. Choose apex clean URLs, one publish manifest, one sitemap family, and one canonical source per slug.
3. Fix progress authentication and define completion by content type; exclude tools/news/utility pages.
4. Add owner, reviewer, sources, region, publish/review dates, correction, risk class, and next-review metadata.
5. Build the canonical Start Here, Pricing/Data, Grading/Authentication, Safety, and Storage pillars.
6. Add one quiz engine with versioned attempts, rationales, and meaningful completion.
7. Execute the US-first 2027 vertical calendar: sports, Pokémon, Magic, Yu-Gi-Oh, Lorcana/One Piece, non-sports, seller, creator, stewardship, and records.
8. Use tools and checklists to connect education to first value without distorting content toward monetization.

**Gate:** every published item meets the claim ledger and static/runtime parity requirements in task #2841 (`docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:579-619,621-744`).

### 6.5 Collector Intelligence Center

**Objective:** give CardSparky operators a cited, reviewable source/event system without creating a second CMS.

- Build CIC in Denick.
- Start with a narrow registry of official/approved sources and explicit rights profiles.
- Distinguish source tier from claim confidence.
- Cluster immutable material versions into logical events.
- Produce a cited daily/weekly brief, watchlists, and a knowledge-gap queue.
- Publish only through existing Denick News/Articles/Learn workflows and an acknowledged release-calendar outbox.
- Treat community posts as leads, never sole evidence.
- Treat every fetched field as untrusted; models get no mutating tools.

**First slice:** Panini official plus one manually approved Topps URL; sports product announcement/release-date/date-change events; one release-date watchlist; one cited daily brief; reviewed handoff to Denick news and CardSparky release calendar (`docs/2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:984-1006`).

### 6.6 Authorized Kiro/AI-assisted ingestion

**Objective:** use AI to reduce research and review load without making it the production data plane.

- Research, import, validation, and review use separate agent/MCP roles.
- Deterministic adapters own fetch, parsing, normalization, checksums, idempotency, rate limits, and target routing.
- Raw artifacts are immutable; staging is central; canonical databases use a separate promotion worker.
- Source approval and batch approval are separate human decisions.
- Every approved mapping and batch is checksum-bound.
- Pilot only an existing Baseball or Pokémon `Cards` table, at no more than 5,000 rows.
- Require replay with zero duplicates, complete provenance, three weekly shadow refreshes, and demonstrated restore/rollback.

**Gate:** source rights, generic provenance schema, transaction boundary, least-privilege credentials, backup/restore, and effective Kiro resource isolation all pass before staging real provider data (`docs/2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:913-1044`).

### 6.7 Feedback-to-product pipeline

**Objective:** create a trustworthy feedback loop, not an automatic prompt-to-code system.

- Keep canonical feedback, revisions, votes, comments, moderation, lifecycle, notifications, AI drafts, approvals, and outbox in CardSparky.
- Keep Idea Bucket and Project Tracker artifacts in Denick after explicit handoff.
- Use stable token UID, dedicated roles, shared rate limits, reviewed migrations, immutable events, and reversible human merges.
- AI receives minimized JSON data with no tools or network; exact-hash human approval is mandatory.
- Cross-database handoff uses a transactional outbox and idempotent Denick receipt.
- New Denick tasks start in `Idea`; no hook or agent starts execution.

**Gate:** all ten blockers in task #2844 §22 are resolved, especially stable identity, Denick site/write enforcement, shared limiter, service authentication, retention review, and production schema verification (`docs/2844_CARDSPARKY_FEEDBACK_TO_AI_PIPELINE_DESIGN_12_31_26.md:1150-1167`).

### 6.8 Traffic, SEO, and distribution

**Objective:** earn qualified activations from a small public surface before scaling pages or channels.

- Return real 404/410/301 responses; eliminate homepage-canonical soft 404s.
- Standardize apex and clean public routes.
- Make prerender atomic with manifest/count checks and last-good fallback.
- Create a public product page, signup path, and intent-preserving handoff.
- Add compression, route splitting, public-page analytics, RUM, and bundle budgets.
- Publish five reviewed pillars and at most 200 quality-gated catalog URLs.
- Instrument one page view per screen and first-value funnel events.
- Build a real email consent, confirmation, preference, suppression, unsubscribe, bounce, and complaint lifecycle.
- Use the vetted community portfolio and at most two attributable pilots before broader creator/community spend.

**Gate:** no channel or page type scales on impressions alone. Scale requires quality, activation, retention, attribution, privacy, and cost evidence.

### 6.9 Affiliates and revenue

**Objective:** build recurring revenue without weakening trust or product completion.

- Verify each configured account, approved property, agreement, public ID ownership, market, payout/tax readiness, and permitted link method.
- Add visible proximal disclosure to Active Listings and Deal Finder or temporarily use plain links.
- Consolidate Denick as the control plane and retire duplicate affiliate-card paths only after backup and cutover.
- Validate destinations and exact merchant paths; add program and placement kill switches.
- Create opaque click IDs, network conversion adapters, reversal/settlement imports, and finance reconciliation.
- Pilot eBay high-intent exits and one contextual supplies placement; do not relaunch generic Home affiliate cards first.
- Keep ranking independent from commission and preserve neutral alternatives.

**Gate:** 100% disclosure and approved-link coverage, verified account evidence, end-to-end reconciliation, privacy approval, and neutral product guardrails.

## 7. Portfolio prioritization

### 7.1 Scoring method

Each initiative is scored 1–5:

- **Impact:** 5 is highest expected effect on the 2027 objective.
- **Effort:** 5 is largest delivery burden.
- **Risk:** 5 is highest security, legal, data, or execution risk.
- **Confidence:** 5 is strongest evidence that the initiative addresses a real baseline problem.
- **Dependency burden:** 5 means many unresolved prerequisites.

The **portfolio score** is a sequencing aid, not expected ROI:

`6×Impact + 4×Confidence + 3×(6−Effort) + 3×(6−Risk) + 4×(6−Dependency)`

A lower-scoring initiative may still be mandatory because it is on the critical path.

### 7.2 Scored portfolio

| ID | Initiative | I | E | R | C | D | Score / 100 | Primary owner | Horizon |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| P1 | Reliability, tests, observability, backups, restore | 5 | 4 | 3 | 5 | 1 | 85 | Platform lead + DBA/QA | Now |
| P2 | Task #2102 and security/authorization closure | 5 | 4 | 4 | 5 | 1 | 82 | Security/platform owner | Now |
| P3 | Public routes, canonical, prerender, performance | 5 | 4 | 3 | 5 | 2 | 81 | Platform + growth engineering | Now |
| P4 | Signup, first-value activation, event contract | 5 | 3 | 3 | 4 | 2 | 80 | Product + frontend + analytics | Now |
| P5 | Learn trust reset and five authority pillars | 5 | 4 | 3 | 5 | 3 | 77 | Managing editor + product | Now/Next |
| P6 | Compact UI primitives and accessibility migration | 4 | 5 | 3 | 5 | 2 | 72 | Frontend/design/a11y | Next |
| P7 | Category icon/taxonomy cleanup | 2 | 2 | 2 | 5 | 2 | 72 | Design + frontend + data owner | Next |
| P8 | Catalog identity, provenance, completeness semantics | 5 | 5 | 4 | 5 | 4 | 67 | Data/catalog owner + DBA | Now/Next |
| P9 | Community listening and permission-based distribution | 3 | 2 | 3 | 4 | 3 | 67 | Community/partnership lead | Now/Next |
| P10 | Content distribution and email lifecycle | 4 | 3 | 3 | 4 | 4 | 66 | Growth/editor/CRM | Next |
| P11 | Subscription packaging/price hypothesis tests | 4 | 3 | 3 | 3 | 4 | 62 | Product + analytics + finance | Next/Later |
| P12 | Collector Intelligence Center | 4 | 5 | 4 | 4 | 4 | 57 | Denick platform + editorial ops | Next/Later |
| P13 | Product feedback bounded context | 4 | 5 | 4 | 4 | 4 | 57 | Product + platform + Denick | Later |
| P14 | Quality-gated catalog public pilot | 4 | 4 | 4 | 4 | 5 | 56 | Data + growth + editorial | Next/Later |
| P15 | Authorized Kiro ingestion pilot | 4 | 5 | 5 | 4 | 5 | 50 | Data/platform/security | Later |
| P16 | Affiliate control plane and reconciled pilots | 3 | 5 | 5 | 5 | 5 | 48 | Revenue ops + engineering + legal | Later |

### 7.3 Critical path

```text
Task #2102 + auth/eBay/service-worker/dependency closure
  -> deterministic tests + monitoring + backup/restore
  -> stable UID + signup + activation event contract
  -> public route/status/canonical/prerender foundation
       -> Learn trust reset + canonical publishing -> five authority pillars ---------\
       -> catalog identity/provenance/completeness model -> ≤200 quality-gated catalog-page pilot -+-> first-party acquisition/activation/retention baseline
  -> subscription, community, and affiliate experiments
  -> selective scale based on retained contribution and trust
```

Parallel but gated tracks:

- UI primitives may begin after baseline screenshots/tests, then migrate by feature.
- Community listening may begin immediately; promotional outreach waits for trust and attribution gates.
- CIC may begin after Denick RBAC/source-rights decisions.
- Feedback implementation waits for stable identity and Denick write enforcement.
- Kiro ingestion waits for rights, provenance schema, transaction safety, least privilege, and restore proof.
- Dark History backend health remains a separate ops workstream unless shared infrastructure evidence links it to CardSparky.

## 8. Dependency-aware roadmap

### 8.1 Now, Next, Later

| Horizon | Work | Exit condition |
|---|---|---|
| **Now: days 0–30** | Close/plan P0 security; rerun dependency/test baseline; define backup/RPO/RTO; fix public status/canonical/prerender plan; define signup and first-value path; gain analytics/GSC/Bing access; freeze unsafe Learn claims; add current eBay disclosures or plain-link fallback; choose catalog identity/provenance design. | Named owners, verified current risk register, no known secret literal, task #2102 execution plan, route/status map, approved event dictionary, five content briefs with claim ledgers, and signed catalog semantics decision. |
| **Next: days 31–90** | Implement reliability gates; public product/signup path; five reviewed Learn pillars; real email lifecycle; UI primitive pilots; catalog metadata/provenance migration design; source registry/CIC foundation; community contribution rhythm; affiliate account verification and architecture only. | Public pages pass status/canonical/schema/analytics QA; account flow reaches first value; content manifest and static output match; UI pilots pass a11y; no affiliate pilot without all gates. |
| **Later: days 91–180** | Observe ≤200 catalog pilot; scale content spokes; launch CIC first slice; launch feedback Phase 1 if blockers close; run icon migration; test subscription packaging; run one eBay and one supplies pilot if approved; begin authorized ingestion fixture/shadow work. | At least eight weeks of catalog observation; measured activation/retention baselines; cited brief in use; moderated feedback loop works; affiliate clicks reconcile; no trust/privacy/security regression. |
| **Later: H2 2027** | Scale only successful content/page cohorts; add sports/TCG vertical depth; run Kiro controlled promotion pilot; extend feedback to AI handoff; operationalize winning revenue channels; research one English-language global market. | Repeatable content-to-retained-user path; proven restore and ingestion replay; approved, reconciled net revenue; country-specific readiness before any expansion. |

### 8.2 30-day plan

**Security/reliability**

- Confirm old credential rejection evidence and current `CardApp` grants without recording secrets.
- Inventory active apps and required DB privileges; write the per-app migration/rollback plan.
- Remove JWT fallback; define cross-app SSO boundary; prepare rotation and session-impact plan.
- Re-run tests, dependency audit, and secret/history scan; classify every finding.
- Define automated backup scope, retention, encryption, offsite location, and restore drill.
- Fix or explicitly disable unsafe eBay routes before growth.

**Product/data/content**

- Approve positioning and “not now” list.
- Define signup, first-value, retained-value, and stable-UID contracts.
- Freeze unsafe Learn pages and build claim ledgers.
- Approve clean route/canonical model and catalog indexability policy.
- Approve provider identity/provenance schema direction.
- Capture UI/a11y screenshot baseline and establish no-new-debt lint ratchets.

**Growth/revenue**

- Obtain GA4/GTM/GSC/Bing access and build a 28-day baseline dashboard.
- Remove fabricated newsletter/social proof and fix broken Learn CTA.
- Add proximal affiliate disclosure or use untracked links.
- Verify community rules; begin listening only.

### 8.3 90-day plan

By day 90, CardSparky should have:

- real CI gates for unit tests, integration fixtures, dependency/secret checks, and static publishing;
- DB-aware health, structured error handling, logs, request IDs, monitoring, and a restore-drill result;
- a public product path and self-service registration or a documented alternative with no dead end;
- five sourced pillars: Start Here, Pricing/Data, Grading/Authentication, Safety, and Storage;
- one canonical Learn route and sitemap model with static/runtime parity;
- a working email consent-to-unsubscribe lifecycle;
- shared UI primitives proven on one customer and one admin slice;
- approved catalog identity/provenance/completeness schemas and prioritized demand queue;
- a CIC source registry and manual inbox prototype in Denick;
- no more than two attributable community/creator pilots;
- verified affiliate account decisions, but pilots only if disclosure, privacy, attribution, and reconciliation are ready.

### 8.4 180-day plan

By day 180, CardSparky should have:

- closed or formally accepted all P0 security items, with task #2102 either complete or narrowed to dated residual work;
- demonstrated backup restore and incident/rollback runbooks;
- a measured signup → first-value → 7/30-day retention funnel;
- at most 200 indexable catalog pilot URLs observed for eight weeks;
- Baseball/Pokémon provenance and quality dashboards;
- sports and Pokémon Learn verticals underway according to the editorial calendar;
- CIC’s first cited brief, watchlist, gap queue, and acknowledged release projection;
- a moderated feedback MVP if identity/RBAC gates passed;
- icon migration and initial UI feature-family migration complete;
- one subscription packaging test and, only if approved, one eBay plus one supplies affiliate pilot;
- a go/no-go decision for Kiro shadow ingestion based on rights, staging, and restore readiness.

### 8.5 Full-2027 quarter milestones

| Quarter | Theme | Milestones | Do-not-cross boundary |
|---|---|---|---|
| **Q1: Trust and foundation** | Secure, measure, publish truthfully. | Task #2102 execution; auth/eBay/service-worker/dependency remediation; backups/tests/monitoring; public routes/signup; Learn trust reset; five pillar briefs; event dictionary; UI baseline. | No mass indexing, paid growth, AI production ingestion, or unverified affiliate expansion. |
| **Q2: Authority and activation** | Ship a coherent public-to-product loop. | Five pillars live; email lifecycle; signup/first value measured; UI primitives and first migrations; catalog provenance model; ≤200 page pilot; community/creator pilots; CIC first slice. | No catalog cohort expansion before eight-week evidence; no revenue claim from configured IDs. |
| **Q3: Intelligence and selective depth** | Improve data and content where demand is measured. | Sports/Pokémon/Magic content; queue-driven catalog depth; CIC watchlists/briefs; feedback MVP; icon migration; Kiro fixture/shadow pilot; subscription packaging decision. | No autonomous publishing or promotion; no new category table solely for SEO. |
| **Q4: Retention and validated revenue** | Operationalize proven loops. | Retention improvements; controlled catalog cohort expansion; feedback-to-Denick handoff; Kiro controlled promotion only if gates pass; reconciled affiliate/partnership channels; 2028 global-market decision. | No broad international launch, LEGO build, native marketplace expansion, or revenue scale without positive trust and retained-contribution evidence. |

### 8.6 US-first boundary and global expansion notes

The 2027 operating market is the United States. “Global” in content or data must not imply that US prices, release dates, terms, tax treatment, or consumer rights apply elsewhere.

- Store source currency, region, language/printing, condition, and observation time. Preserve original values when displaying a conversion.
- Model regional set/card variants and provider identities explicitly rather than translating a US record.
- Add a locale only after measured demand, human translation/local review, reciprocal canonical/`hreflang` architecture, and local source ownership.
- Review privacy, cookies/analytics, email, affiliate, consumer, customs, tax, insurance, and marketplace obligations for each country before acquisition.
- Use local creators and communities only after rules and cultural/language review.
- Research Canada, the UK, and Australia as possible English-language next markets after the US loop works. This is a research order from task #2846, not a traffic or revenue forecast (`docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:678-692`).
- Treat region-specific TCG/soccer demand as a later research path. Do not auto-translate or index thousands of pages.

The global go/no-go packet must include first-party demand, local reviewers, data/provider rights, localized support, source/currency/variant handling, and signed legal/privacy/affiliate decisions.

## 9. Owners, capacity, and planning assumptions

### 9.1 Accountable roles

| Role | Accountable decisions |
|---|---|
| Executive sponsor / product owner | Positioning, stop/start decisions, scope, budget, tier/package tests, decision gates. |
| Security/platform lead | Task #2102, auth/JWT, eBay boundaries, dependencies, service worker, incident response. |
| DBA/data platform owner | Grants, migrations, backups/restores, provenance schema, ingestion transactions, data quality. |
| Frontend/design/a11y lead | Component system, responsive behavior, accessibility, icons, visual regression. |
| Catalog/data product owner | Completeness definitions, source mappings, queue priority, correction policy. |
| Managing editor / authority owner | Claim ledger, source review, Learn calendar, corrections, CIC editorial gates. |
| Growth/SEO product lead | Public IA, indexability, GSC/Bing, experiments, distribution, conversion path. |
| Analytics/CRM owner | Event dictionary, attribution, cohort retention, email lifecycle, dashboards. |
| Community/partnership lead | Rules, relationship register, outreach, event/creator pilots, disclosures. |
| Revenue operations / finance | Program evidence, conversion/settlement reconciliation, net contribution, month close. |
| Legal/privacy/subject reviewers | Source/data rights, claims, tax/legal/insurance, privacy, endorsements, global review. |
| QA/release owner | Test gates, static parity, accessibility matrix, rollback and acceptance evidence. |

One person may fill several roles, but every gate needs a named accountable owner and backup.

### 9.2 Rough effort and budget ranges

All figures below are **planning assumptions**, not quotes, commitments, forecasts, or additive totals. Streams overlap and can share people. Internal labor is shown in person-weeks/hours because no loaded labor rate was supplied.

| Workstream | Rough effort assumption | External cash assumption | Basis / caveat |
|---|---:|---:|---|
| Security/reliability closure | 8–14 engineering weeks + 2–4 DBA/QA weeks | $5k–$20k optional security/restore review | Assumes no major architecture rewrite; task #2102 and eBay/auth scope may expand. |
| Public web, signup, analytics, performance | 8–12 engineering weeks + growth/analytics owner | Included in $7.2k–$36k 90-day growth band | Growth report band excludes payroll and major rebuild (`docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:900-935`). |
| Learn authority program | Editor 20–30 h/week; reviewers 4–12 h/week; four core deliverables/month maximum | $1.5k–$6k specialist review in first 90 days | Publish fewer items if source gate fails. |
| Compact UI system | 41–64 engineer-days, about 8–13 weeks for one engineer | Design/a11y review TBD | Direct task #2843 estimate (`docs/2843_CARDSPARKY_COMPACT_UI_DESIGN_STANDARD_12_31_26.md:858-929`). |
| Icon migration | 2–3 engineering days + 3–5 design/research days after assets | Legal review timing/cost TBD | Direct task #2845 estimate (`docs/2845_CARDSPARKY_SPORT_ICON_AUDIT_12_31_26.md:641-660`). |
| Catalog identity/provenance and quality | 12–20 engineering/data weeks + ongoing data owner | Provider, counsel, and data fees unknown | No provider quote or approved source package exists. |
| CIC Phase 0 through Phase 3 | 7–9 engineering/editorial weeks | Source/tooling costs unknown | Based on phase estimates in task #2839 (`docs/2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:862-912`). |
| Kiro ingestion pilot | 6–10 engineering/data/security weeks | Provider/API/storage costs unknown | Assumes one ≤5,000-row existing-table pilot, not platform rollout. |
| Feedback MVP through Denick handoff | 12–20 engineering/product weeks | AI/provider/legal costs unknown | Begin only after task #2844 blockers close. |
| Community program | 5 founder/lead hours/week | $1k–$6k for two capped pilots in first 90 days | Uses task #2840 time budget and task #2846 pilot band. |
| Affiliate foundation | 14–25 engineering/data/analytics weeks + 2–3 security/QA weeks + finance QA across the control plane, link ledger, first adapter, dashboard, and privacy work | Counsel/accounting/CMP/vendor costs unknown | Workstreams may overlap; task #2847 lists component ranges (`docs/2847_CARDSPARKY_AFFILIATE_REVENUE_STRATEGY_12_31_26.md:1171-1199`). |
| LEGO | $0 production budget | Optional discovery cap $750 plus counsel, only if separately reopened | No 2027 CardSparky build allocation. |

**Capacity recommendation:** Q1 requires at least one senior platform engineer, one product/frontend engineer, a part-time DBA/data owner, a managing editor, and explicit analytics and legal/privacy coverage. If that capacity is unavailable, reduce content and feature scope rather than defer security, measurement, or source controls.

## 10. KPI system

### 10.1 Baseline policy

“Unknown” is a valid baseline. Do not backfill invented values. Instrument first, collect at least one full operating cycle, then set targets by cohort and page type.

### 10.2 Reliability and security

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Availability | Successful non-planned requests / eligible requests. | Unknown. | Synthetic checks plus server metrics; define public/API SLOs. |
| API error rate and latency | 5xx rate; P50/P95/P99 by route. | Unknown. | Structured route metrics and request IDs. |
| Release-gate pass rate | Releases passing tests, dependency, secret, static, and a11y gates / attempted releases. | No real `validate:all`; audit tests failed 79/241. | CI split by unit/integration; deterministic fixtures. |
| Critical/high open security findings | Count by severity and age. | Historical exposed password remediated; several audit findings remain unverified closed. | Security register with owner, due date, evidence, exception expiry. |
| Least-privilege coverage | Active apps using approved dedicated DB user and exact grants / active apps. | 0% dedicated per the current task #2102 remediation note; apps share `CardApp`. | Grant inventory and per-app connection verification without logging secrets. |
| Backup/restore readiness | Databases covered by tested backup / in-scope databases; last successful restore age. | App-owned automation and restore proof not established. | Backup job metrics, checksum, offsite retention, quarterly restore drill. |
| Secret hygiene | Tracked-secret findings and history findings. | Current manifest literals removed; full history/current-workspace scan baseline unknown. | Secret scanner on commits, history, images, artifacts, and release. |

### 10.3 Data coverage, quality, and provenance

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Card-depth coverage | Categories with approved card-level catalog / 23 categories. | 2/23. | Catalog registry and source-policy status. |
| Card-bearing sets | Distinct internal set IDs with card rows, by category. | 45 total in Baseball/Pokémon. | Data-quality dashboard; never divide by variation-row total. |
| Owned-card linkage | Owned rows linked to approved catalog identity / eligible owned rows. | 607 / 43,166 raw rows; eligibility unknown. | Define eligible denominator and stable linkage audit. |
| Queue progress | Queue rows by source-resolved, mapped, loaded, reconciled states. | 2,289 rows; 7 `done`, semantics insufficient. | Replace overloaded status with explicit milestones. |
| Metadata completeness | Non-empty Manufacturer, Brand, `TotalCards`, year by category. | Manufacturer/Brand missing about 86%; `TotalCards` missing/zero on 40,640 rows. | Per-category null/quality dashboard and correction workflow. |
| Provenance coverage | Published catalog records with approved provider identity, source, retrieval, rights metadata / published records. | `set_source_map` 0 populated rows in 23 DBs. | Generic provider identity and claim/source ledger. |
| Reconciliation quality | Batches with zero critical validation issues and expected-count reconciliation / promoted batches. | Unknown. | Ingestion run/issue/approval records and replay tests. |
| Price freshness/quality | Price observations within source-specific SLA, with condition/currency/source/time. | Loose-price presence varies; provenance fields incomplete. | Append-only price observations and stale/error flags. |

### 10.4 Activation and retention

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Signup completion | Completed eligible registrations / signup starts. | Unknown; no visible signup on login page. | Funnel events with auth-error reason. |
| Qualified activation | New attributable users completing a defined first-value action / completed signups. | Unknown. | Actions: first card, wishlist save, worksheet save, alert, atomic lesson. |
| Time to first value | Median/P90 from signup to first qualifying action. | Unknown. | Stable UID and server-side timestamps. |
| 7/30-day retained activation | Activated users with a second qualifying action in 7/30 days / activated users. | Unknown. | Cohorts by first-value type and source. |
| Collection depth | Activated collectors reaching 10/50/100 valid holdings, by cohort. | Unknown. | Exclude seed/test accounts; track privacy-safe counts. |
| Core workflow return | Users repeating add/update/value/learn/sell workflow in period. | Unknown. | Event dictionary and dedupe rules. |

### 10.5 Learn and content authority

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Publish parity | Static pages = published manifest = sitemap entries. | 0 articles; one hub URL. | Unexpected zero blocks release or retains last good. |
| Trust metadata coverage | Published items with owner, reviewer, sources, region, last/next review / all published items. | Unknown; current renderer lacks several fields. | CMS-required metadata and lint. Target gate 100%. |
| Consequential-claim coverage | Volatile/consequential claims with primary-source ledger / such claims. | Unknown. | Claim ledger. Target gate 100%. |
| Lesson completion | Atomic lessons completed under content-type rule / lessons started. | Current completion can occur on open; invalid baseline. | Versioned content and dwell/quiz/checklist rules. |
| Learning retention | 7/30-day return after lesson/path start. | Unknown. | Stable progress auth and versioned attempts. |
| Search usefulness | Successful search sessions, reformulations, and zero-result rate. | Unknown; fragmented search. | Unified deterministic search logs without raw PII. |
| Corrections | Corrections per 1,000 views; median time by severity. | Unknown. | Correction workflow and public update history. |

### 10.6 Organic acquisition and distribution

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Valid indexed URLs | Canonical indexable URLs accepted by search engines, by page type. | Unknown. Sitemap contains 5,157 catalog URLs, which is not indexation. | GSC/Bing coverage by cohort. |
| Qualified organic activation | Organic new users completing first value / organic eligible visitors. | Unknown. | Public-page analytics plus stable intent handoff. |
| Page-type usefulness | Article/tool/product action per engaged landing. | Unknown. | Public events and source page type. |
| Catalog QA failure | Reviewed pilot pages failing identity/content gate / reviewed pages. | Captured page-quality concerns; no scored pilot. | Manual review and scorer; stop >20%. |
| Channel activation cost | Total cash plus valued labor / qualified activations, by channel. | Unknown. | UTM/partner IDs and cost log. |
| Email confirmed activation | Confirmed subscribers reaching first value / confirmed subscribers. | No full email lifecycle. | ESP events, suppression, consent version, activation link. |

### 10.7 Community

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Rules-cleared channels | Active channels with current rules, owner, allowed actions / active portfolio. | Directory exists; operational register does not. | Relationship register and quarterly review. |
| Useful contribution rate | Substantive replies accepted without moderation issue / replies. | Unknown. | Manual log; do not store usernames/personal text. |
| Qualified conversations | Non-solicited moderator/host/editor responses and repeat conversations. | Unknown. | Relationship log. |
| Attributable community activation | Qualified activations from permitted links / attributable visits. | Unknown. | UTM and dedicated landing; no retroactive credit. |
| Trust incidents | Warnings, removals, undisclosed links, opt-out breaches. | Unknown. | Target zero unresolved incidents. |

### 10.8 Affiliate and revenue

| KPI | Definition | Known baseline | Instrumentation / first gate |
|---|---|---|---|
| Paid subscribers and ARPPU | Active paid accounts and recognized subscription revenue / paid accounts. | Unknown. Current listed tier prices are $5.99, $12.99, and $27.99, but actual paid accounts were not audited. | Billing export reconciled to accounts and refunds. |
| Disclosure coverage | Affiliate renders with approved proximal disclosure / eligible renders. | Current two eBay exits lack visible disclosure. | Component-level assertion and production monitoring; gate 100%. |
| Approved-link coverage | Links with current account/contract/host/link-version evidence / active links. | 0 verified in audit; IDs configured only. | Denick control-plane evidence; gate 100%. |
| Valid clicks and network match | Valid user clicks; matched network clicks / first-party clicks. | No first-party ledger. | Opaque click IDs and report adapter. |
| Approved net commission | Network-approved commission minus reversals, fees, withholding, and direct operating cost. | Unknown; no forecast support. | Network reports, finance ledger, settlement reconciliation. |
| Subscription net contribution | Recognized subscription revenue minus payment fees, refunds, support, and attributable operating cost. | Unknown. | Billing and support cost allocation. |
| Trust guardrails | Task completion, return rate, retention, complaints, helpfulness for exposed vs holdout. | Unknown. | Experiments with holdout and prewritten stop rules. |

### 10.9 Trust north-star

The recommended trust scorecard is a bundle, not one synthetic score:

- published claims with current primary sources;
- value displays with source/method/time/condition;
- severe corrections and time to resolution;
- privacy/security incidents;
- hidden sponsorship or misleading-rank complaints;
- successful backup restores;
- support contacts caused by inaccurate catalog/value/fee data;
- user-reported helpfulness with reasons.

Do not collapse these into a marketing percentage until the methodology and sample are public and stable.

## 11. Monetization scenarios: hypotheses, formulas, and gates

### 11.1 Principles

- These are **scenario formulas, not forecasts**.
- Ranges are internal planning assumptions, not industry benchmarks.
- Use retained and eligible cohorts, not raw traffic.
- Separate subscription, affiliate, content, and partnership economics.
- Report refunds, reversals, support, legal, content, data, and operations costs.
- No scenario passes if it weakens trust, privacy, editorial independence, or first-value completion.

### 11.2 Subscription scenarios

Current product copy lists Collector at $5.99/month, Premier at $12.99/month, and Elite at $27.99/month (`docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:33-41`). Those prices are current product facts, not evidence of willingness to pay.

**Formula**

`subscription MRR = retained eligible MAU × paid conversion × realized ARPPU`

**Planning range per 1,000 retained eligible MAU**

| Assumption | Low | Base test band | High test band |
|---|---:|---:|---:|
| Paid conversion | 1% | 2.5% | 5% |
| Realized ARPPU after discounts, before fees/refunds | $6 | $10 | $18 |
| Scenario MRR | $60 | $250 | $900 |

This range is not a target or forecast. Test packaging and value proposition only after activation and 30-day retention are measurable. Prefer job-based packages over adding feature clutter. Candidate hypotheses:

- Collector pays for unlimited/expanded tracking, cost basis, history, and provenance.
- Serious collector pays for advanced set progress, exports, alerts, and source-labeled analytics.
- Seller pays for fee-aware eBay workflow and reconciliation.

**Gates:** billing accuracy, clear free-tier promise, cancellation/refund flow, privacy, stable core value, cohort retention, support-cost estimate, and no paywall around safety or source transparency.

### 11.3 Affiliate scenarios

**Formula**

`approved net commission = eligible disclosed views × incremental CTR × network-validated conversion × approved net commission/conversion − reversals − operating cost`

**Planning range per 10,000 eligible disclosed views**

| Assumption | Low | Base test band | High test band |
|---|---:|---:|---:|
| Incremental valid CTR | 2% | 4% | 8% |
| Network-validated conversion | 1% | 2% | 4% |
| Approved net commission per conversion | $1 | $4 | $12 |
| Gross approved commission before program operating cost | $2 | $32 | $384 |

These ranges are deliberately broad and hypothetical. They demonstrate why traffic and configured IDs cannot support a revenue promise.

**Options:**

- First: disclosed eBay Active Listings and Deal Finder, after method and auth fixes.
- Second: contextual storage/shipping supplies, after program approval and content refresh.
- Later: direct grading, release/product, or insurance partnerships only with written terms and specialist review.
- Avoid: generic Home tiles, own-listing monetization, safety/tax/legal conclusions, forum-link rewriting, and first-party checkout placements.

**Gates:** account evidence, exact program terms, 100% disclosure, host allowlist, privacy basis, opaque IDs, end-to-end conversion/reversal/settlement reconciliation, neutral ranking, and product/trust holdouts.

### 11.4 Content and digital-product scenarios

**Hypothesis:** source-backed worksheets, collection exports, advanced paths, and tools can improve subscription conversion or support a small one-time product without turning education into advice.

**Formula**

`net content contribution = purchasers × realized price − refunds − production/update/support/payment cost`

**Planning test bands:** one-time price points of **$9–$39** may be tested for a clearly bounded toolkit only after free educational value exists. Per 1,000 qualified visitors, a 0.5%–3% purchase assumption would produce 5–30 purchases. This is an internal test range, not a forecast or market-rate claim.

Potential products:

- source-labeled comp worksheet and collection records toolkit;
- seller photo/listing/fee checklist bundle;
- advanced stewardship/insurance-question export;
- professional/creator source and disclosure toolkit.

**Gates:** no individualized tax/legal/investment output, accessible export, refund terms, source/update owner, no duplicated paid content that users reasonably expect in a subscription, and evidence of demand.

### 11.5 Partnership scenarios

**Hypothesis:** education sessions, co-created guides, approved integrations, and sourced research can produce fixed-fee or lead-based revenue while growing authority.

**Formula**

`net partnership contribution = contracted cash + recognized approved lead revenue − production − travel − rights − legal − support cost`

**Planning range:** run at most one event/creator pilot and one industry/integration pilot at a time. Use a **$0–$5,000 gross contract test band per pilot** as an internal negotiation cap, not a claim about market rates. Free pilots are acceptable when they create measurable qualified learning and do not transfer user data.

**Gates:** written scope, ownership, review, disclosure, privacy, data/asset rights, cancellation, measurement, correction, and conflict terms. Insurance and regulated claims need specialist clearance.

### 11.6 Revenue decision rules

Approve scale only when:

- recognized or approved net value reconciles to source records;
- retained activation or core task completion is neutral or better than holdout;
- trust complaints, reversals, refunds, and support are inside preapproved limits;
- operations cost is measured, not omitted;
- all account, disclosure, privacy, rights, tax/accounting, and accessibility gates remain current.

Pause immediately for missing disclosure, unverified account ownership, wrong destination, deceptive ranking, security/privacy incident, source-rights uncertainty, broken opt-out, or unexplained finance variance.

## 12. Decision log

### 12.1 Recommendations that can be approved now

| Decision | Recommendation | Owner |
|---|---|---|
| Positioning | Approve education-led card collection tracking as the 2027 core. | Executive/product |
| Goal language | Approve “number one” and recurring/passive revenue as goals with explicit non-guarantee. | Executive/marketing |
| LEGO | Reject in-brand and production build; keep only the gated separate-brand discovery option outside CardSparky. | Executive/product |
| Product focus | Prioritize Learn, collection, transparent value, and eBay attachment; hold native marketplace expansion. | Product |
| Security sequence | Finish task #2102 and architecture P0s before acquisition scale. | Security/platform |
| Public architecture | Use apex clean routes, real status codes, atomic prerender, and a public-to-signup path. | Platform/growth |
| Catalog claims | Adopt separate completeness, mapping, provenance, and pricing states. | Data/product |
| AI boundary | Approve internal no-tools proposal/drafting use only; human approval for publish, promotion, and handoff. | Product/security |
| CIC home | Build CIC in Denick, not a second CardSparky admin CMS. | Product/Denick |
| Feedback home | Keep customer feedback canonical in CardSparky; send approved synthesis to Denick. | Product/Denick |
| Design direction | Adopt two density contexts and the context-sensitive icon hybrid. | Design/frontend |
| Growth | Cap first public catalog pilot at 200 quality-gated URLs and require eight-week observation. | Growth/data |
| Revenue | Validate subscriptions first; affiliate expansion follows account/disclosure/reconciliation gates. | Product/revenue ops |

### 12.2 Decisions requiring validation

| Decision | Required evidence | Gate owner |
|---|---|---|
| Per-app DB grants and JWT topology | Active-app inventory, exact privileges, SSO boundary, rollback and session plan. | Security/DBA |
| Catalog/provider choice | Current official terms, permitted fields/use/storage/redistribution, quotas, costs, deletion obligations. | Data/legal |
| Generic provenance schema | Production schema inventory, collision/uniqueness study, migration/rollback plan. | Data/DBA |
| Public catalog page types | Identity quality, source coverage, user utility, rights, QA, GSC/Bing cohort evidence. | Data/growth/editorial |
| Subscription package/prices | Activation, retention, willingness-to-pay tests, churn/support/refund economics. | Product/analytics/finance |
| Affiliate programs | Account dashboard evidence, accepted contracts, generated links, reporting and payout readiness. | Revenue ops/legal/finance |
| Tax/legal/insurance content | Named qualified reviewer and dated primary-source claim ledger. | Editorial/legal |
| Icon taxonomy and custom symbols | Data-owner definitions, recognition tests, license manifest, legal review. | Data/design/legal |
| Community channels | Current rules, moderator permission, attribution, contribution outcomes. | Community lead |
| CIC source enablement | Rights profile, owner, access method, cadence, retention, source-health controls. | Editorial/data/legal |
| Kiro pilot | Rights, staging schema, MCP isolation, least privilege, transaction and restore evidence. | Security/data |
| Feedback AI/provider | Stable UID/RBAC, provider no-training/retention terms, shared limiter, service auth, privacy schedule. | Product/security/legal |
| International market | First-party demand, local sources, language/cultural review, privacy/email/tax/legal readiness. | Executive/growth/legal |

## 13. Follow-up project backlog

Recommended Project Tracker projects are in rough dependency order. After the Public Web and Activation Foundation, Learn Authority and Catalog Identity are parallel branches that must converge before acquisition scale. Task IDs should be assigned by Project Tracker; none are created by this document.

| Order | Proposed project | Task groups | Acceptance gate |
|---:|---|---|---|
| 1 | **CardSparky 2027 Security and Reliability Closure** | Task #2102 update; per-app grants; JWT startup/rotation; eBay route matrix; login/global limits; dependency updates; service-worker privacy; migrations; health/errors; backups/restores; CI. | No open Critical; all High items closed or time-bound accepted; restore demonstrated; release gates green. |
| 2 | **CardSparky Public Web and Activation Foundation** | Status/redirect map; clean apex routes; atomic prerender; product page; signup; intent return; analytics/RUM; compression/splitting; email lifecycle. | Public route QA, first-value funnel, canonical/sitemap parity, unsubscribe/suppression test. |
| 3 | **CardSparky Learn Authority and Publishing 2027** | Trust cleanup; claim ledger; canonical routes; CMS metadata; progress/auth; quiz engine; five pillars; monthly calendar; correction process. | 100% metadata/claim coverage, static/runtime parity, five reviewed pillars, no unsafe claims. |
| 4 | **CardSparky Catalog Identity, Provenance, and Quality** | Generic provider identities; completeness states; price observations; metadata cleanup; queue semantics; correction workflow; rights registry. | Approved schema/migration, source-policy records, category dashboard, no unsupported completeness claims. |
| 5 | **CardSparky Compact UI and Accessibility System** | Tokens/layers; primitives; customer/admin pilots; buttons/forms/dialogs; tables/cards; responsive/a11y; lint/visual gates. | Task #2843 acceptance matrix passes on migrated reference pages. |
| 6 | **CardSparky Category Taxonomy and Icon Migration** | Category definitions; aliases; asset/license manifest; recognition tests; SVG registry; text-only dense contexts; static output. | Exactly 23 outcomes, no duplicate map, ambiguous icons pass or use text, AT/mobile tests pass. |
| 7 | **Denick Collector Intelligence Center MVP** | Source registry; inbox; event versioning; citations; watchlist; daily brief; gap queue; publication outbox; observability. | Cited first slice publishes through reviewed destinations; no model tool/action; reconciliation works. |
| 8 | **CardSparky Moderated Product Feedback** | Stable UID/RBAC; schema/events; submit/moderate/vote/comment/follow/report; notifications; duplicate/merge. | Phase 1/2 identity, moderation, merge, abuse, and privacy tests pass. |
| 9 | **CardSparky Authorized Data Ingestion Pilot** | Source policy; MCP roles; raw/staging; validation; approval; promotion; ≤5k-row shadow/pilot; replay/rollback. | Complete provenance, zero duplicate replay, three shadow refreshes, restore/rollback demonstrated. |
| 10 | **CardSparky Feedback AI and Denick Handoff** | No-tools drafts; schema/risk scan; exact-hash approval; outbox; Denick receipt; reconciliation. | Adversarial suite passes; exactly-once effect; no customer identity crosses; tasks remain `Idea`. |
| 11 | **CardSparky Community and Partnership Growth Pilot** | Relationship register; weekly listening; source-backed asset; moderator outreach; creator/event pilots; attribution. | Zero unresolved moderation/disclosure issues; every paid/time-heavy channel has continue/stop decision. |
| 12 | **CardSparky Monetization Trust Foundation** | Program evidence; disclosures; control plane; link validation; click ledger; conversion/reversal/settlement adapter; dashboard; privacy/finance. | 100% disclosure/approved links, end-to-end reconciliation, kill switches, finance sign-off. |
| 13 | **CardSparky Subscription Packaging Experiments** | Cohort baseline; package hypotheses; paywall rules; pricing tests; cancellation/refund; net-contribution model. | Powered or pre-registered test, retained activation guardrails, support/refund economics, explicit decision. |
| 14 | **CardSparky Quality-Gated Organic Catalog Pilot** | Score candidates; manual review; static templates; schema correction; sitemap cohort; eight-week search/activation review. | ≤200 pages, score ≥80, QA failure ≤20%, no soft 404/duplicate canonical, scale decision recorded. |

## Appendix A. Source-report map

All reports and validation artifacts below were read for task #2848.

| Task/report | Roadmap contribution | Key sections |
|---|---|---|
| `docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md` | Architecture, security, reliability, tests, dependencies, operations. | Executive/baseline `:12-119`; findings `:121-240`; remediation `:251-277`. |
| `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md` | Catalog counts, data quality, completeness semantics, provider/provenance gates, ingestion phases. | Baseline `:15-105`; quality `:107-160`; rights/provenance `:162-213`; roadmap `:215-252`. |
| `docs/2836_CARDSPARKY_UX_ACCESSIBILITY_REVIEW_12_31_26.md` | Navigation, design inconsistency, responsive and accessibility findings, quick wins, system plan. | Executive `:17-52`; UX `:54-177`; a11y `:179-280`; plan `:317-414`. |
| `docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md` | Positioning, personas, trust risks, strengths, stop/start/continue. | Executive/product `:17-55`; personas `:57-103`; positioning/risks `:105-145`; decisions `:146-169`. |
| `docs/CARDSPARKY_AUDIT_REPORTS_VALIDATION_REVIEW_12_31_26.md` | Independent corrections and final validation for #2834–#2837. | Final correction status and checklist `:3-30`; historical reproduction detail underlying the corrections `:71-134`. |
| `docs/2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md` | Safe AI/ETL boundaries, staging, provenance, approval, pilot and acceptance gates. | Recommendation/current state `:10-60`; architecture `:104-260`; ETL/provenance `:357-680`; pilot/gates `:911-1044`. |
| `docs/2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md` | CIC ownership, taxonomy, source tiers, briefs, publishing, rights, phases, first slice. | Decision/current state `:8-189`; model/workflows `:190-473`; phases/gates `:768-1006`. |
| `docs/2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md` | Vetted US-first community portfolio, ethics, 30/90 plan, time budget, KPIs. | Portfolio/sources `:13-165`; ethics/plan `:166-270`; measurement `:389-464`. |
| `docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md` | Learn inventory, trust reset, taxonomy, claim ledger, editorial calendar, metrics, blockers. | Baseline `:10-244`; taxonomy `:245-397`; standards/backlog `:579-649`; calendar/metrics/gates `:650-782`. |
| `docs/CARDSPARKY_TASKS_2838_2841_VALIDATION_12_31_26.md` | Final validation of #2838–#2841 and correction resolution. | Verdicts `:8-18`; correction evidence `:19-58`; final statuses `:59-78`. |
| `docs/2842_CARDSPARKY_LEGO_VERTICAL_FEASIBILITY_12_31_26.md` | Explicit LEGO no-go, separate-brand gated discovery, costs, rights, decision matrix. | Decision `:13-37`; model/rights `:65-260`; economics/risks `:287-447`; experiment/final `:448-568`; blockers `:627-637`. |
| `docs/2843_CARDSPARKY_COMPACT_UI_DESIGN_STANDARD_12_31_26.md` | Compact/customer density system, components, migration, test gates, effort. | Decision/audit `:10-223`; standard `:224-675`; migration/tests/phases `:770-929`; acceptance `:930-1014`. |
| `docs/2844_CARDSPARKY_FEEDBACK_TO_AI_PIPELINE_DESIGN_12_31_26.md` | Feedback ownership, trust boundaries, state/RBAC, no-tools AI, outbox, phases, blockers. | Decision/current state `:8-169`; controls/model `:169-436`; analytics/phases/tests `:983-1149`; blockers/recommendation `:1150-1167`. |
| `docs/2845_CARDSPARKY_SPORT_ICON_AUDIT_12_31_26.md` | Context-sensitive SVG/text decision, taxonomy issues, accessibility, migration/effort. | Decision/inventory `:13-142`; evaluation/options `:143-345`; migration/acceptance `:509-660`. |
| `docs/CARDSPARKY_TASKS_2842_2845_VALIDATION_12_31_26.md` | Final validation of #2842–#2845. | High-level review `:14-33`; corrections `:34-61`; final verdicts `:62-79`. |
| `docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md` | Public technical audit, programmatic quality gates, growth roadmap, KPIs, staffing/budget. | Decision/baseline `:11-118`; quality/analytics `:121-443`; roadmap/KPIs/budget `:693-963`. |
| `docs/2847_CARDSPARKY_AFFILIATE_REVENUE_STRATEGY_12_31_26.md` | Affiliate topology/findings, control plane, scenarios, placement policy, roadmap, gates. | Decision/current state `:27-189`; findings/programs `:467-584`; architecture/trust `:585-962`; scenarios/roadmap/KPIs/cost/gates `:963-1353`. |
| `docs/CARDSPARKY_TASKS_2846_2847_VALIDATION_12_31_26.md` | Reproduced SEO/affiliate evidence and final report validation. | Final status `:11-45`; SEO evidence `:78-189`; affiliate evidence `:210-315`; final gate `:336-338`. |

## Appendix B. Implementation-risk register

| Risk | Likelihood | Impact | Early signal | Mitigation / stop rule | Owner |
|---|---|---|---|---|---|
| Shared `CardApp` credential expands blast radius | High until task #2102 closes | Critical | One app can access unrelated DBs | Per-app users, exact grants, scan, old-account retirement, tested rollback. | Security/DBA |
| JWT fallback or shared secret enables forged/cross-app tokens | Medium | Critical | Missing env starts successfully; token accepted across unintended app | Fail startup, define SSO boundary, rotate, test old-token rejection. | Security/platform |
| eBay routes expose mutable/admin operations | High based on audit | High | Anonymous or wrong-role access succeeds | Route matrix, token-derived identity, signature checks, rate limits; disable until fixed. | Platform |
| No tested restore causes unrecoverable data loss | Medium | Critical | Backups absent/stale; restore never completed | Automated encrypted offsite backups and quarterly drills; no migration without backup. | DBA/ops |
| Catalog “complete” claim is false | High without semantic change | High | `full` used without expected checklist | New states, source-backed denominator, reconciliation, visible limitations. | Catalog owner |
| Provider rights or access changes | Medium | High | Terms, quota, schema, or access failure | Rights registry, adapter isolation, pause circuit, deletion/termination plan. | Data/legal |
| AI source text manipulates workflow | Medium | High | Model suggests tools, URLs, approvals, destinations | Structured data, no tools, strict schema, inert output, adversarial tests, human gate. | Security/product |
| Public build removes content during upstream failure | High in current behavior | High | Manifest unexpectedly zero; file count drops | Staging build, count delta gate, last-good retention, atomic promotion. | Platform/QA |
| Programmatic pages create low-value/duplicate index | High if scaled now | High | QA failures, soft 404, duplicate canonical, non-indexed cohort | ≤200 pilot, score gates, eight-week observation, cohort stop rules. | Growth/data |
| UI migration breaks dense workflows | Medium | High | Screenshot diffs, action latency, table regression | Opt-in components, customer/admin pilots, visual/a11y/functional tests. | Frontend/QA |
| Learn content creates legal/tax/investment trust harm | High for current unsafe pages | High | Unsupported return/tax/fee statement published | Hold content, claim ledger, qualified review, correction SLA. | Editor/legal |
| Feedback exposes user data or creates wrong tasks | Medium | High | Mutable owner key, viewer writes, duplicate handoff | Stable UID/RBAC, minimization, outbox/idempotency, `Idea` state, privacy tests. | Product/platform |
| Affiliate ranking or disclosure harms trust | High if expanded now | High | Missing disclosure, complaint, task completion decline | 100% disclosure, neutral ranking, holdout, immediate pause. | Revenue ops/product |
| Community promotion triggers moderation backlash | Medium | Medium | Warning, deletion, low-quality replies | Listen first, permission, 80% no-link replies, stop on warning. | Community lead |
| Measurement double-counts or includes PII | Medium | High | Duplicate page views, raw owner/email/query in events | Event schema, DebugView QA, PII lint, consent and access controls. | Analytics/privacy |
| Scope exceeds team capacity | High | High | Parallel half-built systems, rising defects, stale reviews | Critical-path sequencing, WIP limits, stop projects at gates, reduce volume. | Executive/product |
| Dark History health distracts CardSparky work | Medium | Medium | Shared incident repeatedly interrupts roadmap | Separate owner/runbook; link only if shared dependency evidence exists. | Ops/executive |

## Appendix C. Architecture and data-flow summary

### C.1 Current product flow

```text
Public/static pages and SPA shell
  -> sign-in/guest boundary
  -> React application
  -> Express API (`server.js` + 8 mounted routers)
  -> Auth / IndCards / category databases / eBay and content integrations

Denick
  -> public content and Learn APIs
  -> CardSparky Home and Learn runtime/prerender
  -> Project Tracker and Idea Bucket
```

Main current weaknesses are the login-first public path, monolithic API, shared DB privileges, runtime DDL, fragmented static publishing, mutable display-name identity in some paths, and incomplete observability (`docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:31-76,173-240`; `docs/2846_CARDSPARKY_TRAFFIC_SEO_DISTRIBUTION_STRATEGY_12_31_26.md:121-388`).

### C.2 Target content and intelligence flow

```text
Approved primary sources / manual captures / approved feeds
  -> Denick CIC source registry and fetch runs
  -> immutable source items and event versions
  -> deterministic classification + optional no-tools draft
  -> human evidence/rights/editorial approval
  -> Denick News / Articles / Learn
  -> atomic CardSparky static build and runtime content
  -> public answer -> signup -> first-value action
```

### C.3 Target catalog ingestion flow

```text
Approved source policy
  -> versioned provider adapter
  -> immutable raw artifact
  -> deterministic parse/normalize
  -> central staging + validation issues
  -> approved provider/set mapping
  -> exact-batch human approval
  -> separate promotion worker + transaction
  -> category `Cards` table + reconcilable queue state
  -> quality dashboard and correction history
```

Kiro can research, request bounded samples, explain validation, propose mappings, and prepare review packets. It cannot approve rights/mappings/batches or write canonical databases.

### C.4 Target feedback flow

```text
Signed-in member
  -> CardSparky feedback domain
  -> moderation / lifecycle / duplicate review
  -> immutable source snapshot
  -> no-tools structured AI draft
  -> exact-hash human approval
  -> transactional outbox
  -> idempotent Denick receipt
  -> Idea Bucket or Project Tracker item in `Idea`
  -> normal human task-start process
```

### C.5 Target monetization flow

```text
Denick program/account/contract/placement control plane
  -> signed/versioned public-safe manifest
  -> CardSparky disclosed placement resolver
  -> direct approved link or allowed first-party redirect
  -> minimal opaque first-party click ledger
  -> network report/webhook/controlled import
  -> conversion/reversal/settlement reconciliation
  -> finance + trust + experiment dashboard
```

No browser event creates money. No network sub-ID contains user, card, collection, or exact-referrer data.

## Appendix D. Content taxonomy summary

Every authority item should carry controlled dimensions:

- **Pillar:** foundations; sports; TCG; non-sports; anatomy/rarity; grading/authentication; pricing/data; buying; selling; stewardship; safety; compliance; creator/business; product education.
- **Vertical:** all; named sport; Pokémon; Magic; Yu-Gi-Oh; Lorcana; One Piece; other TCG; entertainment/non-sports.
- **Level:** Beginner, Intermediate, Expert. “All” is audience scope, not level.
- **Intent:** learn, identify, compare, calculate, verify, buy, sell, preserve, troubleshoot, current update.
- **Format:** pillar, article, reference, checklist, case study, tool, quiz, glossary, release/update, path.
- **Volatility:** evergreen, annual, quarterly, monthly, event-driven.
- **Region:** US federal, US state-dependent, global, or named market.
- **Risk:** ordinary, money/market, grading/authentication, legal/tax, safety/scam, youth/privacy.
- **Lifecycle:** idea, brief, draft, fact-check, specialist review, SEO/a11y review, scheduled, published, refresh due, archived, redirected.

Recommended 2027 sequence:

1. Start Collecting and exact-card identification.
2. Pricing, comps, uncertainty, and source literacy.
3. Grading, authentication, condition, and scam safety.
4. Storage, inventory, disaster, and insurer questions.
5. Baseball and multi-sport ecosystems.
6. Pokémon, Magic, Yu-Gi-Oh, Lorcana, One Piece, and other TCG identity.
7. Non-sports, creator ethics, responsible selling, and records.

The detailed January–December calendar remains authoritative at `docs/2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md:650-674`.

## Appendix E. Community portfolio

Use the smallest balanced portfolio and a five-hour weekly cap.

| Portfolio lane | Initial channels | Role in 2027 | Operating rule |
|---|---|---|---|
| Sports collector forums | Sports Card Forum, Net54 | Listen; contribute specific evidence/experience. | No cold product links; respect section rules and transaction caveats. |
| Sports media | Sports Card Nation, Sports Cards Live | Listen; pitch one useful sourced topic after 30 days. | Disclose CardSparky; no generic founder pitch or market-leadership claim. |
| Trade/collector news | Sports Collectors Daily, ICv2 | Monitor; offer source-backed education/data methods. | Separate first-party announcements from independent reporting. |
| Pokémon | Elite Fourum, PokéBeach, official Pokémon community | Listen; contribute carefully. | Protect minors; no unsolicited DMs/data capture/off-platform migration. |
| Magic | Limited Resources, MTGGoldfish, DailyMTG | Listen; contribute education only where relevant. | Current rules/product facts come from official sources. |
| Other TCG official | Yu-Gi-Oh, Lorcana, One Piece, Flesh and Blood official news/play | Monitor product/policy/event changes. | First-party source, not open promotional channel. |
| Seller operations | eBay Community Selling, TCGplayer Seller | Listen; give platform-neutral workflow help. | No implied endorsement, scraping, or support-thread lead generation. |
| Events | NSCC, Collect-A-Con, regional shows, Philly Non-Sports, Gen Con/Origins | Attend/listen; test education before sponsorship. | Written organizer approval for demos, data capture, filming, giveaways. |
| Industry relationships | GAMA and verified organizations | Verify access and pursue specific partnerships later. | Membership/page availability is not permission or endorsement. |

Cadence: official scan 45 minutes, media 60, community listening 60, helpful replies 60, outreach 45, planning/measurement 30. Stop or change channels that consume more than two hours/quarter without a documented learning, relationship, or qualified activation outcome.

## Appendix F. Experiment backlog

| Priority | Experiment | Hypothesis | Primary metric | Guardrails / decision gate |
|---:|---|---|---|---|
| 1 | Public product page vs login-first | Showing value before auth improves qualified signup. | Signup completion to first value. | Auth errors, support, trust; ship only with activation gain. |
| 2 | First-value CTA | “Add your first card” outperforms generic “Start collecting.” | First card added and time to value. | Signup completion and data-quality errors. |
| 3 | Five Learn pillars | Sourced pillars create useful organic and product actions. | Article → tool/first value. | Correction rate, static parity, source coverage. |
| 4 | Pricing worksheet | Transparent worksheet improves confidence and activation. | Worksheet completion/save and later collection action. | Calculation/source defect stops immediately. |
| 5 | Catalog context panel | Source/as-of/condition improves useful catalog actions. | Track/wishlist/search action per landing. | Confusion/support/correction and latency. |
| 6 | ≤200 page catalog cohort | Quality-gated pages outperform thin volume. | Valid indexation plus useful activation. | QA >20% or diagnostic non-index/duplicate/soft-404 >40% pauses scale. |
| 7 | Customer/admin density pilots | Two context defaults improve scan efficiency without accessibility loss. | Task time/error and preference. | A11y, target, visual, workflow regression. |
| 8 | Beginner email offer | Exact-card checklist improves confirmed opt-in to activation. | Confirmed opt-in → first value. | Complaint, bounce, unsubscribe, consent. |
| 9 | Community answer format | Complete answer plus optional resource earns trust better than link-led posts. | Accepted engagement and qualified visits. | Any moderator warning stops the test. |
| 10 | Subscription packaging | Job-based package improves paid conversion among retained users. | Retained paid conversion and net contribution. | Churn, refunds, support, core retention. |
| 11 | eBay affiliate pilot | Disclosed high-intent links produce reconciled net commission without harming pricing tasks. | Approved net commission and task completion. | 100% disclosure, account/reconciliation, trust/retention holdout. |
| 12 | Supplies pilot | Contextual storage/shipping links produce useful purchases without editorial bias. | Approved net commission per eligible view. | Neutral ranking, current content, page speed, complaints. |
| 13 | CIC first slice | Cited source/event workflow reduces operator research time and correction risk. | Brief usefulness, time to reviewed action, citation coverage. | No unsupported claim, no tool action, source health. |
| 14 | Feedback duplicate suggestions | Advisory suggestions reduce duplicate submissions without hiding valid opposing requests. | Duplicate deflection and moderator precision. | No automatic merge; hidden/private items never leak. |
| 15 | Kiro shadow ingestion | Deterministic pipeline plus review reduces import labor safely. | Valid rows, review time, replay duplicates. | ≤5k rows, complete provenance, zero duplicate replay, no critical issue. |
| Parked | Separate-brand LEGO discovery | A specific unmet set-collector job passes rights and behavior gates. | Task #2842 interview, landing, concierge thresholds. | $750 cap excluding counsel; no production code; all rights gates mandatory. |

## Appendix G. Blockers and assumptions at approval time

### G.1 Current blockers

- Task #2102 is open; current shared `CardApp` use is not the desired least-privilege end state.
- JWT fallback remains in CardSparky source.
- The audit’s eBay authorization, service-worker privacy, dependency, test, backup, health, and runtime-DDL findings have no closure evidence in the reviewed task set.
- Stable production UID semantics and production-user/seed-user classification are not fully verified.
- No current provider rights package, populated provenance map, or comprehensive checklist denominator is approved.
- Denick Learn site 1 had no published articles/paths at the evidence date.
- No GSC/Bing/GA4/CRM/billing/revenue export was supplied for this roadmap.
- No real email send, suppression, preference, or unsubscribe system was verified.
- Affiliate account approval, accepted agreements, conversion reports, settlements, and payouts were not verified.
- Qualified tax/legal/insurance reviewers and ongoing source owners are not named.
- CIC, Kiro ingestion, and feedback designs are proposals, not implemented systems.
- Dark History backend health remains a separate operations issue.

### G.2 Planning assumptions

- The 2026-12-31 report baselines remain directionally useful, but implementation projects will rerun current-state tests.
- One senior engineer can sustain only a few parallel initiatives; portfolio WIP must be capped.
- Four core content deliverables per month is a maximum, not a quota.
- Public catalog pilot scale remains ≤200 URLs until eight-week evidence supports a change.
- Budget ranges exclude internal payroll and are not additive.
- Monetization ranges are scenario inputs, not forecasts.
- US-first remains the scope through at least the first validated acquisition and retention loop.

## 14. Approval recommendation

Approve the roadmap with four immediate authorizations:

1. Fund and staff the Security and Reliability Closure project.
2. Approve the education-led collection-tracker positioning and explicit no-build list.
3. Start the Public Web/Activation foundation, then run the Learn Authority and Catalog Provenance projects as parallel branches that converge before acquisition scale.
4. Authorize community listening and revenue/account verification, but no material growth or monetization scale until their gates pass.

Do not approve a LEGO build, mass catalog indexing, native marketplace expansion, autonomous AI workflow, or affiliate placement expansion in the same decision.
