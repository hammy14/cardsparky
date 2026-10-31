-- CardSparky Enhancement Project - Comprehensive Site Expansion
-- This script creates the project and all associated tasks for the CardSparky site enhancement
-- Modified to use explicit ID references instead of arithmetic

USE ProjectTracker;

-- Create the main project
INSERT INTO projects (name, description, status, shirt_size, site_id) VALUES (
  'CardSparky Site Enhancement - Educational & Trading Hub',
  'Comprehensive expansion of CardSparky to include beginner education, buying guides, flipping strategies, grading education, data tools, and community features. This project transforms CardSparky from a card tracking tool into a complete trading card education and marketplace hub.',
  'Active',
  'XL',
  1
);

-- Get the project ID
SELECT @project_id := id FROM projects WHERE name = 'CardSparky Site Enhancement - Educational & Trading Hub' AND site_id = 1 LIMIT 1;

-- Create Work Streams (Major sections)
INSERT INTO works (project_id, name, description, status, priority, shirt_size) VALUES
(@project_id, 'Learn Hub - Educational Content', 'Core educational content covering basics, glossary, grading, and storage', 'Backlog', 'Critical', 'L');
SELECT @learn_id := id FROM works WHERE project_id = @project_id AND name = 'Learn Hub - Educational Content' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size) VALUES
(@project_id, 'Buy Hub - Purchasing Education', 'Guides for buying cards, comparing marketplaces, and pricing education', 'Backlog', 'Critical', 'L');
SELECT @buy_id := id FROM works WHERE project_id = @project_id AND name = 'Buy Hub - Purchasing Education' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size) VALUES
(@project_id, 'Flip Hub - Reselling & Investment', 'Tools and guides for flipping cards, ROI calculation, and selling strategies', 'Backlog', 'High', 'L');
SELECT @flip_id := id FROM works WHERE project_id = @project_id AND name = 'Flip Hub - Reselling & Investment' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size) VALUES
(@project_id, 'Track Hub - Data & Analytics', 'Price tracking, portfolio management, watchlists, and trend analysis', 'Backlog', 'High', 'L');
SELECT @track_id := id FROM works WHERE project_id = @project_id AND name = 'Track Hub - Data & Analytics' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size) VALUES
(@project_id, 'Community Hub - Trust & Engagement', 'Forums, Q&A, collector stories, and scam prevention', 'Backlog', 'Medium', 'M');
SELECT @community_id := id FROM works WHERE project_id = @project_id AND name = 'Community Hub - Trust & Engagement' LIMIT 1;

-- ============================================================================
-- PHASE 1: FOUNDATION - LEARN HUB (Weeks 1-4)
-- ============================================================================

INSERT INTO tasks (project_id, work_id, title, description, plan, type, status, priority, shirt_size, assignee, phase, est_hours, actual_hours, model) VALUES

