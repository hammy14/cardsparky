-- Mobile Tracking Migration
-- Task 1317: Database & Routes
-- Adds tables for mobile app tracking and offline support

-- Create scanned_cards table
CREATE TABLE IF NOT EXISTS scanned_cards (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  format VARCHAR(50),
  value VARCHAR(255),
  imageUrl LONGTEXT,
  detectionConfidence DECIMAL(3, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_userId (userId),
  INDEX idx_createdAt (createdAt)
);

-- Create mobile_tracking table
CREATE TABLE IF NOT EXISTS mobile_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  event VARCHAR(100) NOT NULL,
  data JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_userId (userId),
  INDEX idx_event (event),
  INDEX idx_createdAt (createdAt)
);

-- Create mobile_sessions table
CREATE TABLE IF NOT EXISTS mobile_sessions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  deviceId VARCHAR(255),
  deviceInfo JSON,
  sessionStart TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sessionEnd TIMESTAMP NULL,
  duration INT,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_userId (userId),
  INDEX idx_sessionStart (sessionStart)
);

-- Create mobile_analytics table
CREATE TABLE IF NOT EXISTS mobile_analytics (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  metric VARCHAR(100),
  value DECIMAL(10, 2),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_userId (userId),
  INDEX idx_metric (metric),
  INDEX idx_timestamp (timestamp)
);

-- Add mobile-related columns to existing tables if they don't exist
ALTER TABLE cards ADD COLUMN IF NOT EXISTS mobileOptimized BOOLEAN DEFAULT FALSE;
ALTER TABLE cards ADD COLUMN IF NOT EXISTS scannedAt TIMESTAMP NULL;

ALTER TABLE wishlist ADD COLUMN IF NOT EXISTS mobileAdded BOOLEAN DEFAULT FALSE;
ALTER TABLE wishlist ADD COLUMN IF NOT EXISTS mobileAddedAt TIMESTAMP NULL;

ALTER TABLE shopping_cart ADD COLUMN IF NOT EXISTS mobileAdded BOOLEAN DEFAULT FALSE;
ALTER TABLE shopping_cart ADD COLUMN IF NOT EXISTS mobileAddedAt TIMESTAMP NULL;

-- Create index for mobile queries
CREATE INDEX IF NOT EXISTS idx_cards_mobileOptimized ON cards(mobileOptimized);
CREATE INDEX IF NOT EXISTS idx_wishlist_mobileAdded ON wishlist(mobileAdded);
CREATE INDEX IF NOT EXISTS idx_cart_mobileAdded ON shopping_cart(mobileAdded);

-- Create view for mobile analytics
CREATE OR REPLACE VIEW mobile_daily_stats AS
SELECT 
  DATE(createdAt) as date,
  COUNT(DISTINCT userId) as active_users,
  COUNT(*) as total_events,
  COUNT(DISTINCT CASE WHEN event = 'scan' THEN userId END) as users_scanning,
  COUNT(DISTINCT CASE WHEN event = 'add_card' THEN userId END) as users_adding_cards
FROM mobile_tracking
GROUP BY DATE(createdAt);

-- Create view for device distribution
CREATE OR REPLACE VIEW mobile_device_distribution AS
SELECT 
  JSON_EXTRACT(deviceInfo, '$.platform') as platform,
  COUNT(*) as session_count,
  COUNT(DISTINCT userId) as unique_users
FROM mobile_sessions
WHERE sessionEnd IS NOT NULL
GROUP BY JSON_EXTRACT(deviceInfo, '$.platform');
