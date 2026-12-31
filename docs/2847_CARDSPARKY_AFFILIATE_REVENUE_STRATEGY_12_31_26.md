# CardSparky Task #2847 — Affiliate Revenue Audit and Strategy

**Project Tracker:** Project 148, task #2847  
**Audit date / external-source access date:** 2026-12-31  
**Deliverable:** Read-only audit and recommendations  
**Code, database, tracker, account, and deployment changes:** None

This audit covers the current CardSparky repository, the relevant central content and affiliate
management implementation in Denick, and safe public GET checks. It separates three concepts
that current code calls “affiliate”:

1. **outbound merchant monetization** such as eBay Partner Network (EPN), Amazon Associates,
   or a TCGplayer partner link;
2. **affiliate/promotional cards**, which are centrally or locally managed content records with
   outbound URLs; and
3. **CardSparky user-referral programs**, which would pay CardSparky users for referred users or
   sales and are not the same business model as merchant affiliate revenue.

External claims use official first-party pages listed in §19. Every external source was accessed
**2026-12-31**. Source material is paraphrased. No rate, CardSparky approval, account standing,
eligibility, attribution window, or payable conversion is claimed unless the evidence reviewed
establishes it. A public tracking identifier proves only that a value is configured; it does not
prove an approved or active commercial account.

---

## 1. Executive decision

### Recommendation

**Do not expand placements yet. First consolidate the implementation, add visible disclosures to
the two current eBay buyer exits, verify each account directly, and establish first-party click and
network conversion reconciliation. Then run one eBay pilot and one supplies pilot with explicit
stop rules.**

CardSparky has useful pieces, but it does not yet have a unified affiliate revenue system:

- Runtime tracking settings are centrally editable in Denick and successfully reach CardSparky.
- Two buyer-facing eBay exits append EPN parameters and placement-level `customid` values.
- The Home page can render centrally managed promotional cards.
- Legacy grading and storage pages can render a second, local affiliate-card feed.
- Denick has an editor-gated Affiliate Manager.

The current implementation does **not** provide:

- verified program/account status;
- complete, proximal disclosures on the live eBay exits;
- first-party affiliate click records;
- unique click IDs that can be reconciled to conversions;
- conversion, reversal, settlement, or payout ingestion;
- an affiliate revenue dashboard;
- consent-aware affiliate analytics or a documented retention schedule;
- campaign, creative, offer, experiment, or link-version records;
- destination and scheme validation;
- one source of truth for affiliate cards; or
- tests for link construction, disclosure presence, attribution, or conversion deduplication.

### Current commercial reality

On 2026-12-31, safe public checks found:

- `https://cardsparky.com/api/affiliate/config` returned non-empty values for Amazon, eBay, and
  TCGplayer.
- `https://cardsparky.com/api/affiliate/cards` returned `[]`.
- `https://denick.com/api/content/public/1` returned the same three tracking settings but an empty
  `affiliates` array.
- `https://cardsparky.com/api/affiliates?site_id=1` returned HTTP 400 because the separate
  Affiliates database was not configured.

The public values were:

| Key | Public value observed 2026-12-31 | Interpretation |
|---|---|---|
| Amazon | `cardsparky-20` | Public tracking tag; ownership, approval, and standing not verified. |
| eBay | `5339291158` | Public campaign value used as EPN `campid`; ownership, approval, and standing not verified. |
| TCGplayer | `https://partner.tcgplayer.com/gRjY40` | Public partner URL; network, deep-link syntax, approval, and standing not verified. |

With the public eBay value loaded, the two current final URL shapes are:

```text
{itemWebUrl}{?or&}mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339291158&toolid=10001&mkevt=1&customid=ActiveListings
{itemWebUrl}{?or&}mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339291158&toolid=10001&mkevt=1&customid=DealFinder
```

These are public tracking values, not credentials. CardSparky’s own source describes the values as
public tags (`/Users/endimac/cardsparky/src/config/affiliate.js:4-8`), and the public endpoint emits
them by design (`/Users/endimac/cardsparky/server.js:2941-2971`).

The only current source call sites that apply any of those runtime values are the eBay Active
Listings link and Wishlist Deal Finder link
(`/Users/endimac/cardsparky/src/components/EbaySearchResults.jsx:252-254`;
`/Users/endimac/cardsparky/src/pages/tools/ToolsDealFinder.jsx:48-56`). The Amazon, general eBay
search, and TCGplayer builders have no current caller. The public values and parameterized eBay
links do not establish that CardSparky is approved, in good standing, or receiving commissions.
No network account or report was inspected.

### Rollout order

1. **0–30 days: control and compliance.** Verify accounts and contracts, fix disclosures, select a
   canonical store, add link/destination validation, define the privacy posture, and establish a
   measurement baseline. Pause any program that cannot be verified.
2. **31–90 days: narrow pilots.** Run an eBay high-intent pilot and one supplies program pilot,
   each with holdout or baseline comparison, one placement family, and prewritten stop criteria.
3. **91–180 days: reconcile and selectively expand.** Add conversion imports, reversal and payout
   reconciliation, dashboards, and only the placements that preserve user trust and produce
   verified net commission.

No revenue forecast is supportable from the reviewed evidence. Section 12 states hypotheses and
measurement formulas, not predicted revenue.

---

## 2. Scope, method, and limits

### In scope

- Current affiliate implementations, endpoints, table assumptions, hooks, components, config
  sources, outbound eBay URLs, disclosures, click/attribution/conversion behavior, admin surfaces,
  and duplicate/dormant paths in CardSparky.
- The relevant Denick content and central affiliate configuration implementation.
- Safe public GET checks of CardSparky and Denick.
- Current official public pages for EPN, Amazon Associates, TCGplayer/Impact, supplies, grading,
  insurance, and other relevant merchant categories.
- Recommended architecture, controls, revenue hypotheses, placements, roadmap, KPIs, effort,
  review gates, and stop criteria.

### Out of scope

- Logging into EPN, Amazon, Impact, TCGplayer, or another merchant/network account.
- Claiming or testing a commission-bearing purchase.
- Applying to a program, accepting terms, vendor outreach, or negotiating a contract.
- Live database inspection or mutation.
- Legal, tax, privacy, insurance, or accounting advice.
- Code, schema, Project Tracker, account, configuration, or deployment changes.

### Evidence method

The audit used tracked-source search, line-by-line review of relevant files, route-mount review,
schema/migration comparison, Git history for dormancy context, and public unauthenticated GETs.
Secrets in environment files were not printed. Public affiliate identifiers were observed only via
public endpoints. Build artifacts and historical planning documents were treated as supporting
context, not as proof of live behavior.

### Confidence

- **Observed:** directly supported by current source or a public response on 2026-12-31.
- **Verified public program:** an official page describes a program or partnership path, but
  CardSparky’s participation remains unknown.
- **Hypothesis:** a revenue or placement proposition to test.
- **Gate:** an item that must be confirmed by the named owner before launch.

---

## 3. Current-state topology

```text
Denick editor
  ├─ tex7275_Content.affiliate_settings
  │    └─ GET denick.com/api/content/public/1
  │         └─ CardSparky GET /api/affiliate/config (10-minute server cache)
  │              └─ mutable frontend config
  │                   ├─ eBay Active Listings link [used]
  │                   ├─ eBay Deal Finder link [used]
  │                   ├─ eBay search link builder [unused]
  │                   ├─ Amazon search link builder [unused]
  │                   └─ TCGplayer wrapped-link builder [unused]
  │
  └─ tex7275_Content.affiliate_cards
       └─ GET denick.com/api/content/public/1
            └─ CardSparky Home “Shop & Grade” [feed empty on audit date]

CardSparky tex7275_Auth.affiliate_cards
  └─ GET /api/affiliate/cards
       ├─ Learn / Card Grading [feed empty on audit date]
       └─ Learn / Storing Cards [feed empty on audit date]

CardSparky tex7275_Affiliates.affiliate_cards assumption
  └─ GET /api/affiliates [database not configured on audit date]

Unmounted user-referral code
  └─ routes/affiliate.js + affiliateService.js + two incompatible migration families
```

This topology has a functioning central tracking-ID chain but three affiliate-card paths and two
unrelated referral-program schema families. It has no outbound affiliate event or conversion
ledger.

---

## 4. Complete implementation inventory

### 4.1 Runtime config and link builders

| Surface | Current behavior | Evidence | Status / issue |
|---|---|---|---|
| Frontend startup | Calls `loadAffiliateConfig()` without awaiting it before rendering. | `/Users/endimac/cardsparky/src/main.jsx:1-10` | Active. Mutable config means later renders see the result, but a startup race or outage can produce untracked links during that page load. There is no retry or readiness state. |
| Runtime config object | Seeds Amazon, eBay, and TCGplayer from `VITE_*` build values, then fetches `/api/affiliate/config` once. | `/Users/endimac/cardsparky/src/config/affiliate.js:14-38` | Active. At audit time, the reviewed local/production env files set `AFFILIATE_SITE_ID` and did not contain the three `VITE_*` fallbacks; no values were copied into this report. A cold Denick outage therefore falls through to plain links under that observed configuration. |
| CardSparky config endpoint | Fetches Denick public content for `AFFILIATE_SITE_ID` (default `1`), caches a successful response for 10 minutes, then falls back to last good cache or env. | `/Users/endimac/cardsparky/server.js:2941-2972` | Active and public. The response intentionally exposes public tags, not secrets. It does not include account status, contract version, allowed destinations, disclosure text, campaign IDs, link version, or kill switch. |
| Denick public content | Returns site-scoped affiliate cards and a flat map of non-empty tracking settings; allows cross-origin reads and caches for 60 seconds. | `/Users/endimac/denick/routes/contentManagement.js:113-128,166-186` | Active. CardSparky uses it both indirectly for config and directly for Home content. |
| eBay parameter builder | Produces U.S. EPN parameters: `mkcid=1`, U.S. `mkrid`, `siteid=0`, configured `campid`, `toolid=10001`, `mkevt=1`, and optional `customid`. | `/Users/endimac/cardsparky/src/config/affiliate.js:48-67` | Active helper. The core fields align with eBay’s U.S. tracking-link documentation [S3], and query-parameter order is immaterial. The extra legacy `siteid=0` is not present in S3 and must be confirmed against the accepted account/link generator. Campaign value format is weakly validated; hardcoded marketplace values do not support localization. |
| Existing eBay URL decorator | Appends EPN parameters to an API-provided URL. | `/Users/endimac/cardsparky/src/config/affiliate.js:69-75` | Used twice. It does not remove fragments, replace duplicate parameters, validate an eBay hostname, select the correct marketplace rotation ID, or create a unique click ID. |
| Amazon builder | Builds an Amazon search URL and appends `tag` when configured. | `/Users/endimac/cardsparky/src/config/affiliate.js:77-80` | No caller in current `src/`. The configured tag and syntactic URL do not prove approval or that the link is an approved Special Link. |
| TCGplayer builder | Creates a game-category search URL and appends it as a `u=` value to the configured tracking URL. | `/Users/endimac/cardsparky/src/config/affiliate.js:12,40-46` | No caller. The code and Denick UI label the setting “Impact,” but the live public value uses `partner.tcgplayer.com`. The assumption that every configured partner URL accepts a manually appended `u=` deep link was not verified in public TCGplayer terms. Do not activate without a generated-link test and contract review. |

### 4.2 Current customer placements and components

