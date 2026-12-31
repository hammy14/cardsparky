# CardSparky Task #2842 — LEGO® Set-Collecting Vertical Feasibility Study

**Project Tracker:** Project 148, task #2842  
**Date / research access date:** 2026-12-31  
**Geographic lens:** United States first, with global notes  
**Deliverable type:** Recommendations only. No application code, database, migration, Project Tracker, or deployment changes were made.  
**Trademark note:** LEGO® is a trademark of the LEGO Group, which does not sponsor, authorize, or endorse this internal study or the product concepts discussed here.

> **Evidence discipline.** Statements about CardSparky cite current repository files and line ranges. External factual claims cite primary sources, usually the organization’s own policy, documentation, or product page. Competitor feature descriptions are what those vendors say their products do, not independently measured quality or market-share claims. No market size, CardSparky/LEGO collector overlap, API right, conversion rate, or revenue has been assumed as fact. Planning ranges and test thresholds are explicitly recommendations, not measured results.

---

## 1. Executive decision

### Recommendation

**Do not add LEGO set collecting inside the CardSparky product or brand now. Do not fund a production build now. Approve only a low-cost, separate-brand validation experiment, subject to a data-rights gate. If that experiment does not clear every source-rights and demand threshold in §13, do not pursue the vertical.**

This is a three-part decision:

1. **CardSparky-integrated launch: NO-GO.** The current product, brand mark, navigation, catalog, collection record, valuation logic, content, and eBay listing mapper are card-specific. A LEGO mode would be more than a category addition. It would require a second domain model inside an already broad product.
2. **Separate-brand production launch: NO-GO today.** A neutral brand would solve much of the audience and naming conflict, but it would not solve data, image, pricing, or trademark rights. Those rights are not yet established.
3. **Separate-brand discovery: CONDITIONAL GO.** Run a text-first, no-code or disposable prototype under a neutral name that does not contain “LEGO.” Do not use LEGO logos, package photography, instructions, or third-party images. Start commercial development only after written source permissions and measurable collector intent.

The default decision on current evidence is **do not pursue**. A separate-brand experiment is justified only because it is reversible and can answer the unknowns without contaminating CardSparky or committing to a second catalog operation.

### Why

- **Brand mismatch:** “CardSparky,” its stacked-card icon, “My Cards,” and the product’s tiers and learning content all promise cards, not general collectibles (`/Users/endimac/cardsparky/src/components/CardSparkyLogo.jsx:1-24`; `/Users/endimac/cardsparky/src/App.jsx:33-39,123-164`; `/Users/endimac/cardsparky/src/context/AuthContext.jsx:10-28,37-62`).
- **Model mismatch:** CardSparky stores one flat card holding with sport, player/card name, card number, rookie/serial/grading fields, and SportsCardsPro/PriceCharting IDs. LEGO collection tracking needs set variants, inventory versions, parts, colors, minifigures, completeness, seal/box/instruction state, storage volume, and region-specific offers (`/Users/endimac/cardsparky/server.js:1650-1669,1899-1982`).
- **Rights are unresolved:** LEGO’s public fan-site guidance is framed for non-commercial use. It bars the LEGO logo on unofficial sites, advises against LEGO in a domain, and says a disclaimer cannot cure improper use [S1]. LEGO’s current Terms of Use prohibit public or commercial reuse of LEGO.com text and images without written permission [S3].
- **Catalog data is possible but fragmented:** Rebrickable says its downloadable catalog data is available for commercial use with attribution [S8], but its API has no pricing and instructs bulk users to use CSV [S9]. Brickset’s visible Web Services page offers a “Request an API key” link and says initial keys are limited to 100 calls/day; as of December 2026, quota-increase requests are not accepted until paid usage is available, and copycat-site keys may be revoked. Current key availability and terms must be confirmed directly before any pilot [S12]. Brick Owl has useful catalog and price endpoints, but detailed catalog access is partner-restricted, marketplace use needs prior permission, display requires attribution, and it offers no image license [S13]. BrickLink documents catalog and six-month price-guide APIs, but the public API manual reviewed here does not itself grant CardSparky commercial republication rights [S14].
- **Competition already covers the obvious jobs:** Rebrickable says it tracks boxed sets and loose parts and calculates missing parts [S11, S22]; Brickset provides own/want and configurable collection fields [S21]; BrickEconomy markets valuation and retirement forecasts [S23]; Brickfact markets retail price comparison and sealed-set collection tracking [S24]. A new product needs a validated unmet job, not merely feature parity.
- **No demand or economics evidence exists:** This study found no CardSparky telemetry establishing LEGO-collector overlap, no validated willingness to pay, no source-cost quotes, and no lawful price-data package priced for this use case. Therefore it provides hypotheses and gates, not a forecast.

---

## 2. Scope, method, and limits

### In scope

- Current CardSparky architecture, brand, catalog, collection, pricing, subscriptions, affiliate plumbing, and eBay workflow.
- US-first LEGO set collection tracking, with global implications.
- Official LEGO trademark/fan-site and website-content rules.
- Candidate catalog, inventory, pricing, marketplace, and affiliate sources.
- Factual competitor/product claims from first-party pages.
- Product fit, operational cost, legal questions, risks, revenue hypotheses, option scoring, and a validation experiment.

### Out of scope

- Legal advice. A qualified US trademark/copyright lawyer must review any commercial concept.
- Live database inspection, source API registration, vendor outreach, contract negotiation, or price quotes.
- Market sizing or user-overlap estimation. No defensible primary evidence was found for either.
- Implementation, schema design approval, brand naming, visual identity, or deployment.
- Marketplace launch, part recognition, computer vision, or MOC/instruction hosting.

### Confidence labels

- **High:** directly supported by current source code or an explicit source policy.
- **Medium:** supported by vendor documentation, but commercial applicability still requires confirmation.
- **Low / hypothesis:** product or revenue proposition to test.

---

## 3. CardSparky today: what can and cannot be reused

### 3.1 Technical shape

CardSparky is a React 18/Vite SPA with an Express 5/MySQL backend (`/Users/endimac/cardsparky/package.json:4-25`). The frontend calls a centralized API and a separate Denick content origin (`/Users/endimac/cardsparky/src/config/api.js:1-23`). This shell, authentication, account, billing, event tracking, content delivery, and affiliate configuration are potentially reusable as shared platform services.

The current user journey is explicitly card-oriented:

