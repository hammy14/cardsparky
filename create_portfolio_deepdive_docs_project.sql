-- ============================================================================
-- CardSparky — Portfolio Deep-Dive, Tab Docs & Integrations 12202026
-- Live DB: tex7275_ProjectTracker (site_id = 1).
-- ============================================================================
USE tex7275_ProjectTracker;

INSERT INTO projects (name, description, status, shirt_size, site_id) VALUES (
  'Portfolio Deep-Dive, Tab Docs & Integrations 12202026',
  'Deepen the Portfolio & Investments tab (richer Dashboard/P&L/Set Completion/Benchmarking analytics tied to the tex7275 set and card databases), build out Investment Alerts / Market Indexes / Predictive Pricing with external data (PriceCharting, eBay, market-index APIs), refine Hobby News, produce full description HTML docs for Tools / Advanced / Community / Premium / eBay Manager, and settle monetization (admin-label gating + payment processor).',
  'Active', 'XL', 1
);
SELECT @p := id FROM projects WHERE name='Portfolio Deep-Dive, Tab Docs & Integrations 12202026' AND site_id=1 LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Portfolio Dashboard — Deeper Analytics','Validate data + add sport/card-type/manufacturer/acquisition breakdowns tied to tex7275.','Backlog','High','L',1);
SELECT @w_dash := id FROM works WHERE project_id=@p AND name='Portfolio Dashboard — Deeper Analytics' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'P&L Analysis — Periods & Validation','Validate connection + week/month/year + YoY.','Backlog','High','M',2);
SELECT @w_pnl := id FROM works WHERE project_id=@p AND name='P&L Analysis — Periods & Validation' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'My Set Completion Analysis','Rename Set Registry + real set sizes from tex7275.','Backlog','High','M',3);
SELECT @w_set := id FROM works WHERE project_id=@p AND name='My Set Completion Analysis' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Portfolio Benchmarking — Expansion','More dimensions, by sport, vs PriceCharting.','Backlog','Medium','M',4);
SELECT @w_bench := id FROM works WHERE project_id=@p AND name='Portfolio Benchmarking — Expansion' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Investment Alerts — Build Out & Data Sources','Full alert engine + PriceCharting/eBay trending + sold/listing data.','Backlog','High','L',5);
SELECT @w_alert := id FROM works WHERE project_id=@p AND name='Investment Alerts — Build Out & Data Sources' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Market Indexes — Data Sources','Evaluate free/paid index APIs.','Backlog','Low','M',6);
SELECT @w_idx := id FROM works WHERE project_id=@p AND name='Market Indexes — Data Sources' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Predictive Pricing — Expansion','Grow the projection feature set.','Backlog','Low','M',7);
SELECT @w_pred := id FROM works WHERE project_id=@p AND name='Predictive Pricing — Expansion' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Hobby News — Filters & Layout','Recency toggles + archived-by-year; remove images.','Backlog','Medium','S',8);
SELECT @w_news := id FROM works WHERE project_id=@p AND name='Hobby News — Filters & Layout' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Tab Description Docs (HTML)','Full description HTML for 5 tabs.','Backlog','High','L',9);
SELECT @w_docs := id FROM works WHERE project_id=@p AND name='Tab Description Docs (HTML)' LIMIT 1;
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@p,'Premium / Monetization','Admin-label gating + payment processor decision.','Backlog','Medium','M',10);
SELECT @w_prem := id FROM works WHERE project_id=@p AND name='Premium / Monetization' LIMIT 1;

-- Portfolio Dashboard
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_dash,'Validate Portfolio Dashboard data accuracy','Confirm totals/value/graded-vs-raw match CardValue; reconcile with My Cards summary.','Chore','Backlog','High','S',1,0),
(@p,@w_dash,'Dashboard breakdown by sport','Per-sport card counts and value.','Enhancement','Backlog','High','M',1,1),
(@p,@w_dash,'Dashboard analysis by card type (Base/Insert/Parallel)','Classify and summarize holdings by card type.','Enhancement','Backlog','Medium','M',1,2),
(@p,@w_dash,'Dashboard manufacturer ownership analysis','Holdings/value grouped by manufacturer/brand.','Enhancement','Backlog','Medium','M',1,3),
(@p,@w_dash,'Dashboard acquisition-timing analysis','Cards bought/entered over time (by date added).','Enhancement','Backlog','Medium','M',1,4),
(@p,@w_dash,'Incorporate tex7275 set & card databases into Dashboard','Join owned cards to the per-sport set/card databases for richer context.','Spike','Backlog','High','L',1,5);

