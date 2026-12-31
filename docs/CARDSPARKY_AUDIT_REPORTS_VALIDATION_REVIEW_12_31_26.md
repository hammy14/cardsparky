# Four CardSparky audit reports validated against source and catalog data

## Correction resolution — 2026-12-31

**Current status:** All twelve original correction items are resolved. No credential literal appears in the four corrected reports or this validation review. The architecture report now records a non-secret verification method that establishes the tracked deploy value is an active credential for the configured remote database, so its Critical rating is supported.

### Correction checklist

| Original correction | Current resolution |
|---|---|
| 1. Credential copied into report | **Resolved.** No tracked manifest password, hard-coded JWT fallback value, assigned-secret value, JWT-shaped value, private-key block, or other credential-like literal was found in the five documents. The architecture report records that validation loaded `DB_PASSWORD`, compared it in memory with both manifest literals without displaying any value, then used the same environment credentials to connect to the configured remote `DB_HOST` and query the CardSparky schemas read-only (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:20,125-129,281`). The in-memory match establishes that the tracked literal equals the configured password, and remote authentication establishes that the credential is active. Because tracked files expose an active credential that grants access to live CardSparky schemas, the Critical rating is supported without disclosing the secret. |
| 2. Conditional JWT severity | **Resolved.** The fallback is High, and Critical impact is explicitly conditional on an environment starting with it (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:157-162`). |
| 3. eBay authorization scope | **Resolved.** The report now covers both unauthenticated routers, mutable and administrative operations, the owner-name authorization defect, and existing route-specific limiters (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:133-143`). |
| 4. Authenticated API cache | **Resolved.** The report states the service-worker-control, prior-cache, and offline/error-fallback preconditions and keeps cache exclusion as the primary fix (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:151-155`). |
| 5. Catalog transaction remedy | **Resolved.** The finding is Medium, accounts for admin-only access and retryable upserts, and separates the sport-database transaction from a durable, reconcilable queue update (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:166-171`). |
| 6. Architecture test details | **Resolved.** The report now assigns 78 failures to live-server suites, one to `PriceSearchButton`, and cites `/price-guide` from line 668 (`2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:16,92-105,168`). |
| 7. Catalog semantics | **Resolved.** The report calls 585,486 a variation-granularity row count, treats 0.0077% as a row-level indicator, describes 3,483 rows as key collisions rather than duplicates, and does not treat `full` as checklist proof (`2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:17-23,135,154-158`). |
| 8. Provenance schema | **Resolved.** The report says the current one-row-per-set map cannot represent arbitrary provider identities and proposes a generic one-to-many provider/key child mapping or explicit schema additions (`2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:203-208`). |
| 9. External source and market claims | **Resolved.** Catalog provider statements are unverified research questions with primary-source approval gates, while the product report omits factual competitor comparisons and labels positioning recommendations as opinion (`2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md:178-197`; `2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:11,107-109,173`). |
| 10. UX counts and false positives | **Resolved.** The report uses the corrected stated-method counts, confirms all 17 image tags have `alt`, retains sidebar `aria-label`, and treats 83 clickable divs as candidates requiring classification rather than confirmed failures (`2836_CARDSPARKY_UX_ACCESSIBILITY_REVIEW_12_31_26.md:118-145,244-259`). |
| 11. Accessibility severity, mobile, and WCAG | **Resolved.** Focus conclusions are narrowed pending rendered testing, Individual Cards is recognized as stacked on mobile, and target size is correctly attributed to WCAG 2.2 SC 2.5.8 (`2836_CARDSPARKY_UX_ACCESSIBILITY_REVIEW_12_31_26.md:169-173,224-235,262-270`). |
| 12. Dormant AI framing | **Resolved.** The product report identifies the code as unmounted scaffolding, distinguishes external Degree Grading copy from a CardSparky feature, and frames the concern as future activation/marketing risk (`2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md:21-27,113-120,146-152`). |

### Final validation

All material corrections remain in place. The credential is redacted from all five documents, the active-credential verification supports the architecture report's Critical classification, and no blocker remains.

**Final verdict**: READY_TO_COMMIT

This final correction re-review changed only this validation document. It did not modify application code, credentials, databases, tracker state, or deploy files.

---

## Historical validation — pre-correction

The reports contain substantial valid evidence: the live catalog totals reconcile exactly, and the JWT fallback, service-worker API caching, unauthenticated eBay mounts, non-transactional catalog writes, and 52 unmounted route modules are present in the current tree. They should not be committed as-is because the architecture report reproduces a credential literal, the catalog report overstates what its duplicate and completeness metrics prove, the UX report contains false and method-dependent counts, and the product report treats dormant AI scaffolding as a shipped product feature. Competitor, provider, licensing, and market-position claims also need current sources or removal. **Watch for: confirmed credential duplication inside the report itself; confirmed broader eBay authorization gaps than the architecture report describes; confirmed false UX image/focus/clickable-div conclusions; confirmed unmounted AI grading and counterfeit routes.**

**Historical verdict (before corrections)**: NEEDS_CHANGES — commit after corrections.

## High-level view

The architecture report identifies real security defects, but its evidence handling and scope need correction. A credential-like literal is tracked in both deploy manifests, the JWT secret has a hard-coded fallback, every successful same-origin API GET can enter the service-worker runtime cache, and the catalog import handlers have no transaction. The report must redact the credential, distinguish an unverified potentially live credential from a confirmed current production secret, and expand the eBay finding beyond Browse quota abuse.

The live read-only catalog query matches all headline totals: 585,486 set-table rows, 23,534 card rows in Baseball and Pokemon, 45 distinct card-bearing set IDs, 44 rows marked `full`, 2,289 demand-queue rows, and zero `set_source_map` rows in all 23 category databases. The report's interpretation is less reliable than its arithmetic: the denominator contains parallel/insert-granularity records, `full` does not prove checklist completeness, and the 3,483 “exact duplicates” only collide on six selected identity columns.

The UX contrast calculations and main CSS citations are accurate. The accessibility severity table is not ready to publish because several source counts are stale or generated by inadequate grep patterns, all 17 current image tags have `alt`, and scoped custom focus styling does not prove that most controls lose the browser's native focus indicator.

The product report correctly describes the heuristic inside `aiGradingService.js` and the placeholder image check in `counterfeitDetectionService.js`. Those services are reachable only from unmounted route modules, however, and the live “AI grading” copy examined here describes an external grading company rather than CardSparky's own feature. The market comparison remains explicitly unverified and should not be presented as audit evidence without sources.

<details>
<summary>Issues (12)</summary>

1. **Credential copied into the report (confirmed)** — The architecture report repeats a tracked credential literal and calls it live without verification. Redact every occurrence and describe current validity as unverified.
2. **Conditional JWT severity (confirmed)** — The hard-coded fallback and missing startup guard are real, but Critical impact requires an environment that actually uses the fallback. State that condition and classify the configuration defect separately from an active compromise.
3. **eBay authorization scope understated (confirmed)** — Both mounted eBay routers and the owner-name-based admin market-search check expose more than anonymous Browse quota consumption. Replace the narrow finding with the full authorization boundary and correct the claim that no other route-specific limiters exist.
4. **Authenticated API cache (confirmed)** — The service worker stores all successful same-origin API GETs and has no application cache-clear caller. Keep the disclosure finding, state its offline/error-fallback preconditions, and exclude authenticated responses from runtime caching.
5. **Catalog transaction remedy incomplete (confirmed)** — Both imports can partially apply, but retryable upserts and admin-only access reduce severity; the queue write also uses another pool. Define a realistic transaction/reconciliation boundary and downgrade unless operational evidence supports High.
6. **Architecture test detail stale (confirmed)** — The headline 79/162 result still matches, but `PriceSearchButton` has one current failure, not three, and `/price-guide` starts at line 668. Update the evidence.
7. **Catalog semantics overstated (confirmed)** — The 3,483 rows are identity-key collisions, 585,486 is a variation-granularity row count, and `full` does not certify a full checklist. Remove “safe exact duplicates” and “effectively complete,” and relabel the 0.0077% metric.
8. **Provenance schema cannot hold proposed TCG IDs (confirmed)** — `set_source_map` lacks Scryfall and Pokemon provider-ID fields and allows one row per set. Add a generic provider/key mapping design or remove the “no new schema needed” claim.
9. **External source and market claims uncited (confirmed)** — Provider terms, legal conclusions, competitor features/pricing, market leadership, liquidity, and “best-in-class” claims lack current primary sources. Cite official sources with access dates or remove the factual claims.
10. **UX counts and false positives (confirmed)** — Inline-style, focus, button, breakpoint, and clickable-div counts need replacement; all current images have `alt`, and the collapsed sidebar has `aria-label`. Recalculate with stated methods and remove the false image/sidebar findings.
11. **Accessibility severity and mobile conclusions inflated (confirmed)** — Scoped focus styling does not prove most controls lack native focus, Individual Cards has a stacked mobile layout, and criterion 2.5.8 belongs to WCAG 2.2. Narrow the focus finding, test rendered behavior, and correct the standard and mobile evidence.
12. **Dormant AI code presented as shipped (confirmed)** — The grading and counterfeit implementations are unmounted scaffolding, and visible AI copy describes an external company. Reframe this as activation/marketing debt, and update the stale page/service inventory.

</details>

<details>
<summary>Details</summary>

## Credential evidence, JWT fallback, and the wider eBay authorization gap

**Confirmed:** `docker-compose.yml:12-14,54` contains an embedded credential-like fallback, `k8s-deployment.yaml:37` contains a literal under the tracked Secret manifest, and `server.js:234` has a hard-coded `JWT_SECRET` fallback with no startup guard.

The architecture report reproduces the credential at `docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md:126` and near line 279. Redact both occurrences. Current production equivalence was not established, so describe it as a tracked credential-like literal with unverified current validity. The JWT defect is high risk; “Critical” applies only to an environment that starts with the fallback.

**Confirmed:** the eBay gap is broader than `H-1`. Both routers are mounted without `requireAuth` at `server.js:5425-5428`. `routes/ebayAdvanced.js` exposes Browse calls plus mutable valuation, trend, and competitor endpoints, while `routes/ebayTasks888_895.js` exposes webhook, pricing-rule, inventory, customer, cache, 2FA, audit, and compliance endpoints without route-level authentication. `GET /api/admin/ebay/market-search` also omits `requireAdmin` and authorizes a client-supplied owner name through `getAccountByOwner` (`server.js:5402-5406`), so a known admin display name can satisfy the check. The report should replace the narrow quota-abuse finding with the full trust-boundary finding.

The login endpoint still has no throttling (`server.js:1398-1428`), and neither eBay router has per-client throttling. The statement that the forum limiter is the only limiter in the codebase is false: newsletter signup has a custom IP limiter at `server.js:4414-4441`, and lookup/tier counters also return 429s. The actionable claim is “no login limiter and no global API limiter,” not “no limiter anywhere.”

## Authenticated API responses enter a shared service-worker cache

**Confirmed:** `public/serviceWorker.js:77-80` explicitly stores successful responses in `RUNTIME_CACHE`; `:100-105` applies that helper to every same-origin `/api/*` GET and falls back to `caches.match(request)`. The cache path does not partition entries by authenticated account, and the server's `Cache-Control: no-store` at `server.js:95-110` does not stop explicit Cache API writes by this service worker. A `CLEAR_CACHE` message handler exists at `serviceWorker.js:274-285`, but no application caller was found.

The architecture report's cross-account offline disclosure concern is therefore supported. It should state the preconditions: the service worker must control the page, a successful personalized GET must already be cached, and a later request for the same URL must use the offline/error fallback. The recommended correction remains to bypass runtime caching for authenticated API responses and invoke cache clearing during logout as defense in depth.

## Catalog imports are partially idempotent but not atomic

**Confirmed:** `/commit` performs row upserts and status changes without a transaction (`routes/catalogImport.js:598-642`); `/price-guide` does the same at `:668-734`. A failure can leave card rows applied while metadata remains stale.

High severity is inflated because these are admin-only paths and the `(set_id, Number, Variation)` upsert key (`catalogImport.js:132-146`) makes many retries convergent. The queue update uses a separate IndCards pool (`:636`, `:723-728`), so wrapping only the sport-DB connection cannot make the operation atomic. Classify this Medium unless partial imports are frequent, define the transaction boundary, and make the queue update post-commit/reconcilable or execute it cross-schema on one connection.

## Route-module count is exact; the test detail is not

**Confirmed:** `routes/` contains 60 JavaScript modules. `server.js:11-18` imports exactly eight, leaving 52 with no runtime mount in the server import graph. “52 unmounted route modules” is accurate; “dead” should be reserved for modules also proven to have no alternate tool/test consumer.

The re-run test result also matches the architecture headline: 4 of 7 files failed, with 79 failed and 162 passed tests. The report's claim that `PriceSearchButton.test.jsx` has three genuine unit failures is outdated; the current run has one failure in that file, while the three live-server suites account for the other 78. `npm audit --omit=dev` still reports 1 critical, 2 high, and 1 moderate finding. Most sampled line citations still match, although the `/price-guide` handler now begins at `routes/catalogImport.js:668`, not 669.

## Catalog totals reconcile, but “complete,” “exact duplicate,” and `full` do not

**Confirmed by read-only queries:** all primary counts match: 23 category databases; 585,486 set-table rows; 21,362 Baseball and 2,172 Pokemon cards across 45 set IDs; 16,278 priced and 19,084 provider-ID-mapped cards; 43,166 owned rows for 3 owners; 607 catalog-linked owned rows; and 2,289 demand-queue rows, with 7 done. The metadata totals also match, and all 23 `set_source_map` tables contain zero rows.

The 75,202 narrow duplicate extras and 3,483 six-column identity-key extras reproduce exactly. “True exact duplicates” and “safe de-dup candidates” are false characterizations: sampled collisions differ in `TotalCards`, flags, links, checklist state, updater, or timestamps. Call them identity-key collisions and require full-row and reference analysis before deletion.

“Set breadth is effectively complete” has no measured external denominator and should be removed. The 0.0077% calculation is arithmetically correct as 45 card-bearing set IDs divided by 585,486 set-table rows, but the report establishes that those rows include parallel/insert variants and therefore are not 585,486 distinct releases. Label it a row-level coverage indicator, not coverage of the set universe.

`catalog_status='full'` also does not certify a complete checklist. `/commit` assigns `full` when at least ten rows were committed and the source was not capped (`catalogImport.js:630-633`), while `/price-guide` marks every touched set `full` (`:716-721`). The prior source spike explicitly says `full` may mean all owned cards mapped rather than all cards enumerated. The coverage report should use “card rows present” unless it separately validates completeness.

## The provenance roadmap needs a schema change and sourced provider claims

**Confirmed:** the zero-row provenance finding is valid, but “no new schema needed” conflicts with the proposed TCG identifiers. `migrations/141-catalog-status-and-source-map.mjs:35-54` has one row per set and dedicated columns for SCP console, PriceCharting console, Beckett URL, and TCDB ID. It has no Scryfall set-code or Pokemon TCG API ID column and cannot represent multiple generic provider identities cleanly. The roadmap should add explicit columns or, preferably, a provider/key child table before promising those mappings.

**Confirmed unsupported:** the catalog report's Scryfall, Pokemon TCG API, TCGplayer, Lorcana, Beckett/TCDB terms, rate-limit, commercial-use, and legal conclusions have no current primary-source citations. The text labels some as unverified leads, but statements such as scraping being against terms, commercial permissibility, and partnership requirements still read as facts. Add official URLs and access dates or reduce them to questions for legal/provider verification. The storage/API-budget estimates should also be labeled assumptions.

## Contrast findings hold; the focus and source-count conclusions do not

**Confirmed:** the reported contrast ratios reproduce from the current tokens: white on `#f59e0b` is 2.15:1, `#94a3b8` on white is 2.56:1, white on `#10b981` is 2.54:1, and white on the brand navy is 13.21:1. The cited rules remain at `src/styles/global.css:73,671-680,719-722,1745-1752`. The contrast concerns are valid and pervasive, although “Critical” is inflated for this report's severity scale; High better reflects a broad WCAG failure without equating it to credential compromise or data loss.

The current source contains 2,104 literal `style={{` occurrences, 48 `outline:none/0` declarations, 15 `:focus-visible` selectors, and 68 bare `:focus` selectors. All 17 `<img>` tags include `alt`, so remove the missing-alt issue. JSX contains 57 `btn-save` tokens.

The “41 clickable divs” count comes from a same-line grep. Parsing complete JSX start tags finds 83 divs with `onClick`, but that set includes backdrops, propagation-only containers, conditional handlers, and controls with keyboard support. Replace the count with a manually reviewed list of interactive divs lacking equivalent keyboard operation.

Scoped custom `:focus-visible` rules do not remove native focus from every other control. Some outline resets supply a border or box shadow; others may be deficient. Without rendered keyboard testing, “focus invisible on most controls” and Critical severity are unsupported. Limit the finding to reviewed reset selectors and validate it with keyboard/axe/browser checks.

Responsive metrics need correction: across 79 CSS files there are 103 media blocks, 97 width conditions, 13 distinct pixel breakpoints, and 65 `max-width:768px` blocks. The report conflates occurrences with distinct breakpoints when it says “60+ distinct.” It also overlooks the stacked Individual Cards mobile layout at `src/styles/mobile.css:694-718`, so that table should not be cited as lacking a mobile fallback. Finally, target-size criterion 2.5.8 is WCAG 2.2 AA, not WCAG 2.1 AA, and the collapsed sidebar retains `aria-label` at `MainLayout.jsx:16,36`; remove the claim that its name relies only on `title`.

## AI heuristics exist, but they are not a mounted CardSparky feature

**Confirmed:** `src/services/aiGradingService.js:81-131` computes a deterministic score from caller-supplied condition labels and explicitly says a trained model would be used in production. `src/services/counterfeitDetectionService.js:96-108,182-188` labels image analysis as a placeholder and always returns zero. `advancedAIService.js:217-233` similarly records a pending request without invoking a model.

The product report's “shipping that as AI grading” conclusion is unsupported. `routes/ai-grading.js` and `routes/buyer-protection.js` are among the 52 unmounted route modules; `GradingCounter.jsx` has no importer; and no production importer of the three AI services was found. The visible phrase at `Grading101ExpandedPage.jsx:106` describes Degree Grading in educational competitor content, not CardSparky's own grader. The live Counterfeit Detection Learn article is a visual/documentation checklist, not an automated detector. Recast this as dormant scaffolding that must not be activated or marketed without renaming/implementation, rather than the product's largest current credibility exposure.

The product report's 18-tab and no-self-service-signup claims are confirmed (`AuthContext.jsx:10-29`; `LoginPage.jsx:18-56`). Its rough source inventory is stale: the current tree has 75 page JSX files and 109 service JavaScript files, not approximately 60 and 130. More importantly, every competitor feature, pricing, market-leadership, liquidity, and “best-in-class” statement in section 5 is explicitly external but uncited. Keep subjective recommendations labeled Opinion, but add current primary sources and access dates for factual comparisons or remove them from a validation artifact.

## Validation limits

The catalog checks used only `SELECT` and `INFORMATION_SCHEMA`; no credential values were printed. Tests and `npm audit` were re-run. The build was not re-run because its lifecycle writes generated output, so the architecture report's successful build remains uncorroborated here. No application code, credentials, database rows, deploy files, or Project Tracker state were changed.

</details>

<details>
<summary>File map</summary>

- `docs/2834_CARDSPARKY_ARCHITECTURE_REVIEW_12_31_26.md` — core security and operations findings mostly hold; redact secret material, broaden eBay auth, and correct test/rate-limit/severity details.
- `docs/2835_CARDSPARKY_CATALOG_COVERAGE_REVIEW_12_31_26.md` — live counts reconcile; correct completeness, duplicate, status, schema, and external-source assertions.
- `docs/2836_CARDSPARKY_UX_ACCESSIBILITY_REVIEW_12_31_26.md` — contrast evidence holds; replace source counts, remove false image/sidebar claims, and narrow focus/mobile conclusions.
- `docs/2837_CARDSPARKY_PRODUCT_CRITIQUE_12_31_26.md` — onboarding and product-surface observations mostly hold; reframe dormant AI code and source all market comparisons.

The reports are untracked, so ordinary `git diff` does not display them. Use `git diff --no-index /dev/null <report-path>` for each full report.

</details>