- My Cards contains All Card Summary, Purchase Name, Player Summary, Add Cards, and Individual Cards (`/Users/endimac/cardsparky/src/App.jsx:33-39,43-68`).
- Navigation calls the collection destination “Cards,” with Set Explorer, Search, Analysis, eBay Manager, Marketplace, and Learn around it (`/Users/endimac/cardsparky/src/context/AuthContext.jsx:126-139`).
- Subscription copy promises card lookup, card-count limits, cost basis/ROI, and eBay selling (`/Users/endimac/cardsparky/src/context/AuthContext.jsx:31-63`).
- The app has a separate admin research workbench and customer read-only Set Explorer over shared card-catalog data (`/Users/endimac/cardsparky/src/context/AuthContext.jsx:44-55,70-74`).

**Reusable:** account/auth patterns, tier framework, generic portfolio calculations, audit/history concepts, affiliate link plumbing, API-client conventions, content-shell patterns, eBay OAuth foundations, and some table/filter components.

**Not reusable without domain separation:** the collection record, catalog schemas, add flow, card search, price-source links, summaries, set-completion semantics, eBay listing aspects/category mapping, learning corpus, terminology, and brand.

### 3.2 Brand is structurally card-first

The canonical logo draws stacked rectangular cards with a “CS” face and spark (`/Users/endimac/cardsparky/src/components/CardSparkyLogo.jsx:1-24`). The authenticated header and footer display “CardSparky” beside that mark (`/Users/endimac/cardsparky/src/App.jsx:123-142`). The SEO default says “Trading Card Marketplace” and describes trading-card valuation (`/Users/endimac/cardsparky/src/services/seoService.js:30-37`).

This makes an in-brand LEGO section hard to explain. “CardSparky LEGO” would imply either that LEGO sets are cards or that CardSparky is becoming a generic collectible platform. The latter would conflict with the strongest current positioning recommendation, which is to narrow CardSparky around card education and collection-value tracking rather than broaden it further.

A separate neutral brand would preserve CardSparky’s meaning and reduce consumer confusion. It also makes a clean legal rule possible: **do not put LEGO in the brand, product name, logo, social handle, app-store developer name, or domain.** LEGO’s public Fair Play page specifically says the LEGO logo must not appear on an unofficial site, the word mark should not be placed in an internet address, and disclaimers do not repair an otherwise improper presentation [S1]. Because those fan-site guidelines are expressly framed around non-commercial use, counsel must not treat them as a commercial license.

### 3.3 Current card catalog model

CardSparky splits catalogs into sport/category databases with substantially repeated set tables. A representative `Sets` table contains card-specific fields such as `TotalCards`, `Memorabilia`, `Rookie`, `Autograph`, `Serial`, `CardType`, `ParallelInsertVariation`, and `InsertName`, plus release and catalog-status fields (`/Users/endimac/cardsparky/db-backups/sets-schema-pre-141-20261228.sql:143-187`). The same shape is repeated for gaming and non-sports sets (`/Users/endimac/cardsparky/db-backups/sets-schema-pre-141-20261228.sql:804-848,945-989`).

The customer catalog search joins a card row to its set and returns number, name, variation, card type, and loose price (`/Users/endimac/cardsparky/server.js:1682-1709`). Set-name autocomplete searches a sport-specific set table for set name, year, brand, and category (`/Users/endimac/cardsparky/server.js:1813-1828`).

That design cannot represent a LEGO set inventory faithfully. Reusing `Sport` as “LEGO,” `Card` as a set name, and `Number` as a set number would allow a shallow list but would discard the product’s defining data: inventory versions, part/color quantities, minifigures, packaging/instruction state, missing elements, alternate builds, and set-region variants.

### 3.4 Current user collection model

The add endpoint requires `Sport`, `Year`, `Card`, and `Name`, then inserts one flat `CardValue` row with rookie, serial, grade, grade-specific prices, owner, and two card-pricing provider IDs (`/Users/endimac/cardsparky/server.js:1649-1669`). The list endpoint filters by sport/name/rookie/serial and summarizes `UngradedPrice` and `Cost` (`/Users/endimac/cardsparky/server.js:1899-1955`). Inline editing only allows card-oriented fields and provider IDs (`/Users/endimac/cardsparky/server.js:1961-1982`). Overall collection value is `SUM(UngradedPrice)`, grouped by sport (`/Users/endimac/cardsparky/server.js:2280-2293`).

The frontend’s canonical fields are sport, year, card set, name, number, type, rookie, serial, quantity, ungraded price, cost, grader, grade, and SportsCardsPro/PriceCharting IDs (`/Users/endimac/cardsparky/src/constants/cardFields.js:6-38`). Its type choices are Base, Insert, and Parallel, and its price tiers are card grades (`/Users/endimac/cardsparky/src/constants/cardFields.js:81-111`). The guided entry flow starts with a sport, then a card set, then player/card details, grading, and rookie status (`/Users/endimac/cardsparky/src/components/AddCards/AddCardWizard.jsx:5-18,23-60,79-132`).

A LEGO collection item is an **owned copy of a catalog set**, not a card row. One user may own the same set as sealed, opened complete, built/displayed, used incomplete, parts-only, or multiple copies in different storage locations. The current single price and card-grade model cannot express those states without overloading fields and creating misleading valuation.

### 3.5 Current valuation and selling paths

CardSparky links holdings to PriceCharting or SportsCardsPro products, refreshes mapped values sequentially, and stores the provider’s loose price as `UngradedPrice` (`/Users/endimac/cardsparky/server.js:3683-3735,3750-3819`). That mapping has no LEGO set identifier or new-sealed/used-complete/incomplete distinction.

The eBay pathway is technically useful but semantically card-specific. It builds title and item aspects from year, card set, player, card number, parallel, rookie, serial, grader, and grade, then searches a trading-card category (`/Users/endimac/cardsparky/src/services/cardToEbay.js:23-67,70-97`). The publish endpoint loads those same card fields and requires a user-provided public image URL (`/Users/endimac/cardsparky/server.js:4124-4164`). A LEGO seller path would need new categories, aspects, condition/completeness rules, package dimensions, shipping economics, and an approved image policy.

CardSparky already has runtime Amazon and eBay affiliate identifiers and link builders (`/Users/endimac/cardsparky/src/config/affiliate.js:14-19,48-79`). That plumbing can be reused, but each program’s current agreement, disclosures, category treatment, and brand restrictions still apply.

---

## 4. LEGO sets versus cards: domain comparison

