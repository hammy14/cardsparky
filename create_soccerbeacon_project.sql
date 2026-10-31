-- SoccerBeacon Project Creation Script
-- Run this SQL to create the project with all works and tasks

-- First, create the project
INSERT INTO projects (name, description, status, site_id) 
VALUES ('SoccerBeacon Q2 2026 Launch', 'Complete feature development and launch for SoccerBeacon Q2 2026', 'Active', 4);

-- Get the project ID (should be the last inserted ID)
SET @project_id = LAST_INSERT_ID();

-- Create Work Items
-- 1. Infrastructure & Setup
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Infrastructure & Setup', 'Database, hosting, and core infrastructure', 'Backlog', 'Critical', 'L', 1);
SET @work_infra = LAST_INSERT_ID();

-- 2. Leagues Management
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Leagues Management', 'Build league management features', 'Backlog', 'High', 'L', 2);
SET @work_leagues = LAST_INSERT_ID();

-- 3. Teams Management
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Teams Management', 'Build team management features', 'Backlog', 'High', 'L', 3);
SET @work_teams = LAST_INSERT_ID();

-- 4. Players Management
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Players Management', 'Build player management features', 'Backlog', 'High', 'XL', 4);
SET @work_players = LAST_INSERT_ID();

-- 5. Matches & Scoring
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Matches & Scoring', 'Build match management and scoring', 'Backlog', 'High', 'XL', 5);
SET @work_matches = LAST_INSERT_ID();

-- 6. Content & Articles
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Content & Articles', 'Build content management for articles', 'Backlog', 'Medium', 'M', 6);
SET @work_content = LAST_INSERT_ID();

-- 7. Testing & QA
INSERT INTO works (project_id, name, description, status, priority, shirt_size, sort_order) 
VALUES (@project_id, 'Testing & QA', 'Quality assurance and testing', 'Backlog', 'High', 'L', 7);
SET @work_testing = LAST_INSERT_ID();

-- Create Tasks for Infrastructure & Setup
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_infra, 'Set up database schema', 'Create MySQL database and tables', 'Enhancement', 'Backlog', 'Critical', 'M', 1),
(@project_id, @work_infra, 'Configure API endpoints', 'Set up Express.js API routes', 'Enhancement', 'Backlog', 'Critical', 'L', 2),
(@project_id, @work_infra, 'Set up authentication', 'Implement JWT authentication', 'Enhancement', 'Backlog', 'Critical', 'M', 3);

-- Create Tasks for Leagues Management
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_leagues, 'Create league CRUD endpoints', 'Build REST API for leagues', 'Enhancement', 'Backlog', 'High', 'M', 1),
(@project_id, @work_leagues, 'Build league UI components', 'Create React components for league display', 'Enhancement', 'Backlog', 'High', 'L', 2),
(@project_id, @work_leagues, 'Implement league filtering by country', 'Add country filter to league list', 'Enhancement', 'Backlog', 'Medium', 'M', 3),
(@project_id, @work_leagues, 'Add league search functionality', 'Implement search for leagues', 'Enhancement', 'Backlog', 'Medium', 'S', 4);

-- Create Tasks for Teams Management
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_teams, 'Create team CRUD endpoints', 'Build REST API for teams', 'Enhancement', 'Backlog', 'High', 'M', 1),
(@project_id, @work_teams, 'Build team UI components', 'Create React components for team display', 'Enhancement', 'Backlog', 'High', 'L', 2),
(@project_id, @work_teams, 'Link teams to leagues', 'Add foreign key relationship', 'Enhancement', 'Backlog', 'High', 'M', 3);

-- Create Tasks for Players Management
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_players, 'Create player CRUD endpoints', 'Build REST API for players', 'Enhancement', 'Backlog', 'High', 'M', 1),
(@project_id, @work_players, 'Build player UI components', 'Create React components for player display', 'Enhancement', 'Backlog', 'High', 'L', 2),
(@project_id, @work_players, 'Link players to teams', 'Add foreign key relationship', 'Enhancement', 'Backlog', 'High', 'M', 3),
(@project_id, @work_players, 'Add player statistics tracking', 'Build stats tracking system', 'Enhancement', 'Backlog', 'Medium', 'L', 4);

-- Create Tasks for Matches & Scoring
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_matches, 'Create match CRUD endpoints', 'Build REST API for matches', 'Enhancement', 'Backlog', 'High', 'M', 1),
(@project_id, @work_matches, 'Build match scheduling UI', 'Create scheduling interface', 'Enhancement', 'Backlog', 'High', 'L', 2),
(@project_id, @work_matches, 'Implement scoring system', 'Build match scoring logic', 'Enhancement', 'Backlog', 'High', 'L', 3),
(@project_id, @work_matches, 'Add match statistics', 'Build match stats tracking', 'Enhancement', 'Backlog', 'Medium', 'M', 4);

-- Create Tasks for Content & Articles
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_content, 'Create article CRUD endpoints', 'Build REST API for articles', 'Enhancement', 'Backlog', 'Medium', 'M', 1),
(@project_id, @work_content, 'Build article editor UI', 'Create rich text editor', 'Enhancement', 'Backlog', 'Medium', 'L', 2),
(@project_id, @work_content, 'Add article publishing workflow', 'Build publish/unpublish flow', 'Enhancement', 'Backlog', 'Medium', 'M', 3);

-- Create Tasks for Testing & QA
INSERT INTO tasks (project_id, work_id, title, description, type, status, priority, shirt_size, sort_order) 
VALUES 
(@project_id, @work_testing, 'Unit testing for APIs', 'Write unit tests for all endpoints', 'Enhancement', 'Backlog', 'High', 'M', 1),
(@project_id, @work_testing, 'Integration testing', 'Test API integrations', 'Enhancement', 'Backlog', 'High', 'L', 2),
(@project_id, @work_testing, 'User acceptance testing', 'Conduct UAT with stakeholders', 'Enhancement', 'Backlog', 'Medium', 'M', 3),
(@project_id, @work_testing, 'Performance testing', 'Test API performance under load', 'Enhancement', 'Backlog', 'Medium', 'M', 4);

-- Verify the project was created
SELECT 
  p.id as project_id,
  p.name as project_name,
  COUNT(DISTINCT w.id) as work_count,
  COUNT(DISTINCT t.id) as task_count
FROM projects p
LEFT JOIN works w ON w.project_id = p.id
LEFT JOIN tasks t ON t.project_id = p.id
WHERE p.id = @project_id
GROUP BY p.id;

-- Show all work items
SELECT 
  w.id as work_id,
  w.name as work_name,
  w.priority,
  w.shirt_size,
  COUNT(t.id) as task_count
FROM works w
LEFT JOIN tasks t ON t.work_id = w.id
WHERE w.project_id = @project_id
GROUP BY w.id
ORDER BY w.sort_order;

-- Show all tasks
SELECT 
  t.id as task_id,
  t.title as task_title,
  w.name as work_name,
  t.status,
  t.priority,
  t.shirt_size
FROM tasks t
JOIN works w ON w.id = t.work_id
WHERE t.project_id = @project_id
ORDER BY w.sort_order, t.sort_order;
