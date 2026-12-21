-- ============================================================================
-- CardSparky — Learn Hub Enhancements 12202026
-- Creates the project, work streams, and tasks in the Denick ProjectTracker.
-- Mirrors the pattern of create_cardsparky_project_v2.sql (site_id = 1).
-- Safe to re-run review before applying; run against the ProjectTracker DB.
-- Live DB name is tex7275_ProjectTracker (Denick pool key).
-- ============================================================================
USE tex7275_ProjectTracker;

-- ── Project ────────────────────────────────────────────────────────────────
INSERT INTO projects (name, description, status, shirt_size, site_id) VALUES (
  'Learn Hub Enhancements 12202026',
  'Full Learn Hub review + rebuild: fix cramped article/box/card layouts, introduce persistent category sub-tabs (3-level nav), server-backed per-user progress with a completion matrix, a Hobby News feed, content fixes (Mistakes & Risks links/data), and relocate platform-wide admin metrics into the Denick portal. Deliverables: expanded CARDSPARKY_TABS_QRG.html and new LEARNHUB_ARCHITECTURE_MATRIX.html.',
  'Active', 'XL', 1
);
SELECT @project_id := id FROM projects WHERE name = 'Learn Hub Enhancements 12202026' AND site_id = 1 LIMIT 1;

-- ── Work streams ─────────────────────────────────────────────────────────────
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Discovery & Documentation', 'Codebase review, QRG, and architecture matrix.', 'In Progress', 'High', 'M', 0);
SELECT @w_docs := id FROM works WHERE project_id = @project_id AND name = 'Discovery & Documentation' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Phase 1 — Layout & Formatting Foundation', 'Redesign the shared article frame and fix clumped boxes/cards across Learn Hub pages.', 'Backlog', 'Critical', 'L', 1);
SELECT @w_layout := id FROM works WHERE project_id = @project_id AND name = 'Phase 1 — Layout & Formatting Foundation' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Phase 2 — Sub-tab Navigation Shell', 'Persistent category sub-tabs with 3-level navigation.', 'Backlog', 'High', 'M', 2);
SELECT @w_nav := id FROM works WHERE project_id = @project_id AND name = 'Phase 2 — Sub-tab Navigation Shell' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Phase 3 — Progress & Gamification', 'Server-backed per-user progress, mark-on-read, progress bar, completion matrix, quiz-to-points.', 'Backlog', 'High', 'L', 3);
SELECT @w_prog := id FROM works WHERE project_id = @project_id AND name = 'Phase 3 — Progress & Gamification' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Phase 4 — Content & Hobby News', 'Hobby news feed (reuse Denick RSS pipeline) and content fixes.', 'Backlog', 'Medium', 'M', 4);
SELECT @w_content := id FROM works WHERE project_id = @project_id AND name = 'Phase 4 — Content & Hobby News' LIMIT 1;

INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) VALUES
(@project_id, 'Phase 5 — Platform Metrics to Denick Admin', 'Relocate Collectors / Added This Week / Card Tracked aggregates into the Denick admin portal.', 'Backlog', 'Low', 'M', 5);
SELECT @w_denick := id FROM works WHERE project_id = @project_id AND name = 'Phase 5 — Platform Metrics to Denick Admin' LIMIT 1;

-- ── Tasks: Discovery & Documentation (already delivered) ─────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_docs, 'Full Learn Hub codebase review', 'Review registry, shell, ArticleLayout, hubs, progress, pages.', 'Spike', 'Done', 'High', 'M', 0, 0),
(@project_id, @w_docs, 'Expand CARDSPARKY_TABS_QRG.html with full Learn Hub reference', 'Document every category/section: what it does and how to use it.', 'Chore', 'Done', 'High', 'S', 0, 1),
(@project_id, @w_docs, 'Create LEARNHUB_ARCHITECTURE_MATRIX.html', 'Visual tree: category -> section -> sub-tabs + learning paths overlay.', 'Chore', 'Done', 'High', 'S', 0, 2);

