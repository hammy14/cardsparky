-- ============================================================================
-- CardSparky — Portfolio & Investments 12202026
-- Creates the project, work streams, and tasks in the Denick ProjectTracker.
-- Live DB: tex7275_ProjectTracker (site_id = 1).
-- ============================================================================
USE tex7275_ProjectTracker;

INSERT INTO projects (name, description, status, shirt_size, site_id) VALUES (
  'Portfolio & Investments 12202026',
  'Rebuild the Portfolio & Investments tab from a non-functional scaffold into real features. Today all 7 backend route files are unmounted, the services use a fictional portfolio_cards/portfolio_sales schema, and 5 of 7 sub-tabs render hardcoded mock data. Rebuild on the real CardValue model (owner from token), reuse card_price_history + My Cards summary, and consolidate overlaps (Investment Alerts -> Wishlist alert engine; Market Indexes -> Market Movers; Predictive Pricing -> price-history trends). Expanded CARDSPARKY_TABS_QRG.html with this tab.',
  'Active', 'XL', 1
);
SELECT @p := id FROM projects WHERE name = 'Portfolio & Investments 12202026' AND site_id = 1 LIMIT 1;

-- Work streams
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Discovery & Documentation', 'Code review + QRG update.', 'In Progress', 'High', 'M', 0);
SELECT @w_docs := id FROM works WHERE project_id=@p AND name='Discovery & Documentation' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Quick Wins — Remove Misleading Mock Data', 'Stop showing fake figures to users immediately.', 'Backlog', 'Critical', 'S', 1);
SELECT @w_quick := id FROM works WHERE project_id=@p AND name='Quick Wins — Remove Misleading Mock Data' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Phase 1 — Real Data Foundation (Dashboard + P&L)', 'Owner-scoped portfolio + P&L on CardValue.', 'Backlog', 'Critical', 'L', 2);
SELECT @w_found := id FROM works WHERE project_id=@p AND name='Phase 1 — Real Data Foundation (Dashboard + P&L)' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Phase 2 — Set Registry (real)', 'Real set-completion registry tied to Set Explorer + My Cards.', 'Backlog', 'High', 'L', 3);
SELECT @w_reg := id FROM works WHERE project_id=@p AND name='Phase 2 — Set Registry (real)' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Phase 3 — Benchmarking & Market Indexes', 'Real returns vs market; indexes from price snapshots.', 'Backlog', 'Medium', 'L', 4);
SELECT @w_bench := id FROM works WHERE project_id=@p AND name='Phase 3 — Benchmarking & Market Indexes' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Phase 4 — Investment Alerts (consolidate)', 'Fold into the Wishlist price-alert engine.', 'Backlog', 'Medium', 'M', 5);
SELECT @w_alert := id FROM works WHERE project_id=@p AND name='Phase 4 — Investment Alerts (consolidate)' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p, 'Phase 5 — Predictive Pricing', 'Honest trend projection from card_price_history.', 'Backlog', 'Low', 'M', 6);
SELECT @w_pred := id FROM works WHERE project_id=@p AND name='Phase 5 — Predictive Pricing' LIMIT 1;

-- Discovery (delivered)
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_docs, 'Full Portfolio & Investments code review', 'Reviewed PortfolioPage, 7 route files (all unmounted), services (fictional schema), mock UI.', 'Spike', 'Done', 'High', 'M', 0, 0),
(@p, @w_docs, 'Expand CARDSPARKY_TABS_QRG.html with Portfolio & Investments', 'Document each sub-tab: intended function + current state.', 'Chore', 'Done', 'High', 'S', 0, 1);

-- Quick wins
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_quick, 'Remove misleading hardcoded figures', 'Replace fake values (e.g. "$50,000 milestone", "Top 15%", fake predictions/alerts/indexes) with real data or honest empty/coming-soon states so users are not shown fabricated numbers.', 'Bug', 'Backlog', 'Critical', 'S', 1, 0),
(@p, @w_quick, 'Decide tier gating for Portfolio features', 'Confirm which sub-features are Collector vs higher tiers.', 'Change Request', 'Backlog', 'Low', 'XS', 1, 1);

-- Phase 1
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_found, 'Mount portfolio + pnl routes on shared pools, owner from token', 'Wire the route files into server.js using pools[IndCards]; derive owner from the session token (IDOR-safe, like /api/mycards); drop the per-service mysql pool.', 'Bug', 'Backlog', 'Critical', 'M', 2, 0),
(@p, @w_found, 'Rebuild Portfolio Dashboard on CardValue', 'Total cards, portfolio value, avg/max value, graded vs raw — computed from owner-scoped CardValue.', 'Enhancement', 'Backlog', 'Critical', 'M', 2, 1),
(@p, @w_found, 'Rebuild P&L on CardValue (Cost/UngradedPrice/Sold/Profit)', 'Realized + unrealized gains, total invested, gain %, and breakdowns.', 'Enhancement', 'Backlog', 'Critical', 'L', 2, 2),
(@p, @w_found, 'Fix frontend fetches + states', 'Call the correct mounted endpoints, send owner/auth, add loading/empty/error states.', 'Bug', 'Backlog', 'High', 'S', 2, 3),
(@p, @w_found, 'Retire fictional portfolio_cards/portfolio_sales schema', 'Remove or repoint the dead services; one data model (CardValue).', 'Chore', 'Backlog', 'High', 'S', 2, 4);

-- Phase 2
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_reg, 'Wire set-registry routes on shared pools/auth', 'Mount + owner-scope the registry endpoints.', 'Bug', 'Backlog', 'High', 'M', 3, 0),
(@p, @w_reg, 'Compute real set completion', 'Cards owned / set size from CardValue vs Set Explorer set sizes; completion %, GPA.', 'Enhancement', 'Backlog', 'High', 'L', 3, 1),
(@p, @w_reg, 'Replace hardcoded registry UI + working View Set', 'Real registries; "View Set" links into Set Explorer.', 'Enhancement', 'Backlog', 'Medium', 'M', 3, 2);

-- Phase 3
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_bench, 'Market Indexes from real price snapshots', 'Build segment/player indexes from analysis price snapshots / Market Movers data; de-dup with Home Market Movers.', 'Enhancement', 'Backlog', 'Medium', 'L', 4, 0),
(@p, @w_bench, 'Portfolio Benchmarking on real returns', 'YTD return from your price history vs a market index; drop the hardcoded figures.', 'Enhancement', 'Backlog', 'Medium', 'L', 4, 1);

-- Phase 4
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_alert, 'Consolidate Investment Alerts into the Wishlist alert engine', 'One alert system (card_wishlist + wishlist_notifications + refresh cron) rather than a parallel implementation.', 'Change Request', 'Backlog', 'Medium', 'M', 5, 0),
(@p, @w_alert, 'Replace hardcoded alerts with real user alerts', 'Surface the user''s real alerts/notifications in the Portfolio tab.', 'Enhancement', 'Backlog', 'Medium', 'S', 5, 1);

-- Phase 5
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p, @w_pred, 'Trend-based Predictive Pricing from card_price_history', 'Honest short-horizon projection + confidence from recorded price history; no fabricated ML.', 'Enhancement', 'Backlog', 'Low', 'M', 6, 0),
(@p, @w_pred, 'Wire Predictive Pricing to the user''s mapped cards', 'Predict for cards the user owns that have pricing IDs; de-dup with the price sparkline.', 'Enhancement', 'Backlog', 'Low', 'S', 6, 1);

SELECT CONCAT('Created project #', @p) AS result;
