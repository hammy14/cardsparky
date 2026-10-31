-- Tasks 1265-1267: Community Forum Advanced, Gamification, API Rate Limiting

-- ============================================================================
-- COMMUNITY FORUM ADVANCED TABLES (Task 1265)
-- ============================================================================

CREATE TABLE IF NOT EXISTS forum_categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  icon VARCHAR(255),
  color VARCHAR(7) DEFAULT '#000000',
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_display_order (display_order),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS forum_threads (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  category_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT,
  tags JSON,
  is_pinned BOOLEAN DEFAULT FALSE,
  is_locked BOOLEAN DEFAULT FALSE,
  view_count INT DEFAULT 0,
  reply_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (category_id) REFERENCES forum_categories(id),
  INDEX idx_category_id (category_id),
  INDEX idx_user_id (user_id),
  INDEX idx_is_pinned (is_pinned),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS forum_posts (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  thread_id VARCHAR(36) NOT NULL,
  content LONGTEXT NOT NULL,
  is_solution BOOLEAN DEFAULT FALSE,
  upvote_count INT DEFAULT 0,
  downvote_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (thread_id) REFERENCES forum_threads(id) ON DELETE CASCADE,
  INDEX idx_thread_id (thread_id),
  INDEX idx_user_id (user_id),
  INDEX idx_is_solution (is_solution)
);

CREATE TABLE IF NOT EXISTS forum_post_votes (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  post_id VARCHAR(36) NOT NULL,
  vote_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE,
  UNIQUE KEY unique_vote (user_id, post_id),
  INDEX idx_post_id (post_id)
);

CREATE TABLE IF NOT EXISTS forum_reports (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  content_type VARCHAR(50),
  content_id VARCHAR(36),
  reason TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- ============================================================================
-- GAMIFICATION TABLES (Task 1266)
-- ============================================================================

CREATE TABLE IF NOT EXISTS badges (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  icon_url VARCHAR(255),
  color VARCHAR(7) DEFAULT '#000000',
  points_value INT DEFAULT 0,
  rarity VARCHAR(50) DEFAULT 'common',
  unlock_condition TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_rarity (rarity)
);

CREATE TABLE IF NOT EXISTS user_badges (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  badge_id VARCHAR(36) NOT NULL,
  awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (badge_id) REFERENCES badges(id),
  UNIQUE KEY unique_badge (user_id, badge_id),
  INDEX idx_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  icon_url VARCHAR(255),
  points_value INT DEFAULT 0,
  progress_type VARCHAR(50) DEFAULT 'count',
  progress_target INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  achievement_id VARCHAR(36) NOT NULL,
  progress INT DEFAULT 0,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (achievement_id) REFERENCES achievements(id),
  UNIQUE KEY unique_achievement (user_id, achievement_id),
  INDEX idx_user_id (user_id),
  INDEX idx_completed_at (completed_at)
);

CREATE TABLE IF NOT EXISTS user_points (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  points INT NOT NULL,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS rewards (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  points_cost INT NOT NULL,
  reward_type VARCHAR(100),
  reward_value VARCHAR(255),
  quantity_available INT DEFAULT -1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_points_cost (points_cost)
);

CREATE TABLE IF NOT EXISTS user_rewards (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  reward_id VARCHAR(36) NOT NULL,
  redeemed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (reward_id) REFERENCES rewards(id),
  INDEX idx_user_id (user_id),
  INDEX idx_redeemed_at (redeemed_at)
);

-- ============================================================================
-- API RATE LIMITING TABLES (Task 1267)
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_keys (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255),
  api_key VARCHAR(255) UNIQUE NOT NULL,
  rate_limit INT DEFAULT 1000,
  requests_per_minute INT DEFAULT 60,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_api_key (api_key),
  INDEX idx_is_active (is_active)
);

CREATE TABLE IF NOT EXISTS api_requests (
  id VARCHAR(36) PRIMARY KEY,
  api_key_id VARCHAR(36) NOT NULL,
  endpoint VARCHAR(255),
  method VARCHAR(10),
  status_code INT,
  response_time_ms INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (api_key_id) REFERENCES api_keys(id),
  INDEX idx_api_key_id (api_key_id),
  INDEX idx_created_at (created_at),
  INDEX idx_endpoint (endpoint),
  INDEX idx_status_code (status_code)
);

-- ============================================================================
-- ADD POINTS COLUMN TO USERS TABLE (if not exists)
-- ============================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS total_points INT DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reputation INT DEFAULT 0;

-- ============================================================================
-- INSERT SAMPLE DATA
-- ============================================================================

-- Sample Forum Categories
INSERT IGNORE INTO forum_categories (id, name, description, icon, color, display_order)
VALUES 
  ('cat-001', 'General Discussion', 'General topics and off-topic discussions', 'chat', '#3498db', 1),
  ('cat-002', 'Trading & Selling', 'Buy, sell, and trade cards', 'shopping-cart', '#e74c3c', 2),
  ('cat-003', 'Grading & Authentication', 'Discuss grading and authentication', 'check-circle', '#2ecc71', 3),
  ('cat-004', 'Market Analysis', 'Discuss market trends and pricing', 'chart-line', '#f39c12', 4),
  ('cat-005', 'Help & Support', 'Get help with the platform', 'question-circle', '#9b59b6', 5);

-- Sample Badges
INSERT IGNORE INTO badges (id, name, description, icon_url, color, points_value, rarity, unlock_condition)
VALUES 
  ('badge-001', 'First Post', 'Made your first forum post', 'star', '#3498db', 10, 'common', 'Create first forum post'),
  ('badge-002', 'Helpful', 'Received 10 helpful votes', 'thumbs-up', '#2ecc71', 25, 'uncommon', 'Get 10 helpful votes'),
  ('badge-003', 'Expert', 'Received 50 helpful votes', 'crown', '#f39c12', 100, 'rare', 'Get 50 helpful votes'),
  ('badge-004', 'Trader', 'Completed 10 trades', 'exchange', '#e74c3c', 50, 'uncommon', 'Complete 10 trades'),
  ('badge-005', 'Collector', 'Added 100 cards to collection', 'collection', '#9b59b6', 75, 'rare', 'Add 100 cards');

-- Sample Achievements
INSERT IGNORE INTO achievements (id, name, description, icon_url, points_value, progress_type, progress_target)
VALUES 
  ('ach-001', 'First Steps', 'Create your first listing', 'footprints', 10, 'count', 1),
  ('ach-002', 'Prolific Seller', 'Create 50 listings', 'store', 100, 'count', 50),
  ('ach-003', 'Popular', 'Get 100 followers', 'users', 150, 'count', 100),
  ('ach-004', 'Wealthy', 'Earn $1000 in sales', 'money', 200, 'count', 1000),
  ('ach-005', 'Collector', 'Add 500 cards to collection', 'collection', 250, 'count', 500);

-- Sample Rewards
INSERT IGNORE INTO rewards (id, name, description, points_cost, reward_type, reward_value, quantity_available)
VALUES 
  ('reward-001', 'Premium Badge', 'Display a premium badge on your profile', 500, 'badge', 'premium', -1),
  ('reward-002', 'Featured Listing', 'Feature one listing for a week', 250, 'feature', 'listing', -1),
  ('reward-003', 'Discount Coupon', '10% off next purchase', 100, 'coupon', '10_percent', 1000),
  ('reward-004', 'Profile Customization', 'Customize your profile theme', 300, 'feature', 'profile_theme', -1),
  ('reward-005', 'Priority Support', '30 days of priority support', 400, 'feature', 'priority_support', -1);