| Placement | Data and link path | Disclosure / tracking | Evidence | Live status on audit date |
|---|---|---|---|---|
| My Cards → pricing modal → Active Listings | Authenticated Elite request to `/api/mycards/ebay-search`; server uses eBay Browse API, returns raw `itemWebUrl`; UI adds EPN parameters with `customid=ActiveListings`. | `rel="sponsored"`; no visible affiliate disclosure near the links; no first-party click event. | `/Users/endimac/cardsparky/src/components/EbaySearchResults.jsx:5-17,90-111,233-255`; `/Users/endimac/cardsparky/server.js:2074-2129` | **Current monetizable exit.** Account earning status unknown. |
| Wishlist → Find deals | Authenticated `/api/tools/deal-finder` scans up to 15 wishlist cards, chooses the lowest active listing returned for each, and returns raw eBay item URL; UI adds EPN parameters with `customid=DealFinder`. | `rel="sponsored"`; no visible affiliate disclosure; no first-party click event. | `/Users/endimac/cardsparky/server.js:5715-5759`; `/Users/endimac/cardsparky/src/components/Wishlist.jsx:300-321`; `/Users/endimac/cardsparky/src/pages/tools/ToolsDealFinder.jsx:29-56` | **Current monetizable exit.** “Deal” compares asking price to stored market/target value, not total delivered cost or sold comp. |
| Learn → Card Grading | Calls `useAffiliateCards('grading')`, which fetches CardSparky’s local `/api/affiliate/cards`; renders `AffiliateCard` only if rows exist. | Visible “may earn” sentence immediately above; card uses `rel="sponsored"`. No click tracking. | `/Users/endimac/cardsparky/src/pages/CardCollecting101Pages.jsx:111-153`; `/Users/endimac/cardsparky/src/hooks/useAffiliateCards.js:4-37`; `/Users/endimac/cardsparky/src/components/AffiliateCard.jsx:1-12` | Feed returned `[]`; no live cards. Not connected to Denick cards even though Denick’s manager supports a `grading` page value. |
| Learn → Storing Cards | Same local legacy feed filtered to `page='storing'`. | Same visible disclosure and sponsored link relation; no click tracking. | `/Users/endimac/cardsparky/src/pages/CardCollecting101Pages.jsx:188-221` | Feed returned `[]`; no live cards. Not connected to Denick cards. |
| Home → Shop & Grade | `useSiteContent()` calls Denick directly and Home slices the first four affiliate rows, regardless of each row’s `page`. | Header says only “Affiliate links”; each anchor has `rel="sponsored"`; no commission explanation and no click event. | `/Users/endimac/cardsparky/src/hooks/useSiteContent.js:4-33`; `/Users/endimac/cardsparky/src/pages/HomePage.jsx:628-655,703-732`; `/Users/endimac/cardsparky/src/context/AuthContext.jsx:310-313` | Denick’s site-1 affiliate array was empty. If grading/storing rows are added centrally, they can appear on Home because Home does not filter `page='home'`. |
| Generic `AffiliateCard` | Directly opens the stored `href`; shows optional merchant/tag badge. | Correct sponsored relation. No URL validation, disclosure inside the card, link ID, event, or health state. | `/Users/endimac/cardsparky/src/components/AffiliateCard.jsx:1-12`; styling at `/Users/endimac/cardsparky/src/styles/global.css:1107-1125` | Active component, currently no data. |
| Learn CMS widget → Deal Finder | The Learn renderer can embed the same Deal Finder via `{{widget: deal-finder}}`. | Inherits the Deal Finder’s missing visible disclosure and fixed `customid`. | `/Users/endimac/cardsparky/src/components/LearnHub/sportsWidgets.js:1-13` | Potential second context using the same attribution label, so placement cannot be distinguished from Wishlist. |

### 4.3 Outbound eBay URL inventory

| URL path | Affiliate treatment | Business interpretation |
|---|---|---|
| Active listing `itemWebUrl` from Browse API | Decorated at render time with EPN + `customid=ActiveListings`. | Buyer-intent affiliate exit. Keep, after disclosure/account verification. |
| Lowest active listing in Deal Finder | Decorated at render time with EPN + `customid=DealFinder`. | Buyer-intent affiliate exit. Keep only if “deal” methodology and total-cost caveat are clear. |
| `ebayLink(query, customId)` search builder | Supports EPN, but has no caller. | Dormant helper; do not count as a placement or revenue capability. |
| eBay Push success link | Plain `https://www.ebay.com/itm/{listingId}`, no affiliate parameters. | Correct separation: it is the signed-in seller’s own newly created listing, not a buyer recommendation. It should remain non-affiliate unless EPN explicitly approves that use. Evidence: `/Users/endimac/cardsparky/src/components/EbayPushModal.jsx:282-304`. |
| Learn Research Tools “eBay Sold Listings” | Plain `https://www.ebay.com`. | Neutral research reference. It should remain editorial unless the surrounding content and disclosure are redesigned. Evidence: `/Users/endimac/cardsparky/src/components/LearnHub/ResearchToolsGuide.jsx:6-10`. |
| Server-side Browse results | Raw `itemWebUrl` is passed to clients. | No server-side affiliate context or link version. Evidence: `/Users/endimac/cardsparky/server.js:2099-2111,5736-5749`. |
| Development mocks | Plain fake `/itm/mock-*` values. | Test fixtures only, not monetization. Evidence: `/Users/endimac/cardsparky/src/services/ebayApi.js:134-179`. |

The core EPN fields (`mkevt=1`, `mkcid=1`, U.S. `mkrid`, numeric `campid`, `toolid`, and
optional `customid`) align with eBay’s tracking-link reference [S3]. Query-parameter order is
semantically immaterial. The code also emits legacy `siteid=0`, which is not present in S3’s
documented structure and must be confirmed against the accepted account/link generator before the
final URL is called validated. The current `customid` values identify only two feature names. They
do not identify site, page instance, campaign, creative, experiment arm, link version, or click.
Do not put a user ID, card identifier, owner name, email, or other personal data in a network
sub-ID.

### 4.4 Route inventory

#### Mounted CardSparky routes

| Method and path | Access | Store/source | Current use and issue |
|---|---|---|---|
| `GET /api/affiliate/config` | Public | Denick public content + 10-minute memory cache + env fallback | Used by frontend config. No status/contract metadata. `/Users/endimac/cardsparky/server.js:2941-2972`. |
| `GET /api/affiliate/cards` | Public | `Auth.affiliate_cards` | Used by grading/storing pages. Performs `CREATE TABLE IF NOT EXISTS` on a public read, then returns all pages. `/Users/endimac/cardsparky/server.js:2878-2897`. |
| `POST /api/affiliate/cards` | Admin | `Auth.affiliate_cards` | Legacy local write. No current UI caller; comment says content is central in Denick. `/Users/endimac/cardsparky/server.js:2899-2914`. |
| `PUT /api/affiliate/cards/:id` | Admin | `Auth.affiliate_cards` | Legacy local write. Does not update `sort_order`. `/Users/endimac/cardsparky/server.js:2916-2929`. |
| `DELETE /api/affiliate/cards/:id` | Admin | `Auth.affiliate_cards` | Hard delete; Denick uses soft delete. `/Users/endimac/cardsparky/server.js:2931-2939`. |
| `GET /api/affiliates` | Public | assumed `tex7275_Affiliates.affiliate_cards` | No frontend caller. Supports site/page query filters but no active/deleted filter. Live request returned database-not-configured. `/Users/endimac/cardsparky/server.js:4503-4522`. |
| `POST /api/affiliates` | Admin | assumed `tex7275_Affiliates.affiliate_cards` | Third affiliate-card writer. `/Users/endimac/cardsparky/server.js:4524-4539`. |
| `PUT /api/affiliates/:id` | Admin | same | Third affiliate-card updater. `/Users/endimac/cardsparky/server.js:4541-4569`. |
| `DELETE /api/affiliates/:id` | Admin | same | Hard delete. `/Users/endimac/cardsparky/server.js:4571-4580`. |
| `POST /api/mycards/ebay-search` | Auth + Elite tier through `/api/mycards` guard and handler | eBay Browse API | Produces Active Listing affiliate destinations; no click record. `/Users/endimac/cardsparky/server.js:327,2074-2129`. |
| `GET /api/tools/deal-finder` | Auth through `/api/tools` guard | wishlist + eBay Browse API | Produces Deal Finder affiliate destinations; no click record. `/Users/endimac/cardsparky/server.js:5651,5715-5759`. |

The app’s global API middleware permits anonymous requests unless a protected route adds a guard;
`requireAdmin` checks a signed bearer token and role
(`/Users/endimac/cardsparky/server.js:269-292`). The current write endpoints are therefore
admin-gated, while the two legacy reads and config are public.

#### Mounted Denick routes

| Method and path | Access | Store | Current role |
|---|---|---|---|
| `GET /api/content/public/:siteId` | Public | `tex7275_Content` | Supplies announcements, tips, news, active affiliate cards, and non-empty affiliate settings. `/Users/endimac/denick/routes/contentManagement.js:104-190`; mounted at `/api` in `/Users/endimac/denick/server.js:264-275`. |
| `GET /api/affiliate-settings?site_id=` | Authenticated | `affiliate_settings` | Admin settings read. `/Users/endimac/denick/routes/contentManagement.js:806-821`. |
| `PUT /api/affiliate-settings` | Editor | `affiliate_settings` | Upserts arbitrary network keys and values; logs activity. `/Users/endimac/denick/routes/contentManagement.js:822-848`. |
| `GET /api/affiliates` | Authenticated | Denick `affiliate_cards` | Admin list with site/page/deleted filters. `/Users/endimac/denick/routes/contentManagement.js:938-957`. |
| `POST /api/affiliates` | Editor | Denick `affiliate_cards` | Creates a card. String-length validation exists, but no HTTPS/merchant allowlist validation. `/Users/endimac/denick/routes/contentManagement.js:959-985`. |
| `POST /api/affiliates/upload` | Editor | filesystem + card URL | Validates image type/size and writes a public file. `/Users/endimac/denick/routes/contentManagement.js:987-1015`. |
| `PUT /api/affiliates/:id` | Editor | Denick `affiliate_cards` | Updates selected fields and logs activity. `/Users/endimac/denick/routes/contentManagement.js:1017-1045`. |
| `DELETE /api/affiliates/:id` | Editor | Denick `affiliate_cards` | Soft-deletes and logs activity. `/Users/endimac/denick/routes/contentManagement.js:1047-1058`. |

#### Unmounted CardSparky user-referral routes

`/Users/endimac/cardsparky/routes/affiliate.js` defines the following relative paths, but
`server.js` neither imports nor mounts that router:

- `POST /register`;
- `GET /account/:affiliateId`;
- `POST /track-click`;
- `POST /track-sale`;
- `GET /dashboard/:affiliateId`;
- `GET /commissions/:affiliateId`;
- `POST /request-payout`;
- `GET /payouts/:affiliateId`; and
- `PUT /account/:affiliateId`
  (`/Users/endimac/cardsparky/routes/affiliate.js:16-220`).

This is not a dormant feature that can simply be mounted:

- The repository is ESM (`"type": "module"`), but the route uses `require` and
  `module.exports` (`/Users/endimac/cardsparky/package.json:1-5`;
  `/Users/endimac/cardsparky/routes/affiliate.js:1-3,222`).
- It reads `req.app.locals.dbConfig`, which is not set in `server.js`
  (`/Users/endimac/cardsparky/routes/affiliate.js:7-12`).