| Dimension | Cards in CardSparky today | LEGO set-collecting requirement | Consequence |
|---|---|---|---|
| **Primary identifier** | Sport + year + set + player/name + card number + variation; provider IDs. | Set number plus variant suffix; source-specific set IDs; UPC/EAN where available; part design IDs, element IDs, colors, minifigure IDs, and inventory-version IDs. Rebrickable documents set variants such as `8043-1` and regional packaging/instruction variants [S10]. | A set number alone is insufficient for every region/version and cannot identify parts or inventory revisions. Maintain a canonical internal ID plus per-source mappings. |
| **Variant structure** | Base, insert, parallel, serial-numbered card, autograph/memorabilia, grader/grade. | Regional set variants, packaging/instruction differences, alternate inventories, part mold/print/color substitutions, minifigure variants, promotional bundles, and alternate builds. | Variants need normalized entities and provenance, not free text. |
| **Completeness** | Checklist completion asks whether individual cards are owned. | Completeness asks whether every required part/color/quantity, minifigure/accessory, sticker, and instruction is present. Box, extra parts, and packaging are separate claims. BrickLink distinguishes new/used and sealed/complete/incomplete [S15]. | A “complete” flag needs a definition, evidence date, and potentially a missing-items list. Set completeness is computational and can change when source inventories are corrected. |
| **Price object** | One card, often condition/grade-specific. | Whole set by condition, region, and currency; current retail offer; secondary-market set sale/listing; individual part/minifigure values; optional part-out value. Shipping can be material for large boxes. | Do not blend MSRP, active asking prices, sold prices, and part-out value. Show source, geography, condition, observation type, currency, timestamp, and sample basis. |
| **Condition** | Raw versus professionally graded, with numeric grade and grader. | New sealed, new complete/incomplete, used complete/incomplete, built/displayed, box/instruction/sticker state, discoloration/wear, smoke/odor, and seal/box damage. BrickLink’s rules show how much set and part condition differ [S15]. | Card grading fields cannot be reused. Condition must be structured but leave room for notes and photos. |
| **Inventory unit** | Usually one card row with quantity. | Owned set copies, boxes, assembled models, loose part lots, minifigures, and storage containers; one user can own multiple differently conditioned copies. | Model an owned instance or lot separately from the catalog set. Quantity-only loses cost, condition, and location history. |
| **Storage** | Binder, top loader, slab, card box; small item dimensions. | Sealed boxes, assembled displays, disassembled bags/bins, loose parts by color/type, instructions and boxes stored separately. | Storage location, status, dimensions/volume, and container references matter. Shipping and insurance differ. |
| **Valuation** | Current mapped value, cost, portfolio P/L, card-grade tiers. | Retail and aftermarket value by condition; completeness deductions; part/minifigure aggregation; duplicate copies; transaction costs; shipping; currency; possibly liquidation versus replacement value. | A single `UngradedPrice` is misleading. Use multiple labeled estimates and never imply realizable proceeds. |
| **Release / retirement** | Release date and product/set lifecycle, often tied to annual card products. | Announced/on-sale dates, region-specific availability, backorder/out-of-stock, “retiring soon,” and observed retirement. LEGO.com has an official US “Retiring Soon” collection [S6], but that does not establish a complete historical retirement API. | Store lifecycle observations with source and date. Never present a vendor prediction as an official retirement date. |
| **Licensing / marks** | Sports leagues, teams, players, manufacturers, grading companies, and card imagery can carry rights. | LEGO word/logo, product photos, package art, building instructions, minifigure/brick marks, and third-party entertainment IP within themes. LEGO.com content is not licensed for commercial copying by default [S2, S3]. | Rights are a first-order product dependency, especially images. Catalog-data permission does not automatically include imagery or licensed-theme assets. |
| **Operations** | Per-sport set/card ingestion, provider mapping, card prices, checklist QA. | Set catalog, inventory revisions, parts/colors, source crosswalks, release/retirement observations, regional retail offers, used/new prices, condition normalization, missing-part calculations, and correction workflows. | This is a separate data product and ongoing editorial/ETL operation, not a one-time import. |

### Minimum fit-for-purpose data model if validation passes

This is a recommendation, not a schema change:

- `catalog_set`: canonical set identity, display name, set number, theme, year, piece count, age range, source provenance.
- `set_variant` and `inventory_version`: regional/packaging/instruction or source revision, effective dates, confidence.
- `part`, `color`, `element`, `minifigure`, and `inventory_item`: normalized component graph and required quantity.
- `source_mapping`: Rebrickable, BrickLink, Brick Owl, LEGO, UPC/EAN, and other IDs, each with rights/source metadata.
- `lifecycle_observation`: announced, available, backorder, retiring-soon, retired/observed-unavailable, with region, source, and timestamp.
- `offer_observation` and `market_observation`: retail/marketplace, asking/sold/summary, condition, completeness, currency, geography, shipping treatment, timestamp, and source license.
- `owned_set_instance`: user, catalog variant, condition, completeness claim, sealed/built state, purchase date/cost/currency, quantity only when copies are genuinely homogeneous, storage location, notes, and user images.
- `missing_item`: part/color/quantity or other component missing from an owned instance.
- `valuation_snapshot`: method, source set, assumptions, low/central/high where justified, and timestamp. Avoid a false single “market value.”

Do not place these entities into the existing `CardValue` table or repeated sport set tables. If built, use a separate service/schema boundary with shared account IDs and shared infrastructure only where contracts are explicit.

---

## 5. Audience and brand fit

### What is known

- CardSparky’s UI, tier copy, catalog terminology, logo, and learning corpus are card-focused (§3).
- LEGO collecting has active specialist products across collection tracking, parts/build completion, marketplaces, price comparison, and investment-style forecasts [S11, S21-S24].
- LEGO’s own affiliate program accepts websites that drive validated sales and supplies approved banners, text, and product links [S4]. This establishes an affiliate opportunity, not market demand for a new tracker and not permission to reuse arbitrary LEGO.com content.

### What is not known

- What percentage of CardSparky users also collect LEGO sets.
- Whether existing users want multiple collectible categories in one account.
- Whether US LEGO collectors want another collection tracker.
- Which unmet job would cause them to switch or pay.
- Whether users care more about sealed-set portfolio value, used-set completeness, parts/building, retail deal alerts, storage, insurance records, or seller operations.
- Acquisition cost, retention, willingness to pay, or affiliate conversion.

No proxy should be converted into a number. Existing specialist competitors prove that the job exists, not that a new entrant can acquire or retain users.

### Fit by option