-- ── Tasks: Phase 1 — Layout & Formatting ─────────────────────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_layout, 'Redesign ArticleLayout header', 'Page title to the right of the Beginner/read-time bar; one composed header; sub-tabs full-width beneath it; move "On this page" TOC to a right rail/collapsible; widen the container.', 'Enhancement', 'Backlog', 'Critical', 'L', 1, 0),
(@project_id, @w_layout, 'Fix clumped boxes/cards (grid audit)', 'Make card/box grids responsive 3-4 per row instead of collapsing to one column.', 'Bug', 'Backlog', 'Critical', 'M', 1, 1),
(@project_id, @w_layout, 'My Achievements layout', 'KPIs on one row; badges in a matrix grid instead of a vertical list.', 'Enhancement', 'Backlog', 'High', 'S', 1, 2),
(@project_id, @w_layout, 'Learning Paths cards 4-per-row', 'Path cards 3-4 across; tidy the in-path step list.', 'Enhancement', 'Backlog', 'High', 'S', 1, 3),
(@project_id, @w_layout, 'Grading Hub formatting', 'Header placement, wider sub-tabs, roomier body.', 'Enhancement', 'Backlog', 'High', 'M', 1, 4),
(@project_id, @w_layout, 'Where to Sell Your Cards — widen', 'Single-column content made wider/multi-column.', 'Enhancement', 'Backlog', 'High', 'M', 1, 5),
(@project_id, @w_layout, 'Track Your Cards — header placement', 'Title beside Beginner/read-time bar.', 'Enhancement', 'Backlog', 'Medium', 'XS', 1, 6),
(@project_id, @w_layout, 'Card Collecting 101 — header + steps as sub-tabs', 'Fix header; evaluate steps 1-4 as sub-tabs.', 'Enhancement', 'Backlog', 'Medium', 'S', 1, 7),
(@project_id, @w_layout, 'Beginner Roadmap — header + goal sub-tabs', 'Fix header; evaluate "what is your goal" as sub-tabs.', 'Enhancement', 'Backlog', 'Medium', 'S', 1, 8),
(@project_id, @w_layout, 'Choosing Your Niche — reformat', 'Better formatting; possible sub-tabs.', 'Enhancement', 'Backlog', 'Medium', 'S', 1, 9);

-- ── Tasks: Phase 2 — Navigation ──────────────────────────────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_nav, 'Persistent category sub-tab bar', 'Turn the 7 categories into a persistent sub-tab bar under Learn Hub.', 'Enhancement', 'Backlog', 'High', 'M', 2, 0),
(@project_id, @w_nav, '3-level nav: hubs keep their own sub-tabs', 'Category tab -> section -> hub sub-tabs.', 'Enhancement', 'Backlog', 'Medium', 'S', 2, 1);

-- ── Tasks: Phase 3 — Progress ────────────────────────────────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_prog, 'Server-backed per-user progress', 'Migrate completion/points/streak from localStorage to a per-account API/table.', 'Enhancement', 'Backlog', 'High', 'L', 3, 0),
(@project_id, @w_prog, 'Auto-mark lesson complete on read', 'Record completion when a section is read (not only via manual path checkbox).', 'Bug', 'Backlog', 'High', 'S', 3, 1),
(@project_id, @w_prog, 'Per-user progress bar', 'Visible progress indicator across the hub.', 'Enhancement', 'Backlog', 'Medium', 'S', 3, 2),
(@project_id, @w_prog, 'Completion matrix tab', 'Clickable grid of all sections showing done/not-done; click to open the module.', 'Enhancement', 'Backlog', 'High', 'M', 3, 3),
(@project_id, @w_prog, 'Tie Knowledge Check quizzes to points/badges', 'Quizzes award points and feed badges.', 'Enhancement', 'Backlog', 'Medium', 'S', 3, 4);

-- ── Tasks: Phase 4 — Content & News ──────────────────────────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_content, 'Add Hobby News section to Learn Hub', 'Surface the published Denick RSS news feed inside Learn Hub (reuse existing pipeline).', 'Enhancement', 'Backlog', 'Medium', 'S', 4, 0),
(@project_id, @w_content, 'Mistakes & Risks — fix broken links + add data', 'Audit BeginnerMistakesPage / RiskWarningsPage; fix dead links; fill missing content.', 'Bug', 'Backlog', 'Medium', 'M', 4, 1),
(@project_id, @w_content, 'Define industry/hobby news keep-up process', 'Document/operate the RSS review-and-publish cadence for fresh content.', 'Chore', 'Backlog', 'Low', 'S', 4, 2);

-- ── Tasks: Phase 5 — Denick ──────────────────────────────────────────────────
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, phase, sort_order) VALUES
(@project_id, @w_denick, 'Relocate platform metrics to Denick admin', 'Move Collectors / Added This Week / Card Tracked aggregates into the Denick admin portal; CardSparky stops computing them.', 'Change Request', 'Backlog', 'Low', 'M', 5, 0);

SELECT CONCAT('Created project #', @project_id, ' with work streams and tasks.') AS result;