- It calls six nonexistent service methods: `getAffiliateAccount`, `getDashboard`,
  `getCommissions`, `requestPayout`, `getPayoutHistory`, and `updateAffiliateAccount`. The
  service instead has `getAffiliateDashboard`, `processAffiliatePayouts`, and no equivalents for
  the others (`/Users/endimac/cardsparky/src/services/affiliateService.js:115-237`).
- `track-click` passes an IP address, but the service accepts only affiliate code and source URL
  (`/Users/endimac/cardsparky/routes/affiliate.js:61-74`;
  `/Users/endimac/cardsparky/src/services/affiliateService.js:53-73`).
- `track-sale` calls `(affiliateCode, orderId, amount, currency)` while the service signature is
  `(affiliateCode, saleAmount, orderId)`, transposing amount and order and dropping currency
  (`/Users/endimac/cardsparky/routes/affiliate.js:83-102`;
  `/Users/endimac/cardsparky/src/services/affiliateService.js:75-113`).
- It has no auth or server-to-server signature. If mounted unchanged, clients could submit sales
  and commission-bearing amounts.

Two additional unmounted developer affiliate routes exist in
`/Users/endimac/cardsparky/routes/developerAPI.js:199-248`: program info, per-user stats, and a
client-submitted referral with commission. That router imports a filename that does not exist with
that case (`developerAPIService.js` versus tracked `developerApiService.js`) and is not mounted
(`/Users/endimac/cardsparky/routes/developerAPI.js:6-13`). A separate CommonJS
`routes/developer-api.js` also exists and is unmounted
(`/Users/endimac/cardsparky/routes/developer-api.js:1-13`). These paths are unrelated to outbound
merchant affiliate attribution and should be removed or renamed after an archival decision, not
incorporated into the new system.

### 4.5 Table and schema assumptions

| Store/table | Defined shape | Code that assumes it | Finding |
|---|---|---|---|
| `tex7275_Content.affiliate_settings` | `(site_id, network)` PK, value, updated metadata. | Denick public/admin routes and CardSparky runtime config. | Canonical tracking-ID store today. No account/program status, contract, destination, campaign, disclosure, or secret separation. Definition: `/Users/endimac/denick/routes/contentManagement.js:65-77`. |
| `tex7275_Content.affiliate_cards` | Site/page, icon/image, copy, direct `href`, tag, order, active flag, audit metadata, soft delete. | Denick manager and CardSparky Home. | Canonical central promotional-card store today. The direct `href` is independent from `affiliate_settings`, so changing a program ID does not rewrite pasted card URLs. Definition: `/Users/endimac/denick/routes/contentManagement.js:40-62`. |
| `tex7275_Auth.affiliate_cards` | ID, page, icon, copy, direct `href`, tag, sort order. Created lazily. | CardSparky grading/storing hook and legacy local CRUD. | Duplicate legacy source. A public read executes DDL. It lacks site ID, active flag, audit fields, image URL, soft delete, campaign, and disclosure. `/Users/endimac/cardsparky/server.js:2878-2939`. |
| `tex7275_Affiliates.affiliate_cards` | No tracked migration found; runtime assumes `site_id`, page, content fields, and order. | `/api/affiliates`. | Third, unconfigured store. It should not be revived. `/Users/endimac/cardsparky/server.js:4503-4580`. |
| `affiliate_programs`, `affiliate_stats`, `affiliate_referrals` | Numeric user-referral program and commission records; sample 10% program is inserted. | Unmounted developer API service. | Dormant user-acquisition referral model, not outbound merchant monetization. Sample rate is fixture data and must not be treated as a real program. `/Users/endimac/cardsparky/migrations/tasks-1300-1305.sql:69-114,189-203`. |
| `affiliate_accounts`, `affiliate_clicks`, `affiliate_sales`, `affiliate_payouts` | CamelCase string IDs and fields, FKs from string `affiliateId`. | Unmounted `affiliateService`, which queries snake_case and assumes auto-increment IDs. | Incompatible schema/service pair. Migration requires explicit string IDs, while service omits them and expects `insertId`; service queries columns not defined by migration. `/Users/endimac/cardsparky/migrations/tasks-1318-1334.sql:88-141`; `/Users/endimac/cardsparky/src/services/affiliateService.js:21-38,56-68,78-108,118-157,168-205`. |

The service’s dashboard and performance SQL counts `click_id` inside `affiliate_sales`, even though
clicks are a separate table and neither migration defines that snake_case sales column
(`/Users/endimac/cardsparky/src/services/affiliateService.js:133-149,219-227`). Its payout method
marks an estimated number of arbitrary pending rows paid using `Math.ceil(payoutAmount / 10)`, a
commented simplification that is not valid accounting
(`/Users/endimac/cardsparky/src/services/affiliateService.js:168-205`). This entire user-referral
cluster is **dormant and unsafe**, not a foundation for outbound affiliate conversions.

### 4.6 Admin and central management surfaces

Denick’s `/content/affiliates` route mounts `AffiliateManager`
(`/Users/endimac/denick/src/App.jsx:113-119`). The manager:

- switches by the centrally selected site;
- edits three tracking fields: Amazon tag, eBay campaign ID, and TCGplayer tracking URL;
- manages cards for `home`, `grading`, and `storing`;
- uploads optional images;
- edits direct affiliate URL, tag, sort order, and active status; and
- saves through authenticated/editor-gated APIs
  (`/Users/endimac/denick/src/pages/content/AffiliateManager.jsx:1-24,49-93,108-164,165-247,249-328`;
  `/Users/endimac/denick/src/services/affiliatesApi.js:13-107`).

Strengths: site scoping, editor authorization, soft deletes, activity logging, runtime propagation,
and a single screen for IDs and promotional cards.

Missing controls: program approval evidence, contract/policy URL, effective/expiry date, allowed
markets, account owner, destination allowlist, link generator, campaign/placement IDs, disclosure
variants, privacy class, redirect policy, experiment assignment, link health, click/conversion
metrics, payout/reversal reconciliation, two-person approval, preview of final tracked URL, and a
network kill switch. Tracking fields accept any string, and card `href` accepts any string of the
allowed length. Public content can therefore publish a malformed, stale, non-HTTPS, or wrong-host
URL if an editor makes a mistake.

Denick includes an idempotent script designed to copy legacy
`tex7275_Auth.affiliate_cards` rows into the central table for site 1 when run with `--apply`,
deduplicating by `(site_id, href, title)`
(`/Users/endimac/denick/scripts/migrate-affiliate-cards.mjs:1-17,33-60`). Source review and the two
empty public feeds do not establish that the script was executed. Regardless of migration history,
CardSparky grading/storing still read the legacy table, so consumer cutover is incomplete.

Denick documentation also says CardSparky integration is “to do,” despite the current runtime
config endpoint being implemented (`/Users/endimac/denick/docs/CENTRAL_AFFILIATE_CONFIG.md:13-23`;
compare `/Users/endimac/cardsparky/server.js:2941-2972`). Treat the status table as stale.

---

## 5. Disclosure, attribution, conversion, and privacy audit

### 5.1 Disclosures

| Surface | Current disclosure | Assessment |
|---|---|---|
| Card Grading / Storing | “We may earn a commission from links below at no extra cost to you.” immediately above cards. | Clear and proximal, but no cards are currently present. If Amazon links are added, also place Amazon’s required site statement and approved link-level wording [S5, S6]. |
| Home Shop & Grade | Small italic “Affiliate links” in the section header. | Identifies link type but does not plainly explain CardSparky’s financial relationship. Replace with direct language before the cards. |
| eBay Active Listings | No visible disclosure. | **Compliance gap.** `rel="sponsored"` is machine-readable metadata, not a consumer disclosure. EPN says disclosure must be close to the link and visible when the endorsement is seen [S1]. |
| Wishlist Deal Finder / embedded Deal Finder widget | No visible disclosure. | **Compliance gap.** The commercial relationship is especially material because the feature selects and ranks a “deal.” |
| Sitewide Amazon statement | No prescribed Amazon Associate statement found. | Amazon must remain inactive until the statement and link-level disclosures are approved and present [S5, S6]. |
| Affiliate policy page | None found in current application source. | Add a plain-language monetization policy listing current program categories, selection principles, data use, and contact/correction path. It supplements but does not replace proximal disclosure. |

The FTC’s Endorsement Guides require clear, conspicuous disclosure of material connections; the
disclosure should be understandable where the endorsement appears [S18]. Program-specific terms
can be stricter. Disclosure text and placement must be approved by counsel and each program’s
current terms before launch.

### 5.2 Click and attribution behavior

Current outbound merchant attribution is limited to:

- the eBay campaign ID from Denick; and
- fixed EPN `customid` values `ActiveListings` and `DealFinder`
  (`/Users/endimac/cardsparky/src/config/affiliate.js:48-75`;
  `/Users/endimac/cardsparky/src/components/EbaySearchResults.jsx:252-254`;
  `/Users/endimac/cardsparky/src/pages/tools/ToolsDealFinder.jsx:48-56`).

There is no:

- first-party click endpoint or redirect;
- click UUID;
- impression event tied to a placement/link version;
- site/page/campaign/creative taxonomy;
- user-consent state on an event;
- outbound destination snapshot;
- network report correlation;
- deduplication or fraud status; or
- server-authoritative conversion event.

The generic `track()` wrapper pushes events to Google Tag Manager’s `dataLayer`, but no affiliate
event calls it (`/Users/endimac/cardsparky/src/utils/track.js:1-10`). GTM loads in the page head
without a consent check in source (`/Users/endimac/cardsparky/index.html:4-10`). Learn Hub also has
a separate server event endpoint that can store owner strings, but it is content analytics, not an
affiliate ledger (`/Users/endimac/cardsparky/src/components/LearnHub/analytics.js:1-21`;
`/Users/endimac/cardsparky/server.js:2465-2491`). Neither should be treated as conversion
accounting.

UTM parameters are not currently used in affiliate builders. UTMs should identify traffic to
CardSparky-owned campaign landing pages. They should not be added to merchant URLs by default;
merchant/network link parameters and approved sub-IDs must follow the specific contract.

### 5.3 Conversion and settlement handling

No mounted code ingests outbound affiliate conversions, leads, reversals, fees, approved
commissions, payouts, or report files. No dashboard reports affiliate revenue. Existing seller
analytics, marketplace commissions, eBay orders, and promotion analytics measure CardSparky
marketplace/eBay seller operations and are not outbound affiliate conversions.

The dormant `track-sale` endpoint is client-submitted and signature-free, transposes its arguments,
and does not match its schema (§4.4–4.5). It must never be exposed as a conversion source.
Conversions must originate from a network-signed webhook, authenticated network API, or controlled
report import, then pass idempotency, validation, adjustment, and reconciliation controls.

### 5.4 Consent, personal data, and retention

No affiliate-specific consent or retention controls were found. The current eBay links can work
without CardSparky setting an affiliate cookie, but the destination/network may perform its own
tracking. CardSparky’s future first-party events would become personal data when combined with an
account, persistent device/session ID, IP, detailed referrer, or collection/card context.

A privacy-first default should:

- collect no raw IP in the affiliate ledger;
- avoid user/account/card IDs in network sub-IDs;
- omit query strings from stored referrers unless explicitly allowlisted;
- use a short-lived, rotating HMAC of coarse network data only for abuse control;
- store consent state and policy version with events;
- avoid third-party pixels before consent where consent is required;
- support access/deletion where legally required while retaining only the accounting record that
  counsel says must remain;