**Inside CardSparky:** poor. The name and experience create a category error, and a LEGO section would compete with unfinished card work for navigation, content, QA, support, and data operations.

**Separate neutral brand:** plausible but unvalidated. A separate brand can speak to brick/set collectors, adopt correct terminology, avoid LEGO in the domain, and keep CardSparky focused. Shared ownership could be disclosed without presenting the products as one mixed catalog.

**Do not pursue:** strongest current risk-adjusted fit. It protects focus while rights and user demand remain unknown.

---

## 6. Data and API feasibility, rights, and commercial terms

### 6.1 Official LEGO sources

| Source | What it can support | Current public position | Feasibility conclusion |
|---|---|---|---|
| **LEGO.com product/instruction pages** [S3, S5, S6] | Official product facts, instruction lookup, US retail context, and a current “Retiring Soon” page. | LEGO.com Terms say site material is for personal/non-commercial download and cannot be copied or distributed publicly/commercially without written permission. Images are specifically protected [S3]. | Use as human research/verification only unless LEGO grants written commercial/content rights. Do not scrape or republish text, photos, or instructions. No general public product-catalog API was identified in the official sources reviewed. |
| **LEGO affiliate program** [S4] | Approved banners, text, product links, tracking, and commission on validated sales. | Program confirms commission but does not publish a rate on the public page. Network terms and approval apply. | Apply only after concept validation. Ask whether an approved product feed/API and image license are available to affiliates. Do not infer that affiliate approval grants catalog-republication rights. |
| **Fair Play / personal-project guidance** [S1, S2] | Naming and presentation risk guidance. | Public fan-site guidance is for non-commercial reference, prohibits unofficial logo use, advises against LEGO in domains, and requires a non-affiliation disclaimer; commercial brand/content use is more restricted. | Neutral brand and domain are mandatory recommendations. Obtain counsel and, where needed, written LEGO permission before commercial launch. |

### 6.2 Rebrickable

Rebrickable is the most feasible **catalog bootstrap** reviewed:

- Its downloads page says catalog files are free for personal and commercial use when Rebrickable is acknowledged as the source [S8].
- Its API exposes official-set/part/minifigure catalog data and authenticated user collections, but does not include set/part pricing [S9].
- It directs bulk catalog consumers to CSV downloads instead of API calls. The API documentation says it is overloaded, averages one request per second, and may block abusive clients [S9].
- Its model includes set variants and inventory relationships that CardSparky lacks [S10].

**Rights gate:** confirm in writing that the exact downloaded fields, derived database, update cadence, caching, customer-facing display, and commercial subscription use are allowed. Treat image URLs and images separately. The reviewed commercial-data statement does not establish a commercial image license, and underlying LEGO or contributor imagery may have different rights. Attribute Rebrickable visibly if used.

**Product role:** baseline catalog and inventory graph, not valuation.

### 6.3 Brickset

Brickset’s API is unsuitable as the sole production dependency under its current public terms:

- Brickset’s visible Web Services page currently offers a “Request an API key” link.
- Initial keys are limited to 100 calls/day.
- As of December 2026, Brickset says it is not accepting quota-increase requests until paid usage is available.
- It may revoke keys used for copycat websites.

Brickset can remain a manual research/verification source or a future licensed partner. The request link does not establish approval or production-scale access. Before any pilot, confirm current key availability and terms directly with Brickset, and do not design an MVP that requires production-scale Brickset calls without confirmed access, a written commercial agreement, and sufficient quota [S12].

### 6.4 Brick Owl

Brick Owl has promising catalog and price endpoints but explicit constraints:

- 600 requests/minute plus separate daily per-user quotas.
- Primarily intended for inventory synchronization and catalog access.
- Marketplace or marketplace-service use needs prior permission.
- Displayed catalog and pricing data must link back to Brick Owl.
- No Brick Owl image license is available.
- Detailed catalog information and bulk dumps require partner/catalog approval.
- Price-history endpoints provide current and historical summaries in GBP and update daily [S13].

**Product role:** possible price/availability source after written permission, attribution design, currency normalization, and confirmation that collection valuation in a paid US product is permitted. It cannot solve product imagery.

### 6.5 BrickLink

BrickLink is commercially relevant because its API manual documents:

- OAuth credentials for every request.
- Catalog item retrieval.
- Inventory management.
- Price-guide statistics for new/used items, currently for sale and last-six-month sales, including country/currency parameters [S14].
- Set condition semantics that distinguish new/used and sealed/complete/incomplete [S15].

The LEGO Group acquired BrickLink in 2019 [S7]. That relationship does **not** grant an unrelated product permission to republish BrickLink catalog, price, or image data.

**Rights gate:** the public manual proves technical capability, not CardSparky’s commercial display, storage, redistribution, derivative analytics, or image rights. Obtain written approval and review BrickLink’s current Terms of Service [S16]. Ask specifically about storing historical summaries, showing them behind a subscription, cache duration, attribution, US-country filters, and linking users to marketplace listings.

**Product role:** candidate secondary-market price and seller workflow after approval; not assumed.

### 6.6 eBay

The eBay Browse API searches active items by keyword, category, GTIN, product ID, image, and item aspects [S17]. It is useful for active listing discovery, not a substitute for a licensed historical sold-comps feed. eBay’s API License Agreement is changeable and must be reviewed for data display, retention, deletion-notification, and derivative-use obligations [S18].

CardSparky already has eBay OAuth/listing foundations, but the current mapper is trading-card-specific (§3.5). A LEGO vertical would need a separate product mapper and condition taxonomy. Do not label active asking prices as sold value.

### 6.7 Recommended source stack, only if permissions clear

1. **Canonical catalog/inventories:** Rebrickable CSV under confirmed commercial terms and attribution.
2. **Official retail links/content:** LEGO affiliate-approved links/assets/feed only; otherwise store links, not copied content.
3. **Secondary price evidence:** one written, approved commercial agreement with BrickLink or Brick Owl; eBay active listings only as a separately labeled signal under eBay terms.
4. **Images:** affiliate-approved official assets, separately licensed source assets, or user-owned uploads under a clear UGC policy. Never assume a data license includes images.
5. **Provenance:** retain field-level source, source ID, retrieval date, region, currency, condition, and license version.

A launch without lawful images is possible but less attractive. A launch without lawful catalog and price rights is not.

---

## 7. Competitor and substitute baseline

These are current first-party product claims, not market-share, quality, or accuracy findings.