-- P&L
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_pnl,'Validate P&L is connected correctly','Confirm realized/unrealized/invested math against CardValue Cost/Price/Sold/Profit.','Chore','Backlog','High','S',2,0),
(@p,@w_pnl,'P&L by period: week / month / year + YoY','Add period breakdowns and year-over-year comparison.','Enhancement','Backlog','High','M',2,1);

-- Set Completion
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_set,'Rename Set Registry to My Set Completion Analysis','Label change in Portfolio tab + nav.','Chore','Backlog','High','XS',3,0),
(@p,@w_set,'Incorporate tex7275 card-database set sizes','Match owned sets to per-sport set databases to compute real completion %.','Spike','Backlog','High','L',3,1);

-- Benchmarking
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_bench,'Expand benchmarking dimensions','Add meaningful comparisons beyond 30-day change (risk, concentration, best/worst movers).','Enhancement','Backlog','Medium','M',4,0),
(@p,@w_bench,'Benchmarking comparison by sport','Compare your performance per sport vs that sport index.','Enhancement','Backlog','Medium','M',4,1),
(@p,@w_bench,'Compare portfolio to PriceCharting data','Benchmark your holdings against PriceCharting market values/trends.','Spike','Backlog','Medium','M',4,2);

-- Investment Alerts
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_alert,'Build out the full Investment Alerts engine','Beyond wishlist price-drops: price crosses, percent moves, availability, sales-volume spikes.','Enhancement','Backlog','High','L',5,0),
(@p,@w_alert,'Trending data from PriceCharting / eBay / other sources','Compute trending from price history deltas, PriceCharting sales-volume, eBay active counts.','Spike','Backlog','Medium','L',5,1),
(@p,@w_alert,'eBay APIs for sold comps + current listings','Wire eBay Browse (active) and evaluate Marketplace Insights (sold, needs approval) for alert signals.','Spike','Backlog','Medium','M',5,2);

-- Market Indexes
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_idx,'Evaluate free/paid market-index APIs','Assess Card Ladder, Market Movers, eBay, PriceCharting as index data sources; recommend a build-vs-buy.','Spike','Backlog','Low','M',6,0);

-- Predictive Pricing
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_pred,'Expand Predictive Pricing features','Scenario ranges, drivers, batch across the collection, accuracy tracking.','Enhancement','Backlog','Low','M',7,0);

-- Hobby News
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_news,'Hobby News recency toggles + archive-by-year','Default most-recent; toggles: Recent / Last 7 days / Last 30 days / Archived (grouped by year).','Enhancement','Backlog','Medium','M',8,0),
(@p,@w_news,'Remove Hobby News image blocks','Drop the media tiles from the news cards.','Enhancement','Backlog','Low','XS',8,1);

-- Docs
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_docs,'Account > Tools — full description HTML','What each of the 11 Tools sub-tabs does, intended behavior, how to connect/fix, and per-sub-tab recommendations.','Chore','Backlog','High','M',9,0),
(@p,@w_docs,'Admin > Advanced — full description HTML','Same treatment for the Advanced tab.','Chore','Backlog','High','M',9,1),
(@p,@w_docs,'Account > Community — full description HTML','Same treatment for the Community forum tab.','Chore','Backlog','High','M',9,2),
(@p,@w_docs,'Account > Premium — full description HTML','Same treatment for the Premium/plans tab.','Chore','Backlog','High','S',9,3),
(@p,@w_docs,'Sell > eBay Manager — full description HTML','Same treatment for the eBay Manager (Dashboard/Inventory/Listings/Orders/Pricing).','Chore','Backlog','High','M',9,4);

-- Premium / Monetization
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@p,@w_prem,'Hide admin label from non-admins at public launch','Only role=admin sees the word admin/Included (admin); public users see normal tiers.','Enhancement','Backlog','Medium','XS',10,0),
(@p,@w_prem,'Decide payment processor (GoDaddy vs Stripe/Paddle)','Recommend a subscription processor for the plan tiers.','Spike','Backlog','Medium','S',10,1);

SELECT CONCAT('Created project #', @p) AS result;