- disclose network recipients and purposes in the privacy notice; and
- keep network credentials, tax forms, payout details, and secrets outside public config and
  content tables.

Suggested retention in §10 is a planning proposal and requires counsel/accounting approval.

---

## 6. Findings and bugs, prioritized

### P0 — must resolve before adding traffic or placements

1. **Visible disclosure is missing on both current eBay buyer exits.** Active Listings and Deal
   Finder mark links as sponsored in HTML but provide no consumer-facing disclosure
   (`/Users/endimac/cardsparky/src/components/EbaySearchResults.jsx:252-254`;
   `/Users/endimac/cardsparky/src/pages/tools/ToolsDealFinder.jsx:29-56`).
2. **Program approval and account standing are unverified.** Public values exist, but no account
   dashboard, accepted agreement, site registration, tax setup, program status, or payable report
   was reviewed. Do not describe any network as approved or revenue-producing.
3. **There is no conversion truth source.** No network conversion, reversal, settlement, or payout
   ingestion exists. Revenue cannot be measured or reconciled.
4. **There is no first-party affiliate click record.** Fixed eBay feature names are useful but
   cannot connect a CardSparky click to a network event or detect loss/fraud.
5. **Amazon requirements are not launch-ready.** A public tag is configured, but there is no
   current placement, prescribed site statement, approved-link verification, or account evidence.

### P1 — consolidation and correctness

6. **Three affiliate-card stores compete.** Denick central cards, Auth legacy cards, and an
   unconfigured Affiliates database each have routes. The current Home and Learn consumers do not
   read the same source.
7. **Denick page semantics are ignored on Home.** Home takes the first four rows from all pages;
   grading/storing cards can leak into Home ordering
   (`/Users/endimac/cardsparky/src/pages/HomePage.jsx:628-650`).
8. **Migration execution is unverified, and the legacy consumer remains active.** Denick includes an
   idempotent script designed to copy Auth cards centrally only when run with `--apply`; source review
   and the empty public feeds do not prove execution. Grading/storing still fetch Auth, so consumer
   cutover is incomplete (`/Users/endimac/denick/scripts/migrate-affiliate-cards.mjs:3-24,33-60`;
   `/Users/endimac/cardsparky/src/hooks/useAffiliateCards.js:4-37`).
9. **Direct promotional-card URLs bypass central IDs.** Updating `affiliate_settings` does not alter
   a pasted card `href`. Account rotation can leave stale or wrong tracking in content.
10. **Link builders lack destination validation.** The eBay decorator can attach EPN parameters to
    any supplied hostname. Denick accepts arbitrary href schemes/hosts. Add exact HTTPS host and
    path policies per program.
11. **The TCGplayer deep-link contract is unverified.** The code manually appends `u=` to any
    configured URL, while the public setting currently uses a different host shape than the code
    comment/example. Generate links through the approved network interface and run an end-to-end
    attribution test before activation.
12. **The config bootstrap can race and does not retry.** Startup calls the loader without awaiting;
    failed fetches leave fallback values and no scheduled retry
    (`/Users/endimac/cardsparky/src/main.jsx:9-10`;
    `/Users/endimac/cardsparky/src/config/affiliate.js:20-38`).
13. **Cold-outage fallback was empty in the env files reviewed at audit time.** The three `VITE_*`
    fallback keys were absent in that audit-time observation; no environment values were copied into
    this report. Under that observed configuration, a cold outage safely produces plain links but
    silently loses attribution. Emit a health metric and disable “affiliate” labeling when the final
    URL is untracked.
14. **Site identity has multiple authorities.** Frontend content hardcodes `SITE_ID: 1`, backend
    config defaults `AFFILIATE_SITE_ID` to `1`, and Learn progress also reuses that affiliate env
    key (`/Users/endimac/cardsparky/src/config/api.js:16-20`;
    `/Users/endimac/cardsparky/server.js:2959-2961,5525-5529`). Use one general `SITE_ID` contract;
    affiliate config should not name an unrelated Learn partition key.
15. **eBay builder is U.S.-only.** It hardcodes ebay.com, U.S. rotation ID, and `siteid=0`. Add a
    market policy before serving other countries; do not infer user geography without privacy
    review.
16. **Fragments and duplicate parameters are not handled.** String concatenation can put tracking
    after a URL fragment or duplicate pre-existing `campid/customid`. Use URL parsing and explicit
    replacement.
17. **No affiliate tests exist.** Search found no tests for config fallback, link construction,
    disclosure, host validation, redirects, sub-ID uniqueness, click dedupe, conversion import, or
    reversal handling.

### P2 — dormant-path and operating hygiene

18. **The unmounted user-referral router is incompatible with ESM, its service, and its migration.**
    It must not be mounted (§4.4–4.5).
19. **The dormant developer affiliate API permits a client-provided commission.** It is unmounted,
    but this pattern should be deleted or isolated in archival history, not revived.
20. **Public GET performs DDL.** `/api/affiliate/cards` creates its table on each request path. Move
    schema creation to reviewed migrations before any consolidation.
21. **Hard and soft deletes conflict.** CardSparky legacy endpoints hard-delete; Denick central
    management soft-deletes and audits.
22. **Denick’s central-config status document is stale.** It says CardSparky remains unconnected.
23. **Home’s disclosure is weaker than Learn’s.** One shared disclosure component would prevent
    copy and proximity drift.
24. **The Deal Finder’s ranking needs quality caveats.** It picks the lowest active asking price but
    does not compare shipping, taxes, seller quality, condition normalization, authenticity risk,
    or sold prices (`/Users/endimac/cardsparky/server.js:5733-5754`). Do not let affiliate economics
    turn this approximation into a “best deal” claim.

---

## 7. Official program and policy research

### Decision table

| Category / program | What the official public source establishes | What remains unverified for CardSparky | Recommendation |
|---|---|---|---|
| **eBay Partner Network** [S1–S4] | EPN has an agreement, consumer-disclosure guidance, official tracking-link parameters, campaigns/custom IDs, reporting, and special promotional-method rules. | Enrollment, site registration, campaign ownership, account standing, rate/category, attribution window, payment status, and whether each promotional method is approved. | **First pilot candidate** because code already has two high-intent exits. Verify account and methods; add proximal disclosure and click reconciliation first. Do not claim sold-price access or EPN approval from the Browse API integration. |
| **Amazon Associates** [S5–S7] | The program permits monetization through compliant Special Links; it requires the prescribed Associate identity statement and clear link-level disclosure. | CardSparky approval, approved sites, tag ownership/standing, Special Link validity, product/content API rights, rates, exclusions, geography, and redirect policy. | **Conditional supplies pilot.** Use links generated/approved under the current agreement. Do not activate solely because a tag is configured. Keep any first-party redirect disabled unless current terms explicitly permit it. |
| **TCGplayer Partner Program** [S8] | TCGplayer publishes partner guidelines; the official page says links are for an audience, not personal use, and sellers should not use affiliate links to promote their own marketplace products. | CardSparky enrollment, current network/provider, live-link format, deep-link method, commission terms, eligible categories, reporting/API access, and whether sports-card traffic fits. | **Defer.** Validate actual audience demand and obtain generated test links plus report evidence. Do not rely on the current generic `u=` wrapper. |
| **impact.com platform** [S9–S10] | Partners can apply to visible brands/programs; contract details appear after approval. Impact supports reportable Sub IDs/Shared IDs and click/action correlation. | That TCGplayer or another target brand is available to CardSparky, that CardSparky has a contract, and which parameters that contract permits. | Use platform sub-IDs only after contract approval. Map an opaque CardSparky click token, never PII. Generic Impact documentation is not proof of a TCGplayer contract. |
| **Ultra PRO Breaker PRO** [S11] | Ultra PRO publicly describes a Breaker PRO affiliate/creator path with content guidelines and FTC-disclosure expectations. | Whether a software/content site qualifies; application approval; current commercial terms; eligible channels; permitted product data and creatives. | Treat as **creator/business-development lead**, not a ready site affiliate. Ask for a website/content-publisher path and written terms. |
| **BCW Supplies Affiliate and Referral Program** [S12] | BCW has a public application, says applications are reviewed/accepted, and describes link/coupon compensation models. | CardSparky acceptance, current terms, rates applicable to CardSparky, link/coupon rules, geography, returns, and reporting access. | **Good supplies pilot candidate** after approval. Prefer context-specific storage/shipping placements over generic Home inventory. Do not quote the public page’s rate as CardSparky’s rate. |
| **Collectibles Insurance Services affiliate program** [S13] | CIS publicly invites collectibles-focused businesses/organizations to an affiliate partnership and offers support/materials. | Approval, compensation, lead definition, geography, state licensing boundaries, quote flow, data sharing, disclosures, and whether CardSparky’s proposed copy is permitted. | **Later-stage, high-review pilot.** Legal/insurance counsel must approve copy, lead handling, ranking, and state availability. Never present advice or guaranteed coverage. |
| **Fanatics Affiliates** [S14] | Fanatics has an official affiliate page that identifies media/content sites, mobile apps, creators, and other partner types. | CardSparky approval, exact covered properties/products, program network, contract, rate, geography, creative/feed rights, and whether Fanatics Collect is included. | Business-development candidate for release/product journeys. Do not infer that every Fanatics property is commissionable. |
| **PSA partnerships** [S15] | PSA publishes an official partnerships page. | A public general-purpose affiliate program for CardSparky, partnership types, compensation, approval, technical tracking, and permitted claims. | Treat as **direct partnership outreach**, not a verified affiliate program. Keep certificate verification editorial and unmonetized until a written agreement and conflict review. |
| **CGC Cards affiliates** [S16] | CGC’s “Affiliates” page describes official submission centers, group submitters, and authorized dealers. | Revenue-share terms, CardSparky eligibility, approval, and whether a software referral relationship exists. | Operational partnership lead only. The page title does not establish a commission-bearing web affiliate program. |
| **Beckett / SGC** [S17] | Official Beckett grading and terms entry points were located, but no current CardSparky-suitable business affiliate program was verified; no official SGC affiliate page was found in this research. | Everything required for a commercial CardSparky relationship. | Keep neutral links and seek direct written terms if the product case is strong. Do not infer a business affiliate program from general service or terms pages. |
| **COMC / other marketplaces** | No current public CardSparky-suitable affiliate program was verified. Old referral posts are not current program evidence. | Program existence, eligibility, terms, attribution, and approval. | No affiliate launch. Consider direct business development only. |

### Research discipline

- Public commission/rate text displayed by some official pages is intentionally not used in the
  model. Public headline rates can change, contain exclusions, or differ by approved partner
  contract. Record the accepted contract terms in the control plane after approval.
- The current live Amazon tag, eBay campaign value, and TCGplayer URL were not matched to private
  account records. They are **configured/unverified**, not “approved.”
- Automated fetching of some official TCGplayer, PSA, Fanatics, and eBay pages was blocked or
  challenged. Search results were used to locate the primary URL and only limited public claims are
  made. A human owner must review the complete current agreement while signed in before launch.
- Insurance monetization can create additional state, producer/referral, advertising, and privacy
  obligations. Public affiliate availability does not answer those questions.

---

## 8. Ethical unified monetization architecture

### 8.1 Design principles

1. **Editorial value first.** A recommendation must be useful without a commission. Affiliate
   status cannot determine research conclusions, grading-company descriptions, deal ranking, or
   risk guidance.