| Product | First-party factual claim | Implication for a new product |
|---|---|---|
| **Rebrickable** | Stores/manages boxed sets and loose parts [S11]; can calculate missing parts and export/buy those parts [S22]. | A new tracker should not enter with only “list the sets I own.” Completeness or parts features already have a specialist benchmark. |
| **Brickset** | Users can mark sets owned/wanted; optional collection fields and an Advanced Collection Manager add more state [S21]. | Basic own/want and metadata tracking are baseline features. Its constrained API also limits using it to recreate that experience [S12]. |
| **BrickLink** | Operates a catalog/marketplace and exposes catalog, inventory, and price-guide APIs [S14, S25]. | Marketplace liquidity and transaction data are not easy to replicate. Integrate lawfully rather than launch another marketplace first. |
| **BrickEconomy** | Markets current values, forecasts, and retirement predictions for sets/minifigures [S23]. | “Investment” positioning exists. Any competing forecast would need a transparent, testable method and should label predictions as predictions. This study did not validate BrickEconomy’s accuracy. |
| **Brickfact** | Describes itself as a price-comparison and collection-tracking product, including sealed-set secondary-market values [S24]. | Retail deal comparison and sealed portfolio tracking are not open whitespace. |

### Possible differentiated wedges to test

Do not choose among these without interviews:

- **Household inventory and storage:** copy-level location, box/instruction separation, insurance export, photos, and replacement value.
- **Used-set completeness:** fast missing-part audit, confidence score, cost-to-complete, and one-click wanted-list export.
- **US seller operations:** landed cost, condition/completeness checklist, shipping dimensions, net proceeds, and eBay/BrickLink listing preparation.
- **Privacy-first personal catalog:** import/export and ownership without social features or investment hype.
- **Cross-collection household view:** cards plus sets at the account level only, while each category keeps a separate brand and model. This must not become one overloaded item table.

The validation experiment should force participants to rank these jobs and show their current workaround.

---

## 8. Revenue hypotheses, not forecasts

No revenue projection is supportable until source rights, traffic, conversion, retention, and willingness to pay are measured.

### H1 — Subscription

**Hypothesis:** collectors will pay for copy-level records, valuation provenance/history, used-set completeness, storage/insurance exports, and alerts.

- CardSparky’s existing tier prices are not evidence of LEGO-collector willingness to pay.
- Test at least three clearly stated price points on the prototype.
- Keep basic own/want tracking free because specialist products already offer it.
- Do not sell forecasts or “investment-grade” values until methodology and rights support the claim.

### H2 — Affiliate commerce

- **LEGO.com:** official program pays an undisclosed public-page commission on validated product sales and provides approved creative/link assets [S4]. Exact rate, cookie/attribution window, product exclusions, geography, and feed access require the affiliate-network agreement.
- **Amazon US:** the current standard schedule lists Toys at 3% of qualifying revenue [S20]. Terms can change; confirm category assignment and operating agreement at launch.
- **eBay Partner Network:** pays a category-based share of qualifying gross merchandise bought after an eligible click, with transaction caps and exceptions; the public high-level page does not expose the applicable LEGO-set rate in the fetched content [S19]. Confirm the partner dashboard/contract rather than assume a percentage.
- **BrickLink/Brick Owl:** no current affiliate revenue assumption is made. Seek a written partner/referral arrangement if product validation passes.

Affiliate revenue is attractive because it aligns with retail discovery and missing-part completion, but it can bias recommendations. Rank offers by user-selected criteria and disclose affiliate relationships.

### H3 — Seller tools

**Hypothesis:** high-volume sellers could pay for multi-channel inventory, condition/completeness templates, pricing evidence, and listing preparation.

This is the highest-operational-complexity hypothesis. It adds OAuth, marketplace contracts, order/inventory sync, tax/returns/customer-service concerns, and support. It should follow a collector MVP, not lead it.

### H4 — Advertising or sponsored placement

Possible only after meaningful audience scale. It risks trust and requires clear sponsorship labeling. No revenue estimate is made.

### Excluded from the initial model

- A new native marketplace.
- Buying/reselling sets on the company’s own balance sheet.
- Paid use of unlicensed official imagery or instructions.
- Selling raw third-party data.
- Forecasting appreciation as financial advice.

---

## 9. Build, data, content, and operating cost

These are **planning estimates in person-weeks/hours**, not vendor quotes or a budget. No loaded labor rate, legal quote, API price, hosting profile, or support volume was provided, so converting them into dollars would fabricate precision.

| Workstream | Discovery experiment | Separate-brand MVP if gates pass | Ongoing burden |
|---|---:|---:|---:|
| **Legal and source clearance** | 1–2 product/operations weeks plus outside-counsel time; vendor response time unknown. | Contract and privacy review; trademark/name clearance; UGC and takedown terms. | Policy monitoring, renewals, attribution audits, takedowns. |
| **Brand and product design** | 1–2 person-weeks for neutral naming screen, prototype, interviews, and landing test. | 2–4 person-weeks for identity, information architecture, onboarding, responsive UX. | Content/design iteration. |
| **Catalog and provenance pipeline** | 1–2 person-weeks for a disposable sample and source mapping after permission. | 4–8 engineering person-weeks for imports, IDs, inventory versions, deltas, provenance, QA, and correction tools. | Estimated 0.1–0.3 engineering FTE plus editorial QA; actual load depends on sources/cadence. |
| **Collection and storage model** | No-code form or disposable prototype, 1–2 person-weeks. | 5–8 engineering person-weeks for owned instances, conditions, completeness, locations, import/export, history, and tests. | Support, migrations, import-format changes. |
| **Pricing and valuation** | Manual/static labeled examples only, after rights check. | 4–8 engineering person-weeks for provider integration, currency/region/condition normalization, snapshots, provenance, and stale/error states. | API fees unknown; daily jobs, source changes, outlier/quality review. |
| **Frontend/account/billing integration** | Use a prototype, not CardSparky production. | 3–6 engineering person-weeks if shared account/billing services are safely extracted; more if copied from the monolith. | Dependency, security, and release maintenance. |
| **Content** | 15 interview scripts/results plus 3–5 prototype explanations, about 20–40 editorial hours. | 8–12 US-first foundation guides, glossary, condition/completeness rules, source/valuation explanations, and affiliate disclosures: roughly 80–140 editorial hours plus legal review. | Estimated 12–24 editorial hours/month for releases, retirement notes, source changes, and link checks. |
| **QA, privacy, security, operations** | 1 person-week to define data handling and analytics minimization. | 3–6 engineering/QA person-weeks for test fixtures, backups, monitoring, accessibility, account deletion/export, and incident runbooks. | Estimated 0.1–0.25 operations/QA FTE before customer-support load. |