-- Phase 1.1: Core Educational Pages
(@project_id, @learn_id, 'Beginner Roadmap Page', 
'Create "Start Here" content explaining the difference between collecting for personal collection vs. buying to resell for profit. Include decision tree and use cases.',
'1. Create new page component CardCollectingRoadmap.jsx
2. Design decision tree UI (personal vs. investment paths)
3. Add use case examples and player profiles
4. Integrate with existing Collecting 101 navigation
5. Add affiliate links for starter products',
'Enhancement', 'Backlog', 'Critical', 'M', 'Eric', 1, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Sports Card Basics Glossary',
'Comprehensive glossary defining: base cards, parallels, inserts, numbered cards, autos, relics, rookies, SP/SSP, vintage vs. modern, licensed vs. unlicensed.',
'1. Create GlossaryPage.jsx with searchable terms
2. Build term database with definitions and examples
3. Add visual examples (card images) for each term
4. Implement search and filter functionality
5. Create print-friendly version
6. Add cross-references between related terms',
'Enhancement', 'Backlog', 'Critical', 'L', 'Eric', 1, 16, 10, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Buy/Sell Glossary',
'Define trading terms: comps, raw, slabbed, pop report, BIN, auction, consignment, lot, surface, centering, edges, corners.',
'1. Create BuySellGlossary.jsx component
2. Build glossary database with 15+ terms
3. Add real-world examples for each term
4. Include visual diagrams (e.g., centering, corners)
5. Link to relevant buying/selling guides
6. Create mobile-friendly layout',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 1, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Product Guide by Sport',
'Show which sets matter most by sport and why beginners should learn flagship products before chasing random boxes.',
'1. Create ProductGuide.jsx with sport tabs
2. Build product database (Topps, Panini, Upper Deck sets)
3. Add "flagship" vs "secondary" classification
4. Include release dates and rookie classes
5. Add why-it-matters explanations
6. Link to marketplace for purchasing',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 1, 14, 9, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Storage & Protection Guide',
'Teach penny sleeves, top loaders, card savers, team bags, storage boxes, and safe shipping methods with cost breakdowns.',
'1. Create StorageGuide.jsx with supply categories
2. Add cost comparison table
3. Include environmental storage tips
4. Create shipping supplies section
5. Add video tutorials (embedded)
6. Include affiliate links for supplies',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 1, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Grading 101 Expanded Page',
'Explain what grading is, why condition matters, how third-party grading authenticates and protects cards.',
'1. Expand existing CardGrading component
2. Add condition inspection guide (centering, corners, edges, surface)
3. Create counterfeit warning signs section
4. Add grading company comparison table
5. Include before/after grading examples
6. Add submission process walkthrough',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 1, 14, 9, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 2: BUYING EDUCATION (Weeks 5-8)
-- ============================================================================

(@project_id, @buy_id, 'How to Buy Your First Cards Checklist',
'Create interactive checklist: pick a sport, choose a lane, set monthly budget, decide collect vs. invest.',
'1. Create BuyingChecklist.jsx component
2. Build step-by-step wizard interface
3. Add budget calculator
4. Create printable/shareable checklist
5. Include decision tree for collect vs. invest
6. Add progress tracking',
'Enhancement', 'Backlog', 'Critical', 'M', 'Eric', 2, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @buy_id, 'Singles vs. Wax Guide',
'Explain that ripping packs is fun but direct singles purchases are better for value control and specific cards.',
'1. Create SinglesVsWax.jsx comparison page
2. Build cost analysis calculator
3. Add probability charts for pack pulls
4. Include ROI comparison
5. Create decision matrix
6. Add marketplace links for singles',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 2, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @buy_id, 'Marketplace Guide',
'Include eBay, card shows, local card shops, auction houses, consigners, and hobby forums with pros/cons.',
'1. Create MarketplaceGuide.jsx with 6+ platforms
2. Build comparison table (fees, selection, speed, trust)
3. Add platform-specific tips
4. Include safety guidelines for each
5. Create "best for" recommendations
6. Add links to platforms',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 2, 14, 9, 'Claude Haiku 4.5'),

(@project_id, @buy_id, 'Pricing & Comps Tutorial',
'Teach people to check recent comparable sales instead of guessing value or trusting asking prices.',
'1. Create PricingTutorial.jsx with step-by-step guide
2. Add eBay sold listings walkthrough
3. Include 130point.com tutorial
4. Create comparison checklist
5. Add common pricing mistakes section
6. Include interactive examples',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 2, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @buy_id, 'Risk Warnings & Beginner Mistakes',
'Explain overpaying for hype, buying mystery packs, chasing breaks, impulse buying without research.',
'1. Create RiskWarnings.jsx page
2. Add case studies of common mistakes
3. Include cost impact analysis
4. Create decision checklist
5. Add warning signs to watch for
6. Include recovery strategies',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 2, 10, 7, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 3: FLIPPING & INVESTMENT (Weeks 9-12)
-- ============================================================================

(@project_id, @flip_id, 'How to Flip Cards Hub',
'Cover the basic flip process — identify undervalued cards, buy at right price, account for fees/shipping, sell into demand.',
'1. Create FlippingHub.jsx main page
2. Build step-by-step process guide
3. Add undervaluation detection tips
4. Create fee calculator
5. Include shipping cost guide
6. Add selling strategy links',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 3, 14, 9, 'Claude Haiku 4.5'),

(@project_id, @flip_id, 'ROI Calculator Tool',
'Interactive tool: enter buy price, grading cost, platform fees, shipping, taxes, target sale price to see real profit.',
'1. Create ROICalculator.jsx component
2. Build input form with all fee categories
3. Add real-time profit calculation
4. Create scenario comparison
5. Add profit/loss visualization
6. Include export functionality',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 3, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @flip_id, 'Timing Guide for Flipping',
'Teach short-term flipping around player hype, call-ups, playoff runs, awards, hot streaks with warnings.',
'1. Create TimingGuide.jsx page
2. Add event calendar (draft, playoffs, awards)
3. Include hype cycle explanation
4. Create timing checklist
5. Add case studies of timing wins/losses
6. Include risk management section',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 3, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @flip_id, 'Raw to Graded Strategy',
'Explain when buying raw and grading might work, and when grading costs or likely grades make it a bad bet.',
'1. Create RawToGradedStrategy.jsx
2. Build decision matrix (card value vs. grading cost)
3. Add grade probability estimator
4. Include cost-benefit analysis
5. Create case studies
6. Add grading company fee comparison',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 3, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @flip_id, 'Selling Strategy Guide',
'Explain auctions vs. fixed-price listings, when to take offers, why clean photos and accurate titles matter.',
'1. Create SellingStrategy.jsx page
2. Build auction vs. fixed-price comparison
3. Add photo guide with examples
4. Create title optimization tips
5. Include offer negotiation guide
6. Add platform-specific strategies',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 3, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @flip_id, 'Profit Examples & Case Studies',
'Show realistic case studies including break-even, small-profit, and loss scenarios.',
'1. Create ProfitCaseStudies.jsx
2. Build 8-10 realistic case studies
3. Add profit/loss breakdowns
4. Include lessons learned for each
5. Create scenario comparison tool
6. Add downloadable case study PDFs',
'Enhancement', 'Backlog', 'Medium', 'L', 'Eric', 3, 14, 9, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 4: DATA & TOOLS (Weeks 13-16)
-- ============================================================================

(@project_id, @track_id, 'Price Tracker Tool',
'Show recent sales history and trend direction so users can spot whether a card is rising, flat, or cooling off.',
'1. Create PriceTracker.jsx component
2. Integrate with price data API
3. Build trend chart visualization
4. Add historical data display
5. Create alert thresholds
6. Include export functionality',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 4, 16, 10, 'Claude Haiku 4.5'),

(@project_id, @track_id, 'Card Database & Search',
'Searchable library by player, year, set, parallel, serial number, and grade level.',
'1. Create CardDatabase.jsx with search interface
2. Build advanced filter system
3. Add faceted search (player, year, set, etc.)
4. Integrate with card data API
5. Create saved searches
6. Add export to portfolio',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 4, 18, 11, 'Claude Haiku 4.5'),

(@project_id, @track_id, 'Release Calendar',
'List upcoming products, release dates, checklist links, and rookie classes.',
'1. Create ReleaseCalendar.jsx component
2. Build calendar view (month/week/day)
3. Add product details modal
4. Include rookie class information
5. Create notification system
6. Add to personal calendar export',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 4, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @track_id, 'Portfolio Tracker',
'Let users log purchase price, current comp, fees, and realized profit or loss.',
'1. Create PortfolioTracker.jsx component
2. Build card entry form
3. Add real-time value calculation
4. Create portfolio dashboard
5. Include profit/loss reporting
6. Add tax lot tracking',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 4, 16, 10, 'Claude Haiku 4.5'),

(@project_id, @track_id, 'Watchlist & Alerts',
'Notify users when a saved player, set, or card drops into target buy range or spikes in value.',
'1. Create Watchlist.jsx component
2. Build alert configuration UI
3. Add notification system (email/in-app)
4. Create price threshold alerts
5. Add player performance alerts
6. Include alert history',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 4, 14, 9, 'Claude Haiku 4.5'),

(@project_id, @track_id, 'Beginner Checklists',
'Printable or interactive checklists for buying at shows, buying on eBay, grading submissions, shipping sold cards.',
'1. Create ChecklistLibrary.jsx
2. Build 4 main checklists (show, eBay, grading, shipping)
3. Add interactive checkboxes
4. Create printable PDF versions
5. Add sharing functionality
6. Include customization options',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 4, 10, 7, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 5: COMMUNITY & TRUST (Weeks 17-20)
-- ============================================================================

(@project_id, @community_id, 'Card Show Survival Guide',
'Explain how to inspect cards in person, negotiate respectfully, compare comps, avoid rushed buys.',
'1. Create ShowGuide.jsx page
2. Add inspection checklist
3. Include negotiation tips
4. Create show etiquette guide
5. Add common scams to watch for
6. Include post-show checklist',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 5, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @community_id, 'Scam Prevention Guide',
'Cover fake patches, trimmed cards, altered surfaces, misleading photos, too-good-to-be-true listings.',
'1. Create ScamPrevention.jsx page
2. Add visual examples of fakes
3. Build authentication checklist
4. Include red flag indicators
5. Create reporting guide
6. Add recovery resources',
'Enhancement', 'Backlog', 'High', 'M', 'Eric', 5, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @community_id, 'Community Forum System',
'Add forums, comments, beginner Q&A, and collector spotlights for peer learning.',
'1. Create Forum.jsx main component
2. Build thread creation/reply system
3. Add moderation tools
4. Create category system
5. Add user reputation system
6. Include search functionality',
'Enhancement', 'Backlog', 'Medium', 'L', 'Eric', 5, 18, 11, 'Claude Haiku 4.5'),

(@project_id, @community_id, 'Expert Content & Interviews',
'Interviews with collectors, graders, show dealers, and successful sellers.',
'1. Create ExpertContent.jsx page
2. Build interview template
3. Add video embedding capability
4. Create expert directory
5. Add Q&A section
6. Include downloadable resources',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 5, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @community_id, 'Newsletter & Alerts System',
'Send market movers, rookie watch lists, grading tips, and release reminders.',
'1. Create Newsletter.jsx subscription component
2. Build email template system
3. Add subscriber management
4. Create content scheduling
5. Add analytics tracking
6. Include unsubscribe management',
'Enhancement', 'Backlog', 'Low', 'M', 'Eric', 5, 12, 8, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 6: ADVANCED FEATURES (Weeks 21-24)
-- ============================================================================

(@project_id, @learn_id, 'Taxes & Recordkeeping Guide',
'Page on taxes and recordkeeping for resellers - often overlooked by beginners.',
'1. Create TaxGuide.jsx page
2. Add recordkeeping template
3. Include tax calculation examples
4. Create expense tracking guide
5. Add IRS compliance checklist
6. Include accountant resources',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 6, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Shipping Supplies Guide',
'Comprehensive guide to shipping supplies and best practices.',
'1. Create ShippingGuide.jsx
2. Add supply cost comparison
3. Include packing tutorials
4. Create carrier comparison
5. Add insurance guide
6. Include affiliate links',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 6, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Photo Guide for Listings',
'Guide on taking professional photos for card listings.',
'1. Create PhotoGuide.jsx
2. Add lighting setup guide
3. Include angle recommendations
4. Create editing tips
5. Add example gallery
6. Include common mistakes',
'Enhancement', 'Backlog', 'Low', 'M', 'Eric', 6, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Negotiation Guide for Shows',
'Tips for respectful negotiation at card shows.',
'1. Create NegotiationGuide.jsx
2. Add conversation starters
3. Include pricing psychology
4. Create deal-making checklist
5. Add cultural sensitivity tips
6. Include follow-up strategies',
'Enhancement', 'Backlog', 'Low', 'S', 'Eric', 6, 8, 5, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Beginner Mistakes Page',
'Mistakes that cost beginners money - consolidated learning resource.',
'1. Create BeginnerMistakes.jsx
2. Add 10+ common mistakes
3. Include cost impact analysis
4. Create prevention checklist
5. Add recovery strategies
6. Include success stories',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 6, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Niche Selection Guide',
'Help beginners choose one niche first instead of trying to learn every sport/set.',
'1. Create NicheGuide.jsx
2. Build niche selector tool
3. Add pros/cons for each niche
4. Include market size data
5. Create focus strategy guide
6. Add success metrics',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 6, 10, 7, 'Claude Haiku 4.5'),

-- ============================================================================
-- PHASE 7: INTEGRATION & OPTIMIZATION (Weeks 25-26)
-- ============================================================================

(@project_id, @learn_id, 'Navigation & Site Architecture',
'Reorganize site navigation to include all new Learn, Buy, Flip, Track, Community sections.',
'1. Update MainLayout.jsx navigation
2. Create section landing pages
3. Add breadcrumb navigation
4. Create site map
5. Add search functionality
6. Implement mobile navigation',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 7, 14, 9, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'SEO & Content Optimization',
'Optimize all new pages for search engines and user discovery.',
'1. Add meta tags to all pages
2. Create XML sitemap
3. Optimize page titles/descriptions
4. Add internal linking strategy
5. Create content outline
6. Add schema markup',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 7, 12, 8, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Performance & Analytics',
'Set up analytics tracking and performance monitoring for all new features.',
'1. Integrate Google Analytics
2. Add event tracking
3. Create dashboard
4. Set up performance monitoring
5. Add user behavior tracking
6. Create reporting system',
'Enhancement', 'Backlog', 'Medium', 'M', 'Eric', 7, 10, 7, 'Claude Haiku 4.5'),

(@project_id, @learn_id, 'Testing & QA',
'Comprehensive testing of all new features and integrations.',
'1. Create test plan
2. Build unit tests
3. Add integration tests
4. Perform user testing
5. Create bug tracking
6. Add regression testing',
'Enhancement', 'Backlog', 'High', 'L', 'Eric', 7, 16, 10, 'Claude Haiku 4.5');

-- Display summary
SELECT 'CardSparky Enhancement Project Created Successfully!' as status;
SELECT COUNT(*) as total_tasks FROM tasks WHERE project_id = @project_id;
SELECT phase, COUNT(*) as task_count FROM tasks WHERE project_id = @project_id GROUP BY phase ORDER BY phase;