2. **Visible commercial relationship.** Disclose before or beside the choice, in plain language,
   in addition to `rel="sponsored"`.
3. **One control plane, separate event ledger.** Denick manages programs, placements, links,
   disclosures, contracts, and kill switches. A dedicated monetization schema stores clicks,
   conversions, adjustments, and settlements. Do not put event-volume data in `tex7275_Content`.
4. **Program-specific link policy.** Some programs may permit a first-party redirect; others may
   require direct Special Links. The system must support both without cloaking.
5. **No client-authored money.** Browsers may report UX events, but only authenticated network
   evidence can create or change a conversion/commission.
6. **Privacy minimization.** Use opaque click tokens, not identity or collection details, in network
   parameters. Collect only what is needed for attribution, accounting, security, and experiments.
7. **Version everything.** Link target, disclosure, placement, creative, contract, policy review,
   and experiment assignment must be reproducible for a historic click.
8. **Fail safe.** A program, campaign, offer, merchant, placement, or link can be paused centrally.
   Broken or unverified affiliate links fall back to a plain destination or no CTA, according to
   policy; they do not silently redirect elsewhere.

### 8.2 Recommended logical components

```text
Denick Monetization Control Plane
  programs/accounts/contracts/policies
  sites/pages/placements/campaigns/offers
  disclosures/link templates/experiments
  approvals/kill switches/audit log
                 |
          signed versioned publish
                 v
CardSparky Monetization Runtime
  placement resolver -> disclosure + direct URL or /go slug
  impression/click collector -> consent/minimization/fraud checks
                 |
          merchant/network redirect
                 v
Network Reporting Adapters
  API / signed webhook / controlled CSV or report import
  raw quarantine -> normalize -> idempotency -> adjustments
                 |
                 v
Affiliate Ledger and Reconciliation
  clicks -> conversions -> approved commission -> reversals -> settlements
                 |
                 v
Denick Dashboard
  quality + funnel + revenue + reconciliation + experiment + policy health
```

### 8.3 Recommended control-plane records

These are logical entities, not an instruction to create all tables immediately.

| Entity | Minimum fields / purpose |
|---|---|
| `mon_site` | Stable site key, numeric registry ID, domain, market, owner, privacy-policy version. Reuse the general site registry, not an affiliate-specific env key. |
| `mon_program` | Network/merchant, official program URL, category, status, policy owner, policy reviewed date, next review date, supported markets, redirect policy, sub-ID rules, disclosure requirements. |
| `mon_account` | Site + program, public account/tracking IDs, private-secret reference, verified status, evidence reference, verified by/at, tax setup status, kill switch. “Approved” requires evidence, not an editor guess. |
| `mon_contract` | Accepted version/effective date, rate model reference, attribution rules, exclusions, return/reversal rules, data/report access, retention restrictions, expiry/termination, legal approval. Contract artifacts require restricted storage. |
| `mon_page` | Stable route/content key and user journey. Avoid deriving identity solely from mutable URLs or titles. |
| `mon_placement` | Page + slot, audience/tier, intent, editorial rule, disclosure variant, maximum density, direct/redirect mode, active window. |
| `mon_campaign` | Internal UUID, program account, objective, start/end, market, budget if any, owner, status, network campaign/tracking ID, experiment link. |
| `mon_offer` | Merchant destination, approved host/path, category, eligibility, copy, image rights, price/availability source and timestamp, quality score, active window. |
| `mon_link_version` | Immutable final direct URL template, network parameters, compact network sub-ID mapping, target snapshot, policy/contract version, creator/approver, created/retired times. |
| `mon_disclosure` | Exact text, program, locale, placement types, legal/program approval, effective period. Disclosure cannot be edited inside an active experiment. |
| `mon_experiment` | Hypothesis, unit, allocation, eligibility, primary/guardrail metrics, sample/duration rule, start/stop decision, approver. |
| `mon_audit` | Actor, action, before/after hashes, reason, approval, timestamp. No secrets or full tax/payment artifacts. |

Use a dedicated `tex7275_Monetization`-style database or equivalent least-privilege schema for the
event ledger. Denick’s UI can manage it, but public content credentials should never read raw
clicks, conversions, network reports, secrets, payout details, or tax records.

### 8.4 Identifier taxonomy

Use stable internal IDs and map them to compact, program-permitted network fields:

```text
site_key       = cardsparky
page_key       = mycards.pricing.active-listings
placement_key  = listing-row.primary-cta
campaign_id    = internal UUID
creative_id    = CTA/copy/template UUID
link_version   = immutable integer/UUID
experiment_id  = nullable UUID
arm             = control | variant-a
click_id        = random 128-bit opaque ID
```

The network sub-ID should be a short opaque token such as `c_7H3K...` that maps server-side to
site/page/placement/campaign/link version. Never encode email, owner, user ID, card ID, certificate
number, collection value, search terms, or an exact referrer in EPN `customid`, Impact Sub IDs, or
another network parameter.

For EPN, retain the official parameter set and use a compact Custom ID within current limits [S3].
For Impact, use only the contract-approved Sub ID/Shared ID fields; Impact documents that those
values can be correlated to click/actions [S10]. For Amazon, prefer approved tracking IDs/Special
Links generated under the agreement rather than inventing an arbitrary sub-ID. Keep an internal
click-to-link-version map even when a network offers no click-level echo.

### 8.5 Redirect and direct-link policy

Provide one placement API that can return either:

- **Direct mode:** the approved merchant/network URL is rendered directly. A same-origin,
  consent-appropriate click event is sent with `sendBeacon`/keepalive, but navigation never waits
  for it. Use this when program terms require a direct Special Link or prohibit an intermediate
  redirect.
- **Redirect mode:** `/go/{opaque-slug}` resolves a database-pinned link version, records a minimal
  click, and returns an immediate `302` to the approved HTTPS target. Use only where the accepted
  agreement permits it.

Redirect security requirements:

- no arbitrary `?url=` or user-supplied destination;
- slug maps to an immutable approved target;
- exact host and allowed-path rules per program;
- HTTPS only, except an explicitly reviewed local test fixture;
- parse and rebuild URLs with the URL API;
- strip credentials and reject IP literals, localhost, private/reserved networks, alternate ports,
  protocol-relative URLs, and nested unapproved redirects;
- preserve only allowlisted merchant/network parameters;
- rate limit, bot-score, and cap response latency;
- no interstitial that obscures the destination or disclosure;
- no cookie stuffing, pop-under, forced click, auto-redirect, or invisible request; and
- central and per-program kill switches.

The visible CTA should name the merchant, for example “View on eBay (paid link),” and the disclosure
must appear before the user activates it. A `/go` URL must not imply that CardSparky is the seller.

### 8.6 Configuration publication

Replace the current flat `{amazon, ebay, tcgplayer}` response with a versioned public-safe manifest,
while retaining a temporary compatibility adapter:

```json
{
  "site": "cardsparky",
  "version": "2026-12-31T18:00:00Z",
  "programs": {
    "ebay_us": {
      "enabled": true,
      "publicTrackingId": "…",
      "market": "US",
      "linkPolicyVersion": 3
    }
  },
  "placements": {
    "wishlist.deal-finder": {
      "enabled": true,
      "disclosureId": "disc_…",
      "campaignId": "cmp_…"
    }
  }
}
```

Do not publish rates, contracts, secrets, account contacts, tax state, payout details, or private
network API credentials. Sign or hash published versions, cache last known good data, expose
freshness/health, and alarm on stale or empty config. Frontend rendering should wait for a bounded
config-resolution state or render a clearly untracked plain link, not race silently.

---

## 9. Trust, content quality, and disclosure rules

### 9.1 Ranking and recommendation policy

1. Define user-centered ranking inputs before commercial inputs: destination relevance, condition
   match, total delivered cost when available, seller quality, availability, returns, data
   freshness, and safety.
2. Never raise a result because its commission is higher. If a sponsored placement is purchased or
   commercially prioritized, separate and label it; do not blend it into an editorial “best” rank.
3. Show methodology and limitations. Active eBay asking prices are not sold comps. Deal Finder must
   not claim “best price” when shipping, tax, condition, and all marketplaces are not compared.
4. Preserve neutral alternatives, including non-affiliate options, when they materially help the
   user.
5. Keep certificate verification, anti-counterfeit guidance, tax/legal education, and safety
   warnings free from payout-driven conclusions.
6. Do not attach affiliate parameters to a user’s own eBay listing or TCGplayer seller products.
   TCGplayer’s public guidelines explicitly distinguish audience referrals from personal/own-seller
   use [S8].
7. Do not quote live prices unless source terms permit display and the timestamp is visible. An
   affiliate relationship does not automatically grant product-data, image, logo, or feed rights.
8. Remove or pause a merchant after repeated broken links, misleading landings, material customer
   complaints, policy uncertainty, or poor fulfillment evidence.

### 9.2 Disclosure standard

Use two layers:

- **Global monetization policy:** “CardSparky may earn compensation from some links. Compensation
  does not determine our educational conclusions or ranking. See how recommendations are selected.”
- **Proximal placement disclosure:** “Paid links. CardSparky may earn a commission if you buy,
  at no added cost to you.” Place it above the first CTA and repeat when the commercial context
  changes or a long page separates link groups.

For Amazon, add the exact statement required by the current Operating Agreement and a compliant
link-level disclosure [S5–S6]. For eBay, follow EPN’s current examples and proximity requirements
[S1]. For social, email, video, voice, mobile app, and push notification channels, use the program’s
medium-specific rules. Legal/program owners approve exact copy; this document does not substitute
for that approval.

`rel="sponsored noopener noreferrer"` remains required for external affiliate anchors but is not a
replacement for visible disclosure. Links must be keyboard accessible, have a useful accessible
name, and identify a new window where the design standard requires it.

### 9.3 Special category rules

- **Grading:** describe service, submission requirements, turnaround claims, insurance/shipping,
  and price only from approved current sources. Never imply a likely grade or value uplift. Place
  paid submission CTAs after neutral compare/fit content.
- **Insurance:** clearly state that CardSparky is not providing insurance or coverage advice; show
  geography and availability; do not collect sensitive quote data unless a reviewed agreement and
  privacy design require it; avoid ranking insurers solely by compensation.
- **Supplies:** identify material dimensions, card thickness/use case, archival/PVC/UV claims only
  when supported by manufacturer evidence. Do not turn generic Learn content into thin product
  lists.
- **Marketplaces:** distinguish active asks, accepted offers/sold results, auction bids, shipping,
  tax, and seller risk. Do not guarantee authenticity or savings.
- **Young audiences:** do not target affiliate personalization to inferred minors. Review TCG and
  youth-oriented content for age-appropriate marketing and privacy obligations.

---

## 10. Consent, privacy, retention, and conversion ingestion

### 10.1 Event model

**Impression:** placement and link version became meaningfully viewable, if consent/policy allows.
Do not use an EPN impression event unless the EPN agreement and implementation require it.

**Click:** server or client records `click_id`, site/page/placement/campaign/link version,
experiment arm, coarse device class, country only when lawfully derived, consent state/policy, event
time, redirect outcome, and fraud state. Store no raw destination query containing personal data.

**Conversion/action:** network-provided event ID, program/account, network click/sub-ID when
available, order/action date, currency, eligible amount if contract permits retention, commission,
status, and source report version.

