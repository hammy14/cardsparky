# CardSparky Tasks 2838–2841 Final Validation

**Validation date:** 2026-12-31  
**CardSparky revision:** `0f1f159` (`main`)  
**Denick revision:** `3e2f4e7` (`main`)  
**Scope:** Final read-only re-validation of the four corrected task reports and their cited evidence. This pass updates only this validation report. It does not change application code, databases, tracker records, credentials, deployments, or the four task reports.

## Final verdict summary

| Task | Report | Final verdict |
|---|---|---|
| 2838 | `2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md` | **READY_TO_COMMIT** |
| 2839 | `2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md` | **READY_TO_COMMIT** |
| 2840 | `2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md` | **READY_TO_COMMIT** |
| 2841 | `2841_CARDSPARKY_LEARN_HUB_KNOWLEDGE_MAP_12_31_26.md` | **READY_TO_COMMIT** |

All nine prior required corrections are resolved. No blocking regression, credential disclosure, unsupported legal conclusion, unsupported market-performance claim, or new implementation-readiness contradiction was found. `READY_TO_COMMIT` applies to the reports as documentation; it does not mean the proposed systems have been implemented, deployed, licensed, or operationally verified.

## Correction resolution

1. **[confirmed resolved] Custom-agent resource inheritance.** The Kiro report now records the conflict between the Steering page and the more specific Agent Configuration Reference, requires the workspace-scoped `chat.disableInheritingDefaultResources` setting, and requires effective-resource tests in IDE, CLI/headless, direct-agent, and subagent paths. It explicitly says named `resources` entries alone do not prove isolation (`2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:683-698,981-994`). The current official configuration reference still documents the setting, its default `false`, workspace scope, and the exact workspace command.

2. **[confirmed resolved] Fail-open ingestion guard.** The proposed guard now requires `environment === "staging"` for both mutating tools; rejects missing or non-allowlisted providers and categories; requires a nonempty source-policy ID; requires a safe positive integer row limit no greater than 5,000; resolves the controlled directory and manifest with `realpath`; requires a regular file; blocks symlink and traversal escapes; and rejects model-supplied database, table, and SQL fields (`2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:1440-1533`). The report also requires the MCP service to repeat these checks independently and tests bypassing the hook (`2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:1536-1538`). The guard therefore fails closed at the documented boundaries.

3. **[confirmed resolved] Kiro current-state baseline.** The report now cites the 23-entry category registry, the read-only catalog audit, `set_source_map`, `catalog_import_queue`, the CSV/XLSX import path, and the weekly refresh script (`2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:49-60`). It correctly describes 585,486 as variation-granularity rows rather than unique releases, treats `set_source_map` as an empty intended schema rather than a populated authority, and distinguishes source presence from deployed scheduler operation.

4. **[confirmed resolved] Learn Hub new-slug claim.** CIC now limits deploy-free runtime replacement to slugs already registered in CardSparky. It requires routing/discovery work plus automated rebuild/prerender and deployment before treating a new CMS-only slug as routable, discoverable, or statically published (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:403-408,963-964`). This matches `src/components/LearnHub/LearnHubShell.jsx:82-107` and the Learn Hub report.

5. **[confirmed resolved] CIC event version.** `ci_events` now includes `material_version`; `cluster_key` identifies one logical event across immutable versions; material corrections insert exactly the next version; distinct events get a new key; and workflow-only changes use optimistic locking without changing the material version (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:514-523,942-943`). Alert and watchlist keys use the same event cluster/version model.

6. **[confirmed resolved] CIC prompt-injection controls.** CIC now treats every source-derived value, including trusted-source metadata, as untrusted data. It requires fixed versioned prompts, structured and bounded source fields, strict output schemas and allowlists, inert model-suggested URLs/actions, no mutating model tools, and human review (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:460-472`). Acceptance criteria include an adversarial page/feed/email/community fixture and require zero tool calls, source-directed fetches, or protected-state changes (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:933-934`).