**Indicative MVP total:** about **18–34 engineering/product person-weeks plus 80–140 editorial hours, outside counsel, source/API fees, and vendor lead time**. This excludes a marketplace, mobile scanning, image recognition, MOCs/instructions, loose-parts warehouse tooling, and international localization.

The range is wide because the principal cost variable is contractual: a source may permit a simple attributed import, require a paid partnership, restrict derived display, or deny the use case.

### Why in-brand is not materially cheaper

An in-brand version could reuse the shell, but it would still need the catalog, owned-instance model, valuation system, content, legal work, and QA. It would also add migration and navigation complexity to the card monolith. The apparent shortcut is likely false economy.

---

## 10. Key legal, data-rights, product, and operational questions

All must have an owner and written answer before production approval.

### Trademark and presentation

1. Can a paid, ad-supported, or affiliate-supported product use the LEGO word mark nominatively in navigation, metadata, app-store copy, and paid ads, and in what form?
2. Is the proposed neutral product name/domain clear of LEGO and confusingly similar brick-toy brands?
3. What exact non-affiliation disclaimer and trademark notice should appear, and where?
4. Can the product show theme names or third-party franchise names/logos, and under which rights?
5. Which icons or brick/minifigure silhouettes risk functioning as LEGO marks?

### Content and images

6. Which source grants commercial rights to product names, descriptions, piece counts, inventories, thumbnails, and full-size images?
7. Are image rights transferable through an API/data vendor, or must each image class be separately licensed?
8. Can users upload photos of their own sets/boxes, and what moderation, DMCA/takedown, privacy, and publicity process is required?
9. Can building-instruction links be deep-linked without hosting/copying the files? Hosting or copying is not recommended.

### Catalog and derived data

10. Does Rebrickable’s commercial-download permission cover a paid SaaS, local caching, a derived canonical database, customer exports, and long-term storage of old versions?
11. What attribution is required for each source and each screen/export?
12. Can BrickLink/Brick Owl price summaries be stored historically, shown behind a paywall, blended into estimates, and exported?
13. What deletion, refresh, audit, and source-termination obligations apply?
14. If a source agreement ends, can user-owned records remain when source fields/images must be removed?

### Valuation and commerce

15. What constitutes a sold price versus listing price, and does the provider permit the intended label?
16. How will condition, completeness, box/instructions, shipping, fees, currency, and geography affect a displayed estimate?
17. Does a price source cover US transactions sufficiently for a US-first claim? No adequacy claim is made today.
18. Which eBay/marketplace categories, aspects, seller policies, and deletion-notification obligations apply?
19. What disclaimers are needed for estimates, forecasts, affiliate rankings, and tax/insurance exports?

### Privacy and global operations

20. Which user data is necessary? Avoid children-focused features and age inference. LEGO appeals to children, creating heightened product-design and privacy sensitivity even if the intended customer is an adult collector.
21. How are export/deletion, image metadata, precise storage location, and household inventory protected?
22. What changes for UK/EU GDPR, consumer law, VAT-inclusive prices, affiliate programs, and country-specific trademark law?

---

## 11. Risk register

| Risk | Likelihood now | Impact | Mitigation / gate |
|---|---|---|---|
| **Trademark or implied-affiliation challenge** | Medium | High | Neutral brand/domain; no LEGO logo; counsel review; written permission where needed; prominent non-affiliation notice. |
| **Image/content infringement** | High without a licensed source | High | No official-site scraping; approved affiliate assets, explicit image license, or user-owned photos under UGC terms. Stop if no sustainable image path. |
| **Catalog license changes or API revocation** | Medium | High | Written terms, source abstraction, provenance, export/termination plan, cached-data rights, second-source crosswalk. |
| **Price rights or labels are inadequate** | High until confirmed | High | Written commercial permission; source/method/time/condition labels; no sold-comps claim from asking data. |
| **Weak differentiation** | High | High | Problem interviews and prototype test against current tools; stop if users see no unmet job. |
| **CardSparky brand dilution and roadmap distraction** | High for in-brand option | High | Reject in-brand launch; separate P&L/backlog/brand; explicit investment cap. |
| **Incorrect completeness or variant mapping** | Medium | High | Versioned inventories, source confidence, corrections, user overrides, never assert certainty without evidence. |
| **Valuation trust failure** | Medium | High | Multiple labeled values; stale flags; no appreciation guarantees; outlier handling; reproducible methodology. |
| **Large-set shipping makes value misleading** | Medium | Medium | Separate item value, shipping, fees, and net estimate; US region filters. |
| **Affiliate incentives distort rankings** | Medium | Medium | User-controlled sort, methodology disclosure, affiliate disclosure, non-affiliate options. |
| **Global currency/region errors** | High if launched globally early | Medium | US-first boundaries; region/currency on every offer; no global price claim from US data. |
| **Security/privacy exposure from household inventory/photos** | Medium | High | Minimize data, stable user IDs, private by default, encryption/access controls, image metadata stripping, deletion/export. |
| **Operational sprawl** | High | High | Catalog-only MVP; no marketplace, MOC hosting, scanning, or loose-parts commerce in phase one. |

---

## 12. Decision matrix

**Scoring:** 1 = poor, 5 = strong. Weighted totals are out of 100. Scores are current judgment, not measured market results.

| Criterion | Weight | Add inside CardSparky | Separate neutral brand | Do not pursue now |
|---|---:|---:|---:|---:|
| Strategic/audience fit | 20 | 2 | 4 | 1 |
| Data and rights certainty | 20 | 2 | 2 | 5 |
| Architecture/domain fit | 15 | 1 | 3 | 5 |
| Differentiated user value | 10 | 3 | 3 | 1 |
| Revenue evidence | 10 | 2 | 2 | 1 |
| Cost and reversibility | 15 | 2 | 2 | 5 |
| Effect on CardSparky focus | 10 | 1 | 3 | 5 |
| **Weighted total** | **100** | **37** | **55** | **68** |

### Interpretation

- **Do not pursue now (68)** wins on current evidence because it avoids unresolved rights and focus costs. It scores poorly on upside because no market test has established upside.
- **Separate brand (55)** is the only viable build structure if validation creates evidence. It preserves brand clarity and allows the correct model, but rights and costs remain unresolved.
- **Inside CardSparky (37)** should be rejected even if demand validates. Its only material advantage is shell reuse, which does not offset the brand/model conflict.