**Adjustment:** reversal, return, rejection, amount change, reason code, source event/report, and
recorded time. Never overwrite the original conversion.

**Settlement:** statement/payout ID, covered period, currency, gross approved commission,
adjustments, fees/withholding where applicable, paid date, and reconciliation state.

### 10.2 Consent model

Classify data with counsel by market and purpose:

- **Required navigation/security:** resolving a requested, allowlisted redirect and short-lived
  abuse prevention. Minimize logs.
- **Affiliate measurement:** first-party click/conversion matching. Determine whether consent or an
  opt-out applies by jurisdiction and implementation.
- **Analytics/experimentation:** impressions, persistent session assignment, GA4, cross-page
  funnels. Do not run where consent is required until consent is valid.
- **Personalization:** avoid in initial phases. A user’s collection value, card ownership, grading
  searches, or insurance interest should not drive merchant targeting without a separate, explicit
  review and user control.

Record consent state and policy version with the event. Withdrawing analytics consent stops future
nonessential collection and clears applicable identifiers. A user must still be able to open a
merchant link without accepting optional analytics.

### 10.3 Proposed retention schedule

| Data | Proposed default | Reason / gate |
|---|---:|---|
| Raw web/server request log for `/go` | 7–14 days | Security troubleshooting only; redact query/authorization. Confirm infrastructure defaults. |
| Raw IP | Do not store in affiliate tables | Use only transiently for rate limiting. |
| Rotating network HMAC / bot key | 7 days | Deduplicate obvious abuse; rotate secret and make hashes unlinkable across periods. |
| Detailed first-party click | 90 days | Attribution debugging and short experiments. Extend only if a contract’s attribution period requires it and counsel approves. |
| Click-to-network-token map | 13 months maximum proposed | Supports late reports/reversals; shorten to contract need. Store opaque IDs only. |
| Raw network report/import file | 30–90 days encrypted | Quarantine/replay, then purge after normalized reconciliation unless contract/accounting requires longer. |
| Normalized conversion/adjustment/settlement ledger | 7 years proposed | Accounting/tax audit convention; accountant and counsel must approve jurisdiction and data minimization. |
| Experiment assignment/event detail | 90 days after decision | Preserve aggregate results and decision record; delete user/session-level detail. |
| Aggregated, non-identifying metrics | Indefinite if truly anonymous | Re-identification review required. |
| Contract/policy/approval/audit evidence | Contract term + 7 years proposed | Legal/accounting review and litigation-hold rules apply. |

Retention jobs must be idempotent, auditable, legal-hold aware, and tested in dry-run mode. Account
erasure should unlink or pseudonymize optional click identity while preserving only the minimum
ledger evidence required by law and accounting.

### 10.4 Conversion ingestion and reconciliation

Build adapters only for approved programs:

1. **Acquire:** authenticated API, signed webhook, SFTP, or manual report upload from a controlled
   admin workflow, depending on what the contract actually provides.
2. **Quarantine:** malware/type/size checks for files; validate headers, encoding, currency, account,
   reporting period, and manifest/hash.
3. **Normalize:** map to a common conversion/action schema without discarding the raw network event
   ID or status.
4. **Idempotency:** unique key on program/account + network event/action ID + adjustment version.
5. **Match:** click/sub-ID where present; otherwise record aggregate/unmatched conversion. Never
   manufacture a user-level match.
6. **Validate:** reject unknown account/currency/status, impossible timestamps, client-supplied
   commission, and negative values outside an adjustment type.
7. **Adjust:** append returns, cancellations, rejections, and commission changes.
8. **Settle:** reconcile approved net commission to statements and bank deposits; surface variance.
9. **Close:** accountant-controlled period close; changes after close create adjustments, not edits.

Network dashboards remain the primary source until an adapter is verified. CardSparky’s dashboard
must show report freshness and reconciliation status so estimated/pending figures are not presented
as received revenue.

---

## 11. Dashboard, experiment, and fraud controls

### 11.1 Dashboard views

**Executive:** approved net commission, paid cash, pending commission, reversals, by program and
site, with freshness and reconciliation warnings.

**Funnel:** eligible page views → viewable impressions → clicks → network-recorded clicks → actions
→ approved conversions → paid settlements. Show “not available” rather than zero when a network
does not provide a stage.

**Placement:** CTR, conversion per click, earnings per click (EPC), net commission per 1,000 eligible
views, broken-link rate, outbound latency, return-to-CardSparky rate, and trust guardrails by
page/placement/link version.

**Quality:** disclosure coverage, policy review age, stale config, unverified accounts, link health,
merchant complaints, misleading-landing reports, data-match rate, reversals, and fraud exclusions.

**Experiment:** assignment balance, sample, duration, primary metric, guardrails, confidence or
credible interval, novelty/time trend, decision, and post-test monitoring.

**Finance:** conversion-to-statement and statement-to-bank reconciliation, currency/FX policy,
withholding, receivables aging, and month close.

Do not combine marketplace sales revenue, subscription revenue, seller GMV, or eBay seller orders
with affiliate commission. Label gross merchandise value separately if a contract exposes it.

### 11.2 Experiment controls

- One written hypothesis and primary metric per test.
- Randomize at a stable session/account level only with an approved privacy basis.
- Keep disclosure, accessibility, safety, and fraud controls identical across arms.
- Never test hiding a disclosure, disguising a link, false scarcity, preselected consent, deceptive
  color/placement, or blocking navigation.
- Test relevance and UX first: contextual CTA versus no CTA, one merchant versus neutral choice,
  or educational copy variants. Do not optimize only for raw CTR.
- Predefine eligibility, exclusion, duration, minimum sample/power method, novelty check, guardrail
  thresholds, and decision owner.
- Use holdouts to measure incremental value; platform-reported conversions alone do not prove
  incrementality.
- Freeze link/disclosure versions during the test. Emergency kill switches override the freeze.
- Require a post-test review for reversals and retention before permanent rollout.

### 11.3 Fraud and abuse prevention

- No self-purchases, employee testing on production links, cookie stuffing, forced clicks, hidden
  frames, auto-redirects, adware, misleading buttons, or undisclosed incentives.
- Rate limit clicks by rotating HMAC and slug; classify known bots and previews; preserve separate
  raw and valid-click counts.
- Generate unpredictable click IDs server-side. Sign state where a network callback supports it.
- Verify webhook signatures and replay windows; restrict API/SFTP credentials to read-only where
  possible; rotate secrets.
- Deduplicate network events and reports; require unique settlement IDs; append reversals.
- Flag bursts, impossible click-to-conversion timing, repeated order/action IDs, one network token
  across implausible sessions, extreme reversal rates, and unexpected country/device shifts.
- Do not let the browser choose commission, currency, program account, campaign ownership, or
  conversion status.
- Allowlist program hosts and destination patterns; continuously detect destination drift and
  unexpected redirect chains without crawling beyond program terms.
- Two-person approval for account/tracking-ID changes, redirect policy changes, payout destination,
  contract/rate updates, and mass campaign activation.
- Separate editor, approver, finance reconciler, and administrator permissions. Audit every change.
- Provide a one-click global pause and per-program/per-placement pause.

---

## 12. Revenue hypotheses, not forecasts

No current traffic, affiliate click, merchant conversion, commission, reversal, payout, placement
impression, or approval data was available. Use this identity only as a measurement framework:

```text
approved net commission
= eligible impressions
× incremental disclosed click-through rate
× network-validated conversion rate
× approved net commission per conversion
− reversals, invalid traffic, fees, withholding, and operating cost
```

Every term is unknown today. “Incremental” requires a holdout or credible baseline; merchant
reported conversions alone can include purchases that would have happened anyway.

| Hypothesis | Why it may be true | Falsifier / required evidence | Priority |
|---|---|---|---|
| **H1: High-intent eBay links can produce incremental commission without harming pricing tasks.** | Active Listings and Deal Finder already place a merchant exit at a buying decision. | Verified EPN account/method; visible disclosure; first-party/network click match; conversions; no reduction in price-task completion, return rate, or trust metrics. | First |
| **H2: Contextual supplies links can monetize evergreen Learn traffic.** | Storage and shipping pages already enumerate sleeves, top loaders, boxes, and packing supplies (`/Users/endimac/cardsparky/src/pages/CardCollecting101Pages.jsx:188-221`; `/Users/endimac/cardsparky/src/pages/ShippingSuppliesPage.jsx:4-57`; `/Users/endimac/cardsparky/src/pages/StorageProtectionGuidePage.jsx:4-65`). | Approved Amazon/BCW/Ultra PRO path; link/product rights; measured content traffic; contextual clicks/conversions; no content-quality or page-speed regression. | Second |
| **H3: TCGplayer is relevant only for a measured TCG segment.** | CardSparky has gaming/TCG catalog categories and a configured URL. | Segment traffic and intent; approved link format; valid deep-link attribution; no self-seller use; conversions. No caller exists today. | Defer until evidence |
| **H4: A grading partnership may create qualified submissions.** | CardSparky has grading education, ROI, and certificate verification journeys (`/Users/endimac/cardsparky/src/components/LearnHub/learnRegistry.js:90,136,155`). | Written partner agreement, claims/disclosure approval, trackable submission event, neutral comparison, and user demand. Public pages do not establish a general affiliate relationship. | Business development, not self-serve launch |
| **H5: Insurance referrals may help high-value collectors and create lead revenue.** | Portfolio and storage/risk education can identify a genuine protection job. | Counsel-approved referral/advertising model, state availability, data-flow agreement, approved copy, verified leads, and no advice/ranking conflict. | Later, high review |
| **H6: Release/product journeys may support Fanatics or marketplace links.** | Release Calendar and Where to Buy are naturally commercial contexts. | Exact property/product eligibility, approved program, feed/link rights, current availability, and incremental conversion. | Later |
| **H7: Generic Home affiliate tiles will underperform contextual placements and weaken trust.** | Current Home component has low intent and mixes all page values. | A controlled test showing useful engagement and incremental approved commission with no trust/activation loss. | Default: avoid |

Revenue is not the only outcome. A placement fails if it increases clicks but degrades task
completion, makes pricing guidance less credible, causes support complaints, or pushes users toward
irrelevant/unsafe purchases.

---

## 13. Placement matrix by user journey