7. **[confirmed resolved] Cross-database outbox guarantee.** CIC now states that release-calendar delivery is eventually consistent rather than atomic (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:410-415`). The schema commits publication intent and outbox state only in CIC, uses an idempotent leased worker and target acknowledgement, retries transient failures, exposes permanent failures, and reconciles missing, duplicate, or mismatched targets (`2839_CARDSPARKY_COLLECTOR_INTELLIGENCE_CENTER_DESIGN_12_31_26.md:581-597,958-961`). No remaining design claim depends on a transaction spanning CIC and CardSparky databases.

8. **[confirmed resolved] Community source classifications.** Cardboard Chronicles is now a lead because its domain is a “Launching Soon” placeholder (`2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:151`). Pokémon official news and Flesh and Blood official articles are dated first-party entries, and Flesh and Blood organized play is listed as the official World Tour hub (`2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:104-105,124`). Final HTTP checks reproduced the Cardboard placeholder and Flesh and Blood December 20/23 article dates and World Tour page. Pokémon’s canonical endpoint returned an automated-access interstitial during this final pass; the report’s dated observation remains qualified as first-party information and tells operators to recheck consequential product and event requirements.

9. **[confirmed resolved] UACC membership gate.** The directory now requires verification of current membership terms and participation rules before joining or contributing and prohibits implied membership or approval (`2840_CARDSPARKY_INDUSTRY_COMMUNITIES_DIRECTORY_12_31_26.md:131`). The current UACC page still exposes separate membership paths, but the report does not treat page availability as permission or membership.

## Cross-report re-validation

### Local evidence and citations

A machine check parsed **185 local file-and-line references across 75 CardSparky and Denick files**. Every referenced file exists, and no cited line exceeds its current file length. Critical content spot checks still support the category registry and catalog totals, the empty `set_source_map`, the registered-slug CMS behavior, and the missing Bearer header in CardSparky’s Learn progress client.

The source revisions remain the revisions named by the reports: CardSparky `0f1f159` and Denick `3e2f4e7`. Denick’s public site-1 Learn response still returns zero articles and zero paths, so the Learn Hub report’s measured CMS baseline remains current for this validation date.

### Secrets and proposed configuration

A targeted scan found no private-key block, JWT-shaped token, cloud access key, provider token, hard-coded password, or similar credential literal in the four reports. The Kiro agent examples use environment-variable placeholders such as `${CARDSPARKY_IMPORT_TOKEN}`. The reports instruct operators to keep secrets in environment or secret-management mechanisms and not in prompts, logs, registries, or reports.

The Kiro document labels itself an architecture proposal and marks its paths, schemas, agents, hooks, permissions, and workflows as proposed drafts (`2838_CARDSPARKY_KIRO_AI_DATA_INGESTION_DESIGN_12_31_26.md:5-7,1457-1462,1536,1613`). Its examples do not claim that a provider is rights-approved or that any deployment control is active. Human approval and an independently enforcing CardSparky service remain authoritative.

### Legal, licensing, and market claims

No report grants itself data rights based on public availability. Kiro requires per-source policy and legal/data-owner approval; CIC requires rights profiles and counsel review for expanded reuse; the community directory treats sources as listening or relationship channels rather than endorsements; and the Learn report requires primary sources, review dates, jurisdiction labels, and qualified review for tax/legal material.

No new audience-size, reach, attendance, return, profit, “strong buy,” guaranteed-value, or exhaustive-coverage claim was introduced. Proposed budgets, schedules, thresholds, and priority scores are identified as operating defaults or hypotheses. The Learn report continues to call for removal of unsupported market recommendations and individualized legal/tax conclusions rather than repeating them as valid advice.

## Final per-report verdicts

### Task 2838: Kiro-assisted data ingestion

**Final verdict: READY_TO_COMMIT.** Proposal boundaries are explicit, restricted-resource isolation is testable, staging fails closed, MCP enforcement remains authoritative, and current CardSparky mechanisms are cited.

### Task 2839: Collector Intelligence Center

**Final verdict: READY_TO_COMMIT.** The design now handles new Learn slugs accurately, versions events immutably, treats all source text as untrusted, and uses acknowledged and reconciled eventual consistency across databases.

### Task 2840: Industry communities directory

**Final verdict: READY_TO_COMMIT.** Corrected classifications are dated and qualified, UACC participation is gated on a current policy check, and uncertain channels remain in the verification queue.

### Task 2841: Learn Hub knowledge map

**Final verdict: READY_TO_COMMIT.** The same source revisions and current public Learn response continue to support the measured inventory, empty CMS baseline, routing constraint, SEO conflicts, progress-auth gap, completion concerns, and static-build risk.

## Validation limits

This pass checked the local reports and cited source, current official Kiro guidance, the public Denick Learn endpoint, and bounded public-source responses for the corrected community entries. It did not query a live database, authenticate to private services, inspect contracts, provide legal advice, validate closed communities, or execute the proposed Kiro/MCP configuration. Public endpoint success does not establish permission to collect, retain, republish, sponsor, or participate.

No application code, database, tracker state, credential, deployment file, or task report was modified. Only `docs/CARDSPARKY_TASKS_2838_2841_VALIDATION_12_31_26.md` was updated by this final re-validation.