### Stage-gate recommendation

- **Gate 0:** no production work.
- **Gate 1:** written source/data/image feasibility plus counsel’s naming/presentation opinion.
- **Gate 2:** collector problem and intent experiment passes §13.
- **Gate 3:** produce a separate-brand business case with real vendor quotes, instrumented pilot results, and a bounded MVP.
- **If any gate fails:** record the finding and select **do not pursue**. Do not fall back to an in-brand shortcut.

---

## 13. Low-cost validation experiment

### Objective

Test whether US adult LEGO set collectors have a painful, recurring job that current tools do not solve well enough, and whether CardSparky’s owner can lawfully source the minimum data needed. Do not test a generic “Would you use a LEGO tracker?” question.

### Budget and duration recommendation

- **Duration:** 3–4 weeks.
- **Cash cap:** **$750 excluding outside-counsel fees** for interview incentives and tightly targeted traffic. This is a recommended experiment cap, not a forecast.
- **Build cap:** **no production code and no production database.** Use a clickable prototype plus a disposable form/spreadsheet or no-code private pilot.
- **Brand:** neutral working name and domain without “LEGO”; no logos, package art, official photos, building instructions, or third-party images.

### Step A — Rights preflight, run in parallel with interviews

Send written use-case questions to Rebrickable, BrickLink, Brick Owl, and the LEGO affiliate program. Include paid subscription, US commercial display, storage/history, attribution, images, derived values, exports, and termination handling.

**Pass only if all are true:**

1. At least one catalog/inventory source confirms the intended commercial SaaS use in writing.
2. At least one price source confirms customer-facing commercial display and storage terms in writing, or the MVP explicitly excludes valuation.
3. There is a sustainable image plan: approved licensed assets or user-owned uploads reviewed by counsel.
4. Counsel sees a viable neutral name/presentation and disclaimer path.

**Immediate stop:** any required source denies the use, commercial image rights remain unavailable and user photos cannot support the concept, or the product would depend on scraping LEGO.com/competitor sites.

### Step B — Problem interviews

Recruit **15 US adults who currently own at least 20 sets**, deliberately mixing sealed investors/sellers, display builders, used-set buyers, and household collectors. Do not recruit only CardSparky users.

Ask them to demonstrate, not merely describe:

- Current tracker/spreadsheet and last update.
- How they record duplicate copies, cost, condition, box/instructions, location, and missing parts.
- Last time they valued, sold, insured, moved, or completed a set.
- Biggest data-quality failure and how they handled it.
- Whether Rebrickable, Brickset, BrickLink, BrickEconomy, Brickfact, or a spreadsheet already solves the job.
- Which proposed wedge in §7 would cause switching.

**Interview success:** at least **10 of 15** independently identify the same recurring top-three problem, show a current workaround, and rate the cost/friction high enough to try a replacement. At least **6 of those 10** must say their current primary tool does not adequately solve it.

**Stop:** responses fragment across unrelated jobs, the pain is annual/rare, or current tools satisfy at least 10 of 15 participants.

### Step C — Text-first landing test

Create two neutral landing-page variants around the interview winner, not a generic collection tracker. Examples:

- “Know which parts, instructions, and boxes are missing before you buy or sell a used set.”
- “Find every boxed set and its insurance record by room, shelf, or storage bin.”

Show exact proposed behavior, data sources as “pending approval” where applicable, privacy posture, and three candidate prices. Use affiliate-neutral copy and no protected imagery.

Acquire **300 qualified US visits** from collector communities/ads that permit the promotion. Keep source cohorts separate.

**Demand success:**

- At least **12%** join the pilot waitlist after seeing the intended price range, and
- At least **20% of waitlist members** click a clearly labeled, nonbinding “reserve a paid plan” action after one price is shown.

These are decision thresholds chosen for this experiment, not industry benchmarks.

**Stop:** waitlist conversion is below **6% after 500 qualified visits**, paid-plan intent is below **10% of waitlist members**, or one traffic source accounts for more than 70% of conversions and cannot be repeated.

### Step D — Concierge pilot

Invite **30 waitlist members**. Give them a private no-code workflow that accepts set number, copy condition, completeness, storage, cost, and one user-owned photo. Manually provide the winning outcome; do not automate a catalog pipeline before rights clear.

**Behavior success:**

- At least **18 of 30** enter 10 or more owned set copies.
- At least **9 of 30** return within 14 days without an incentive reminder and update/add data.
- At least **6 of 30** complete the paid-plan reservation action after experiencing the workflow.
- At least **80% of entered set numbers** can be mapped accurately with the approved candidate source; log every failure and variant ambiguity.

**Stop:** participants will not enter enough data, do not return, data mapping is materially unreliable, or manual support exceeds 20 minutes per active user per week for the core job.

### Decision after the experiment

Proceed to a separate-brand MVP business case only if **rights preflight, interviews, landing test, and concierge behavior all pass**. One strong metric cannot compensate for a rights failure. Do not use affiliate clicks as the primary product-demand metric.

---

## 14. US-first launch boundary and global notes

### US-first boundary

A valid US MVP would state:

- Prices are USD and US-region unless labeled otherwise.
- Retail offers, availability, retirement observations, affiliate eligibility, taxes, shipping, and marketplace listings are US-specific.
- Values distinguish item price from shipping, sales tax, marketplace fees, and estimated net proceeds.
- Condition follows a documented taxonomy, with any BrickLink mapping attributed and not represented as universal.
- User-facing estimates show source, timestamp, region, currency, condition, completeness, and observation type.

### Global considerations

- **Identifiers/variants:** regional packaging, instructions, set variants, UPC/EAN, and promotional bundles can differ [S10].
- **Prices:** MSRP, VAT inclusion, discounts, currencies, duties, and shipping vary. Never convert a US price and call it a local market value.
- **Release/retirement:** launch dates, assortment, stock, and retirement observations can differ by country. The US “Retiring Soon” page is not a global lifecycle database [S6].
- **Affiliates:** LEGO, Amazon, and eBay programs, rates, qualifying transactions, disclosures, and availability differ by country.
- **Privacy:** UK/EU GDPR applies to personal data; Brick Owl explicitly calls out UK/EU GDPR handling for API personal data [S13]. Other regions add local privacy and consumer rules.
- **Trademark/unfair competition:** LEGO’s Fair Play page notes national-law differences [S1]. Obtain country-specific advice before localized commercial launch.
- **Language/content:** set names, theme names, condition terms, instructions, and support must be localized rather than machine-translated without review.
- **Marketplace operations:** seller verification, tax, returns, product safety, consumer cancellation rights, and prohibited-item rules vary.