| Journey / surface | Intent | Recommended commercial treatment | Candidate program/category | Attribution | Trust rule | Phase |
|---|---|---|---|---|---|---|
| My Cards → Pricing → Active Listings | High, specific card comparison | Keep one disclosed “View on eBay” CTA per result; do not reorder by commission. | EPN, if verified | Site + `mycards.pricing.active` + row CTA + campaign/link version; opaque EPN Custom ID | Label active asks, not sold comps; disclose; show seller/condition/shipping when available. | 30–90 |
| Wishlist → Deal Finder | High, watched card | Keep after methodology correction; show total-cost/condition limits and disclose before results. | EPN, if verified | `wishlist.deal-finder`, campaign/link version, opaque click ID | Ranking independent of payout; no “best” claim; no own-listing use. | 30–90 |
| Learn CMS Deal Finder widget | Medium/high but context varies | Distinct placement ID per article/widget instance; otherwise disable affiliate CTA. | EPN | Article key + widget instance | Do not merge with Wishlist attribution; repeat disclosure near widget. | 90–180 |
| Learn → Storing Cards | Medium contextual product need | Comparison table with fit criteria and a small number of paid links; include non-affiliate option. | BCW, Amazon, approved Ultra PRO path | Article + product class + merchant + creative | Manufacturer claims sourced; no commission-based ranking. | 31–90 supplies pilot |
| Shipping Supplies Guide | High before sale/shipment | Contextual list by use case; update hardcoded cost claims before commercial use. | BCW/Amazon; shipping insurance only after review | Guide section + supply class | Current cost ranges are unsourced and should not support purchase claims without review. | 31–90 |
| Learn → Card Grading / Grading Companies | High consideration, high trust | Neutral compare first; partner CTA after criteria. | Direct PSA/CGC/Beckett/SGC agreement only | Grader + service + article/CTA | No implied endorsement, grade outcome, turnaround, or value increase. | 90–180 after contract |
| Grading ROI calculator | High decision | Optional “review grading options” after result, never preselect provider. | Direct grading agreement | Calculator completion + CTA | Do not send entered buy/sell/cost values to network. | 90–180 |
| Certificate Verification | Verification/safety | Keep official verification links neutral. Add partner CTA only as a separate post-verification action with written approval. | Direct grader | Separate verify versus submit placement | Never monetize the verification result or imply official CardSparky verification. | Default no affiliate |
| Card Collecting 101 → Where to Buy | Medium/high beginner need | Explain channels and risks, then disclosed marketplace links. | EPN; TCGplayer only for relevant TCG content; Fanatics if covered | Channel + audience category | Include local shops/shows and neutral alternatives. | 90–180 |
| Release Calendar | Product discovery | Link only to currently available exact product/search with timestamp. | Fanatics/approved marketplace | Release/product ID + source timestamp | No false availability, scarcity, or preorder guarantee. | 90–180 |
| Portfolio / storage risk | High-value risk management | Educational checklist, optional insurance resource after value-independent trigger. | CIS or written insurance partner | Generic risk-guide CTA; do not send collection value | Counsel/state gate; no advice or guaranteed coverage. | 90–180+ |
| Home Shop & Grade | Low/general | Do not relaunch until contextual pilots succeed. If used, one curated module, `page='home'` only. | Best validated program | Home placement + campaign | Strong disclosure; editorial selection; frequency cap. | Last |
| Research Tools Guide | Research neutrality | Keep plain official links. | None by default | Normal content analytics only | Preserve trust in source recommendations. | No affiliate |
| eBay Manager / Push success / seller inventory | Seller’s own operation | Keep plain links. | None | None | Avoid self-referral and conflict with seller workflow. | No affiliate |
| CardSparky marketplace checkout/cart/subscription | First-party transaction | No third-party affiliate placements. | None | First-party commerce only | Avoid distraction and conflicting seller duties. | No affiliate |
| Community/forum posts | User-generated discussion | Do not auto-affiliate or rewrite member links. | None initially | N/A | Moderation, author consent, spam, and disclosure complexity outweigh benefit. | No affiliate |

---

## 14. 30 / 90 / 180-day plan

### Days 0–30: verify, disclose, consolidate, and baseline

**Program/account gate**

- Assign a business owner for each configured value.
- Log into each network directly; record account entity, approved sites/apps/channels, account
  status, accepted agreement/version, tax/payout readiness, public ID ownership, eligible markets,
  and reporting access.
- Mark Amazon and TCGplayer disabled until evidence is attached. Verify EPN before retaining tracked
  links.
- Review current official terms and disclosure language with counsel. Do not rely on this audit’s
  paraphrase as acceptance of terms.

**Immediate UX/compliance recommendation**

- Add a proximal eBay disclosure to Active Listings and Deal Finder; if that cannot be done promptly,
  temporarily emit plain untracked eBay links or pause the CTA.
- Draft the sitewide monetization policy and Amazon statement, but publish the Amazon statement only
  with an approved account and legal review.
- Keep the seller’s own eBay listing links plain.

**Architecture and data decision**

- Select Denick as control plane and `tex7275_Content.affiliate_cards` as the only promotional-card
  source.
- Plan retirement of CardSparky Auth card CRUD, `tex7275_Affiliates` routes, unmounted referral
  routes/services, and incompatible migrations. Preserve history before deletion in a future task.
- Define IDs, entities, role separation, manifest contract, direct/redirect policy, data dictionary,
  consent classes, retention, and incident/kill-switch runbook.
- Define merchant host/path allowlists and link validation.

**Measurement baseline**

- Measure eligible page views and task completion without adding placements.
- Establish network-report baseline and confirm whether current eBay clicks/conversions appear.
- Audit GTM/CMP behavior and regional privacy obligations.
- Write test cases before implementation: config failure, direct versus redirect, disclosure,
  allowed hosts, unique click token, bots, report idempotency, reversal, settlement, and pause.

**Day-30 exit gate:** no pilot until EPN evidence, exact disclosure, privacy basis, canonical source,
link allowlists, and measurement design are approved.

### Days 31–90: foundation and two narrow pilots

**Build the minimum foundation**

- Versioned Denick program/account/placement/campaign/link/disclosure records.
- CardSparky placement resolver and program-policy direct/redirect modes.
- Minimal click ledger with opaque IDs and privacy controls.
- EPN report import/reconciliation using only the method available under the accepted account.
- Link health, stale-config alerting, audit log, role controls, and kill switches.
- Disclosure and link component shared by Home/Learn/eBay exits.
- Remove page leakage: Home consumes only Home placements; grading/storing consume the canonical
  Denick source.

**Pilot A: eBay**

- Active Listings and Deal Finder only.
- Distinct page/placement/campaign/link IDs; distinct embedded-widget ID if enabled.
- Maintain an unmonetized or existing-link baseline/holdout where contract and product ethics allow.
- Measure approved net commission plus pricing-task completion, return to CardSparky, complaint,
  link-error, and reversal guardrails.

**Pilot B: one supplies partner**

- Choose BCW or Amazon only after approval and link-rights verification.
- One Learn storage/shipping context, a limited product set, neutral alternatives, and explicit fit
  criteria.
- No generic Home module during the pilot.

**Day-90 exit gate:** expand only if account/report reconciliation works, disclosures are 100%
covered, no trust/accessibility/privacy blocker exists, and at least one placement has verified
approved net commission with acceptable guardrails. Revenue amount alone is insufficient.

### Days 91–180: operationalize successful channels

- Add conversion adjustments, settlements, accountant reconciliation, dashboard, and month close.
- Add contract/policy review reminders, link-health automation, privacy retention jobs, and incident
  drills.
- Retire duplicate CardSparky routes and tables through a separate approved migration project after
  backups and consumer cutover.
- Expand successful supplies placements to the full storage/shipping journey.
- Consider a direct grading partnership only with written terms and neutral compare design.
- Consider CIS insurance only after insurance/legal/privacy review and a data-minimized referral
  design.
- Consider TCGplayer only after segment demand, approved current link generation, and an
  end-to-end report test.
- Consider Fanatics/release placements only after exact covered properties and feed/content rights
  are confirmed.
- Test Home only after contextual channels prove user value; use a separate holdout and frequency
  cap.
- Publish a quarterly transparency review: active programs, material policy changes, complaint
  summary, paused merchants, and trust metrics.

**Day-180 decision:** keep only channels with reconciled approved/paid value, positive or neutral
user guardrails, manageable operations, and current policy approval. Shut down the rest.

---

## 15. KPIs and definitions

### Compliance and quality, required before revenue KPIs

| KPI | Definition | Recommended gate |
|---|---|---|
| Disclosure coverage | Eligible affiliate renders with the approved visible disclosure / all eligible renders. | **100%**; pause affected placement on any systematic miss. |
| Approved-link coverage | Active affiliate links whose account, contract, host, and link version are current / all active links. | **100%**. |
| Link success | User-initiated links reaching the allowlisted destination without CardSparky error. | ≥99% over a rolling 7 days; pause below threshold until diagnosed. Merchant anti-bot health checks require care. |
| Config freshness | Age of published manifest and last successful fetch. | Alert at 2× expected TTL; serve last known good only within approved stale window. |
| Reconciliation match | Network conversions with valid account/event and expected campaign/link mapping / imported conversions. | ≥95% for channels that promise click/sub-ID reporting; investigate before financial close. |
| Disclosure/policy age | Days since program terms and disclosure were reviewed. | Within the program’s change cadence; mandatory review on notice/change. |
| Substantiated trust complaints | Valid complaints about hidden sponsorship, misleading ranking, unsafe merchant, or wrong destination. | One serious deceptive/safety incident triggers immediate pause and review. |

### Funnel and commercial KPIs

- **Eligible impressions:** placement opportunities meeting audience, page, consent, and program
  eligibility. Do not substitute all page views.
- **Viewable affiliate impressions:** placement actually rendered/viewable under the defined rule.
- **Valid outbound clicks:** user-initiated, non-bot, non-duplicate clicks.
- **CTR:** valid outbound clicks / viewable affiliate impressions.
- **Network click match rate:** network clicks carrying expected campaign/sub-ID / valid first-party
  clicks, allowing documented reporting lag.
- **Conversion rate:** approved network actions / valid outbound clicks. Also show pending and gross
  separately.
- **EPC:** approved net commission / valid outbound clicks.
- **Net commission per 1,000 eligible views:** approved net commission / eligible views × 1,000.
- **Reversal rate:** reversed commission / initially reported commission and reversed actions /
  reported actions.
- **Settlement realization:** paid commission / approved payable commission for closed periods.
- **Incremental net contribution:** experimental lift in approved net commission minus engineering,
  content, legal, vendor, support, tax/accounting, and operational costs.

### Product and trust guardrails

- pricing/research task completion;
- time to complete task;
- return-to-CardSparky rate after an outbound click;
- 7/30-day retention for exposed versus holdout cohorts;
- support/contact rate and complaint taxonomy;
- broken/misleading merchant landing reports;
- accessibility defects;
- page performance and layout shift;
- content helpfulness; and
- unsubscribe/consent withdrawal where relevant.

Report confidence intervals and sample sizes. Do not optimize CTR when approved net commission,
user outcomes, or trust move in the wrong direction.

---

## 16. Cost and effort

These are rough planning ranges, not vendor quotes or commitments. They assume one existing React /
Express / MySQL stack, reuse of Denick authentication/admin patterns, and no major procurement delay.

| Workstream | Size | Initial effort | Ongoing effort / external cost |
|---|---|---:|---|
| Program/account/terms inventory | M | 1–2 product/ops person-weeks + counsel/accountant review | Quarterly/change-triggered review; vendor response time unknown. |
| Disclosure/content policy | S–M | 0.5–1 content/UX week + legal review | Review each new medium/program and policy change. |
| Denick control-plane expansion | M–L | 3–5 engineering weeks + 1 QA week | Low engineering maintenance; program owner data stewardship. |
| Link resolver, direct/redirect modes, allowlists, click ledger | L | 4–7 engineering weeks + 1–2 security/QA weeks | Monitoring, incident response, link-health maintenance. |
| First network conversion adapter and reconciliation | M–L | 2–4 data/backend weeks + finance QA | Roughly 0.05–0.1 finance/ops FTE; network API/report constraints unknown. |
| Each additional program adapter | M | 1–3 engineering/data weeks after foundation | Contract/report variance can make this larger. |
| Dashboard and experiment reporting | M–L | 3–5 engineering/analytics weeks | Monthly analysis and experiment review. |
| Consent/privacy/CMP and notices | M–L | 2–4 engineering/UX weeks + privacy counsel | CMP/vendor fees unknown; DSAR/retention operations. |
| Duplicate-route/table retirement | M | 1–2 engineering weeks + migration/rollback QA | One-time, only after verified cutover and backup. |
| Content refresh for supplies/grading/insurance | M per category | 1–2 editorial/product weeks + subject/legal review | Quarterly or policy/price-change review. |
| Operations after several programs | M | — | Plan 0.1–0.25 product/affiliate-ops FTE plus finance/legal support before scale. |

