-- Task 1329: Advanced Search & Filtering System
-- Creates tables for advanced search, filters, and saved searches

CREATE TABLE IF NOT EXISTS search_filters (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  filter_type VARCHAR(50) NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  operator VARCHAR(20),
  value VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_filter_type (filter_type),
  INDEX idx_field_name (field_name)
);

CREATE TABLE IF NOT EXISTS saved_searches (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  search_name VARCHAR(255) NOT NULL,
  search_query TEXT NOT NULL,
  filters JSON,
  sort_by VARCHAR(100),
  sort_order VARCHAR(10) DEFAULT 'ASC',
  result_count INT DEFAULT 0,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_is_favorite (is_favorite),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS search_suggestions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  suggestion_text VARCHAR(255) NOT NULL UNIQUE,
  suggestion_type VARCHAR(50),
  category VARCHAR(100),
  popularity_score INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_suggestion_type (suggestion_type),
  INDEX idx_category (category),
  INDEX idx_popularity_score (popularity_score DESC)
);

CREATE TABLE IF NOT EXISTS search_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  search_query VARCHAR(255),
  filters JSON,
  result_count INT,
  search_duration_ms INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS filter_presets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  preset_name VARCHAR(255) NOT NULL,
  filters JSON NOT NULL,
  description TEXT,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_is_default (is_default)
);

CREATE TABLE IF NOT EXISTS faceted_search_results (
  id INT PRIMARY KEY AUTO_INCREMENT,
  search_id INT,
  facet_name VARCHAR(100) NOT NULL,
  facet_value VARCHAR(255) NOT NULL,
  count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_facet_name (facet_name),
  INDEX idx_facet_value (facet_value)
);

CREATE TABLE IF NOT EXISTS search_analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  search_query VARCHAR(255),
  total_searches INT DEFAULT 0,
  avg_result_count INT DEFAULT 0,
  avg_search_time_ms INT DEFAULT 0,
  popular_filters JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_search_query (search_query)
);

-- Insert default search suggestions
INSERT INTO search_suggestions (suggestion_text, suggestion_type, category, popularity_score) VALUES
('Pokemon', 'brand', 'sports_cards', 100),
('Magic The Gathering', 'brand', 'trading_cards', 95),
('Yu-Gi-Oh', 'brand', 'trading_cards', 90),
('Rookie Card', 'type', 'sports_cards', 85),
('Graded PSA 10', 'condition', 'all', 80),
('Mint Condition', 'condition', 'all', 75),
('Rare', 'rarity', 'all', 70),
('Limited Edition', 'type', 'all', 65)
ON DUPLICATE KEY UPDATE popularity_score = VALUES(popularity_score);

</content>
</invoke>