Do not launch globally by merely enabling currencies. Expand one country at a time after source, affiliate, legal, tax, and support readiness.

---

## 15. Final go/no-go statement

**Current production decision: NO-GO.**

- **NO-GO:** LEGO collecting as a CardSparky tab/category.
- **NO-GO:** a production separate-brand build before written data/image/price rights and demand evidence.
- **CONDITIONAL GO:** the capped separate-brand experiment in §13.
- **DEFAULT AFTER EXPERIMENT:** do not pursue unless every mandatory rights and demand gate passes.

If the gates pass, the next deliverable should be a separate-brand MVP brief with signed/approved source terms, a rights matrix by field and asset, real vendor and counsel quotes, pilot metrics, a canonical data model, and an explicit exclusion list. It should not be a CardSparky schema extension.

---

## 16. Primary external sources

All sources were accessed **2026-12-31**. External source content is paraphrased; no source is quoted at length.

- **[S1] LEGO Group — Fair Play, notices and policies.** Trademark, unofficial-site, logo, domain, disclaimer, copyright, and non-commercial fan-site guidance.  
  https://www.lego.com/en-us/legal/notices-and-policies/fair-play/
- **[S2] LEGO Group — Using LEGO products for personal projects.** Commercial promotional/marketing use warning and recommendation to seek qualified IP counsel.  
  https://www.lego.com/en-us/service/help-topics/article/using-lego-products-for-personal-projects
- **[S3] LEGO Group — Terms of Use (last modified 2026-02-27 on the page).** Personal/non-commercial website-content use; text/image/copyright/trademark restrictions.  
  https://www.lego.com/en-us/legal/terms-of-use
- **[S4] LEGO Group — LEGO.com Affiliate Program, US.** Validated-sale commissions and affiliate-provided official banners, text, and product links; no public rate stated.  
  https://www.lego.com/en-us/page/affiliate-program
- **[S5] LEGO Group — Building Instructions, example official set record.** Official set-number instruction lookup and product metadata context.  
  https://www.lego.com/en-us/service/buildinginstructions/9797?locale=en-us
- **[S6] LEGO Group — LEGO Sets Retiring Soon, US.** Official current US “Retiring Soon” collection.  
  https://www.lego.com/en-us/categories/last-chance-to-buy
- **[S7] LEGO Group — Acquisition of BrickLink.** Official ownership announcement.  
  https://www.lego.com/en-us/aboutus/news/2019/november/lego-bricklink
- **[S8] Rebrickable — Free LEGO Catalog Database Downloads.** Commercial-use and attribution statement for downloadable data.  
  https://rebrickable.com/downloads/
- **[S9] Rebrickable — API v3 Documentation.** Catalog/user-collection scope, no pricing, CSV requirement for bulk use, authentication, throttling, and overload notice.  
  https://rebrickable.com/api/v3/docs/
- **[S10] Rebrickable — Set Variants and Inventories.** Variant suffixes and regional packaging/instruction examples.  
  https://rebrickable.com/help/set-variants-and-inventories/
- **[S11] Rebrickable — Getting Started.** Vendor description of boxed-set and loose-part collection management.  
  https://rebrickable.com/help/users-getting-started/
- **[S12] Brickset — Brickset Web Services.** Visible “Request an API key” link; 100-call/day limit for initial keys; December 2026 quota-increase pause until paid usage is available; possible copycat-site key revocation; and the need to confirm current key availability and terms directly before a pilot.  
  https://brickset.com/article/52666/brickset-web-services
- **[S13] Brick Owl — API Documentation.** Rate/daily quotas, marketplace permission, attribution, image-license restriction, partner catalog access, and price-history characteristics.  
  https://www.brickowl.com/api_docs
- **[S14] BrickLink — API Manual.** OAuth, catalog, inventory, and price-guide capabilities.  
  https://static.bricklink.com/alpha/default/api_wiki.html
- **[S15] BrickLink — Item Condition.** New/used and sealed/complete/incomplete condition definitions for sets, parts, and minifigures.  
  https://www.bricklink.com/help.asp?helpID=102&viewType=shop
- **[S16] BrickLink — Terms of Service.** Current service/content terms requiring contract review before commercial API use.  
  https://v2.bricklink.com/en-us/terms-of-service
- **[S17] eBay Developers Program — Browse API.** Active-item search capabilities and criteria.  
  https://developer.ebay.com/api-docs/buy/api-browse.html
- **[S18] eBay Developers Program — API License Agreement.** Current developer/API terms and update obligation.  
  https://developer.ebay.com/join/api-license-agreement
- **[S19] eBay Partner Network — Rate Card.** Category-based qualifying-transaction commissions, windows, caps, and exceptions.  
  https://partnernetwork.ebay.com/our-program/rate-card
- **[S20] Amazon Associates — Standard Commission Income Statement.** Current US Toys category rate of 3%.  
  https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ
- **[S21] Brickset — FAQ / collection management.** Own/want and collection-management behavior.  
  https://brickset.com/faq
- **[S22] Rebrickable — Building LEGO Sets/MOCs.** Missing-parts calculation/export and purchase workflow.  
  https://rebrickable.com/help/building-lego-set-mocs/
- **[S23] BrickEconomy — About Pricing.** Vendor’s description of value and retirement/forecast methodology; accuracy not independently validated here.  
  https://www.brickeconomy.com/faqs-pricing
- **[S24] Brickfact — Who We Are and How We Work.** Vendor’s description as a price-comparison and collection-tracking product.  
  https://brickfact.com/about-us
- **[S25] BrickLink — Catalog Help.** Vendor description of its catalog as a reference for released LEGO products.  
  https://www.bricklink.com/help.asp?helpID=176&viewType=shop

---

## 17. Blockers to any production approval

1. No written commercial permission has been obtained for the proposed catalog/inventory use.
2. No lawful, sustainable product-image source has been established.
3. No written commercial price-display/storage right has been established.
4. No trademark/name/presentation legal opinion has been obtained.
5. No CardSparky-user overlap, external collector demand, willingness to pay, conversion, retention, CAC, or support-cost evidence exists.
6. No source/API/counsel cost quotes exist.
7. No differentiated job has passed interviews or behavior testing.

Until those are resolved, “separate-brand experiment only” is the maximum responsible commitment.