External cash costs remain unknown: counsel, accounting/tax, consent platform, monitoring, affiliate
network tooling, creative/content licensing, and vendor-specific data/feed access. Do not assume
public programs have no fees or that public creative/product data can be reused. Obtain quotes and
accepted terms before a business case.

Opportunity cost matters. A placement producing commission can still be negative if it slows core
collection/pricing work, increases support, or weakens subscription trust.

---

## 17. Legal, tax, privacy, and operating gates

### Program and contract gate

- Confirm entity, domain/app/channel approval, promotional methods, geography, content and image
  rights, deep-link rules, redirect/shortener rules, paid search/social/email/mobile rules,
  self-purchase/own-listing rules, sub-ID restrictions, attribution, exclusions, returns/reversals,
  reporting access, payment, audit, suspension, and termination.
- Record accepted agreement versions and change notices. Public landing pages are not the complete
  contract.
- Review trademark/logo/creative use. An affiliate relationship does not imply endorsement or a
  general trademark/content license.

### Advertising and consumer-protection gate

- US counsel approves FTC/material-connection disclosure, placement, ranking claims, “deal” claims,
  testimonials, free products, and merchant comparison.
- Program-specific disclosure can exceed baseline law.
- Keep evidence for product, archival, UV, condition, shipping, grading, savings, and insurance
  claims. Remove unsupported hardcoded prices/rates from purchase contexts.
- Review accessibility and dark-pattern risk.

### Privacy gate

- Map CardSparky, Denick, analytics/CMP, network, merchant, and vendor data flows.
- Decide controller/service-provider roles and contracts; update privacy/cookie notices.
- Determine consent/opt-out obligations by visitor jurisdiction and tracking implementation.
- Minimize IDs, referrers, IP/network data, account links, and sensitive collection/insurance data.
- Implement access, deletion, correction, consent withdrawal, retention, breach, and vendor review.
- Review child/youth implications for TCG content.

### Insurance gate

- Insurance counsel confirms whether compensation, referral wording, lead collection, comparison,
  or quote facilitation requires producer licensing or specific disclosures in each state.
- Do not collect health, financial, household-security, exact collection-value, address, or quote
  data unless required, contracted, secured, and disclosed.
- Show availability and insurer/agency identity; do not guarantee coverage, claims, or savings.

### Tax and accounting gate

- Accountant confirms entity/tax forms, income recognition, foreign currency, withholding,
  receivables, refunds/reversals, unclaimed balances if any, and record retention.
- Reconcile network statements to cash. Pending/estimated commission is not received revenue.
- Keep affiliate commission separate from marketplace GMV, seller proceeds, subscriptions, and
  first-party marketplace commission.
- If CardSparky ever pays user affiliates, that is a separate program requiring identity/tax,
  sanctions, fraud, payout, unclaimed-property, contract, and privacy design. Do not revive the
  dormant code.

### Security and operations gate

- Threat model redirect abuse, account takeover/revenue hijack, malicious editor URLs, webhook
  forgery, report-file attacks, credential leakage, duplicate conversions, payout changes, and bot
  traffic.
- Vault secrets; least-privilege credentials; two-person sensitive changes; backups and rollback;
  on-call owner and incident runbook.
- Test link/account kill switches quarterly.

---

## 18. Stop, pause, and no-go criteria

### Immediate pause

Pause a program or placement immediately when any of these occurs:

- account suspension, unverified ownership, expired/unclear terms, or program request to stop;
- missing or incorrect visible disclosure on an active placement;
- unexpected destination/redirect, wrong merchant/account ID, open-redirect behavior, or suspected
  revenue hijack;
- a substantiated deceptive ranking, safety, insurance, privacy, or self-referral incident;
- credential/webhook/report compromise or unexplained conversion/settlement duplication;
- link success below 99% for a rolling day with material user impact;
- conversion-to-statement or statement-to-bank variance above 5% after reporting lag for a channel
  that should reconcile; or
- inability to honor a required deletion/consent/retention obligation.

### Pilot stop

Pre-register the exact sample calculation. If no baseline exists, use a minimum **six-week** window
that includes normal weekday/weekend variation and at least **500 valid outbound clicks** before a
commercial conclusion, unless a compliance/trust issue stops it earlier. This is a recommended
planning floor, not a universal statistical guarantee.

Stop or redesign a pilot if:

- no network-valid click or conversion evidence can be reconciled end to end;
- there is no approved net commission after the prewritten minimum sample, unless the product value
  alone justifies keeping an unmonetized link;
- net contribution remains negative after two bounded test cycles;
- the primary user task completion falls by 5% relative or a retention guardrail falls by 3%
  relative versus holdout, pending statistical and practical review;
- substantiated commercial-trust complaints exceed 0.5% of exposed sessions or reach five cases,
  whichever occurs first;
- reversals/invalid traffic exceed the program baseline or cannot be explained;
- content freshness cannot be maintained within the promised review interval; or
- operating/legal/support cost makes the channel uneconomic even with positive gross commission.

The numerical product guardrails are proposed starting values. Product, analytics, legal, and
finance owners must approve them before the test; they must not be loosened after seeing results.

### Permanent no-go

- Do not launch a program without direct approval evidence and accepted terms.
- Do not monetize the seller’s own listing, user-generated forum links, certificate validity result,
  first-party checkout, or safety/tax/legal conclusion under the initial architecture.
- Do not launch an insurance placement without jurisdiction and referral-model clearance.
- Do not use a first-party redirect when a program requires direct Special Links or prohibits the
  behavior.
- Do not use PII or collection data in a network sub-ID.
- Do not reactivate dormant user-referral/payout code. Design that business separately if ever
  approved.

---

## 19. External primary sources

All URLs below were accessed **2026-12-31**. Content was rephrased for licensing compliance. A
primary URL’s availability does not establish CardSparky enrollment or approval.

| ID | Primary source | Use in this audit |
|---|---|---|
| S1 | [eBay Partner Network — Affiliate disclosure FAQ](https://partnernetwork.ebay.com/resources/affiliate-disclosure-faq) | EPN relationship disclosure and proximity/visibility guidance. |
| S2 | [eBay Partner Network — Network Agreement / legal](https://partnernetwork.ebay.com/legal) | Current EPN agreement entry point. Automated access encountered an eBay challenge; human review is required. |
| S3 | [eBay Developers — Creating an EPN Tracking Link](https://developer.ebay.com/api-docs/buy/static/ref-epn-link.html) | Official `mkevt`, `mkcid`, `mkrid`, `campid`, `toolid`, `customid` structure and marketplace rotation IDs. |
| S4 | [eBay Partner Network — Special business models](https://partnernetwork.ebay.com/resources/special-business-models) and [campaign/link guidance](https://partnernetwork.ebay.com/solutions/step-2-creating-campaigns-links-and-ads) | Promotional-method review, campaigns, and Custom ID use. Automated access encountered an eBay challenge. |
| S5 | [Amazon Associates — Operating Agreement](https://affiliate-program.amazon.com/help/operating/agreement) | Special Links, compliance, required Amazon Associate identity statement, tax/privacy/termination framework. |
| S6 | [Amazon Associates — affiliate disclosure help](https://affiliate-program.amazon.com/help/node/topic/GHQNZAU6669EZS98) | Link-level disclosure and required site statement. |
| S7 | [Amazon Associates — Participation Requirements](https://affiliate-program.amazon.com/gp/associates/help/operating/participation/) | Program-policy entry point and use restrictions. |
| S8 | [TCGplayer — Partner Guidelines](https://help.tcgplayer.com/hc/en-us/articles/31411199594391-TCGplayer-Partner-Guidelines) | Audience use, own-seller/personal-use caution, program conduct. Automated fetch returned 403; only indexed official-page evidence is relied on. |
| S9 | [impact.com — Apply to Brands](https://help.impact.com/en/support/solutions/articles/155000004349-step-2-apply-to-affiliate-programs) | Application/approval and contract-specific program terms. |
| S10 | [impact.com — Sub ID & Shared ID Parameters Explained](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/tracking/tracking-links/link-parameters/sub-id-and-shared-id-parameters-explained-for-partners) | Sub-ID capture and click/action correlation. |
| S11 | [Ultra PRO — Breaker PRO](https://ultrapro.com/pages/breakerpro) | Public creator/affiliate path and content/FTC guidelines. |
| S12 | [BCW Supplies — Affiliate Program Overview](https://www.bcwsupplies.com/affiliate/account/welcome/) | Application/review and link/coupon program existence. |
| S13 | [Collectibles Insurance Services — Affiliate Program](https://collectinsure.com/affiliates/) | Official collectibles-insurance partnership path. |
| S14 | [Fanatics — Affiliates](https://www.fanatics.com/affiliates/x-2712+z-928231036-1795439153) | Official affiliate entry point and public partner categories. Automated fetch returned 403; human review required. |
| S15 | [PSA — Partnerships](https://www.psacard.com/info/partnerships) | Official PSA partnership entry point; no general CardSparky affiliate terms inferred. Automated fetch returned 403. |
| S16 | [CGC Cards — Affiliates](https://www.cgccards.com/affiliates/) | Official submission-center/group-submitter/authorized-dealer relationships; no revenue-share inference. |
| S17 | [Beckett — Grading](https://beckett.com/grading) and [Beckett terms](https://beckett.com/tos) | Official service/terms entry points; no current general grading affiliate program inferred. |
| S18 | [US Federal Trade Commission — Guides Concerning the Use of Endorsements and Testimonials in Advertising](https://www.ftc.gov/system/files/ftc_gov/pdf/P204500%20Guides%20Concerning%20Endors%20and%20Testimonials.pdf) | Material-connection and clear/conspicuous disclosure framework. |

---

## 20. Final recommendation and blockers

### Recommended decision

Approve a **compliance-and-measurement foundation**, not an affiliate-placement expansion. Treat the
current eBay implementation as an unverified pilot candidate. Treat Amazon and TCGplayer as
configured but inactive. Consolidate affiliate cards into Denick, archive the duplicate/dormant
paths, and require account evidence plus end-to-end conversion reconciliation before reporting
revenue.

### Blocking unknowns

1. EPN, Amazon, and TCGplayer/Impact enrollment, current standing, approved properties/methods,
   contract terms, tax/payout readiness, and reporting access were not available.
2. No affiliate traffic, click, conversion, commission, reversal, or payout history was available.
3. No current consent/CMP behavior, visitor geography, or privacy-law applicability assessment was
   performed.
4. No legal, tax/accounting, or insurance-referral review has approved the proposed architecture or
   disclosure text.
5. The TCGplayer link’s supported deep-link syntax was not verified.
6. Product/image/feed rights were not established for any merchant.
7. Live database rows were not inspected. Public endpoints showed empty promotional-card arrays,
   but that is not a database integrity audit.
8. Public checks did not execute a merchant click or purchase because doing so could distort
   attribution and was unnecessary for a safe read-only audit.

These blockers do not prevent architecture and disclosure work. They prevent claims of current
approval, conversion, rate, eligibility, or revenue and prevent expansion into new affiliate
placements.
