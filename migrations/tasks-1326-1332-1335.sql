-- Tasks 1326, 1332, 1335 Database Migrations

-- Task 1326: Community Forum Tables
CREATE TABLE IF NOT EXISTS forum_categories (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  `order` INT DEFAULT 0,
  isPublic BOOLEAN DEFAULT TRUE,
  threadCount INT DEFAULT 0,
  postCount INT DEFAULT 0,
  lastActivityAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order (`order`),
  INDEX idx_public (isPublic)
);

CREATE TABLE IF NOT EXISTS forum_threads (
  id VARCHAR(50) PRIMARY KEY,
  categoryId VARCHAR(50) NOT NULL,
  userId VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT,
  tags JSON,
  isPinned BOOLEAN DEFAULT FALSE,
  isLocked BOOLEAN DEFAULT FALSE,
  views INT DEFAULT 0,
  replies INT DEFAULT 0,
  likes INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  lastReplyAt TIMESTAMP,
  FOREIGN KEY (categoryId) REFERENCES forum_categories(id),
  INDEX idx_category (categoryId),
  INDEX idx_user (userId),
  INDEX idx_pinned (isPinned)
);

CREATE TABLE IF NOT EXISTS forum_posts (
  id VARCHAR(50) PRIMARY KEY,
  threadId VARCHAR(50) NOT NULL,
  userId VARCHAR(50) NOT NULL,
  content LONGTEXT,
  attachments JSON,
  likes INT DEFAULT 0,
  replies INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (threadId) REFERENCES forum_threads(id),
  INDEX idx_thread (threadId),
  INDEX idx_user (userId)
);

CREATE TABLE IF NOT EXISTS forum_likes (
  id VARCHAR(50) PRIMARY KEY,
  contentId VARCHAR(50) NOT NULL,
  contentType VARCHAR(20),
  userId VARCHAR(50) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_like (contentId, userId),
  INDEX idx_content (contentId),
  INDEX idx_user (userId)
);

CREATE TABLE IF NOT EXISTS forum_moderation (
  id VARCHAR(50) PRIMARY KEY,
  contentId VARCHAR(50) NOT NULL,
  action VARCHAR(50),
  reason TEXT,
  moderatorId VARCHAR(50),
  moderatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_content (contentId)
);

-- Task 1332: Gamification Tables
CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  points INT DEFAULT 0,
  rarity VARCHAR(50),
  condition JSON,
  unlockedCount INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rarity (rarity)
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  achievementId VARCHAR(50) NOT NULL,
  unlockedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (achievementId) REFERENCES achievements(id),
  UNIQUE KEY unique_achievement (userId, achievementId),
  INDEX idx_user (userId)
);

CREATE TABLE IF NOT EXISTS badges (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  category VARCHAR(50),
  tier INT DEFAULT 1,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_tier (tier)
);

CREATE TABLE IF NOT EXISTS user_badges (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  badgeId VARCHAR(50) NOT NULL,
  awardedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (badgeId) REFERENCES badges(id),
  UNIQUE KEY unique_badge (userId, badgeId),
  INDEX idx_user (userId)
);

CREATE TABLE IF NOT EXISTS quests (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  objective VARCHAR(255),
  reward INT DEFAULT 0,
  duration INT DEFAULT 7,
  difficulty VARCHAR(50),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP,
  INDEX idx_difficulty (difficulty)
);

CREATE TABLE IF NOT EXISTS user_quests (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  questId VARCHAR(50) NOT NULL,
  progress INT DEFAULT 0,
  target INT,
  status VARCHAR(50),
  completedAt TIMESTAMP,
  FOREIGN KEY (questId) REFERENCES quests(id),
  INDEX idx_user (userId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS user_levels (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL UNIQUE,
  currentLevel INT DEFAULT 1,
  currentPoints INT DEFAULT 0,
  totalPointsEarned INT DEFAULT 0,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_level (currentLevel)
);

CREATE TABLE IF NOT EXISTS rewards (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  cost INT,
  category VARCHAR(50),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_category (category)
);

CREATE TABLE IF NOT EXISTS user_rewards (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  rewardId VARCHAR(50) NOT NULL,
  redeemedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP,
  FOREIGN KEY (rewardId) REFERENCES rewards(id),
  INDEX idx_user (userId)
);

-- Task 1335: API Rate Limiting Tables
CREATE TABLE IF NOT EXISTS api_keys (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  name VARCHAR(100),
  key VARCHAR(100) UNIQUE NOT NULL,
  tier VARCHAR(50),
  requestsPerMinute INT DEFAULT 300,
  requestsPerDay INT DEFAULT 50000,
  requestsPerMonth INT DEFAULT 1500000,
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  lastUsedAt TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_key (key),
  INDEX idx_active (isActive)
);

CREATE TABLE IF NOT EXISTS api_requests (
  id VARCHAR(50) PRIMARY KEY,
  apiKeyId VARCHAR(50),
  endpoint VARCHAR(255),
  method VARCHAR(10),
  statusCode INT,
  responseTime INT,
  requestedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (apiKeyId) REFERENCES api_keys(id),
  INDEX idx_key (apiKeyId),
  INDEX idx_endpoint (endpoint),
  INDEX idx_time (requestedAt)
);

CREATE TABLE IF NOT EXISTS api_rate_limits (
  id VARCHAR(50) PRIMARY KEY,
  apiKeyId VARCHAR(50),
  requestsPerMinute INT,
  requestsPerDay INT,
  requestsPerMonth INT,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (apiKeyId) REFERENCES api_keys(id),
  UNIQUE KEY unique_key (apiKeyId)
);

CREATE TABLE IF NOT EXISTS api_alerts (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  apiKeyId VARCHAR(50),
  type VARCHAR(50),
  message TEXT,
  severity VARCHAR(50),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_severity (severity)
);

CREATE TABLE IF NOT EXISTS api_monitoring (
  id VARCHAR(50) PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  totalRequests INT,
  successfulRequests INT,
  failedRequests INT,
  avgResponseTime INT,
  p95ResponseTime INT,
  p99ResponseTime INT,
  errorRate DECIMAL(5, 2),
  INDEX idx_timestamp (timestamp)
);

-- Create indexes for performance
CREATE INDEX idx_forum_category ON forum_threads(categoryId);
CREATE INDEX idx_forum_user ON forum_posts(userId);
CREATE INDEX idx_achievement_user ON user_achievements(userId);
CREATE INDEX idx_badge_user ON user_badges(userId);
CREATE INDEX idx_quest_user ON user_quests(userId);
CREATE INDEX idx_api_key_user ON api_keys(userId);
CREATE INDEX idx_api_request_key ON api_requests(apiKeyId);
