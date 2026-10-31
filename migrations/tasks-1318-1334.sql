-- Tasks 1318, 1321, 1324, 1327, 1333, 1334 Database Migrations

-- Task 1318: AI Card Grading Model
CREATE TABLE IF NOT EXISTS ai_grading_models (
  id VARCHAR(50) PRIMARY KEY,
  modelVersion VARCHAR(20) NOT NULL,
  accuracy DECIMAL(5, 2),
  precision DECIMAL(5, 2),
  recall DECIMAL(5, 2),
  f1Score DECIMAL(5, 2),
  trainingDate TIMESTAMP,
  lastUpdated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('active', 'inactive', 'training') DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS ai_card_grades (
  id VARCHAR(50) PRIMARY KEY,
  cardId VARCHAR(50) NOT NULL,
  sellerId VARCHAR(50) NOT NULL,
  predictedGrade INT,
  confidence DECIMAL(5, 2),
  subGrades JSON,
  features JSON,
  modelVersion VARCHAR(20),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_seller (sellerId),
  INDEX idx_card (cardId)
);

CREATE TABLE IF NOT EXISTS ai_grading_feedback (
  id VARCHAR(50) PRIMARY KEY,
  gradeId VARCHAR(50) NOT NULL,
  actualGrade INT,
  feedback TEXT,
  submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gradeId) REFERENCES ai_card_grades(id)
);

-- Task 1321: Advanced Analytics Dashboard
CREATE TABLE IF NOT EXISTS advanced_analytics (
  id VARCHAR(50) PRIMARY KEY,
  sellerId VARCHAR(50) NOT NULL,
  dashboardData JSON,
  segmentationData JSON,
  predictiveData JSON,
  kpiData JSON,
  cohortData JSON,
  retentionData JSON,
  generatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_seller (sellerId)
);

CREATE TABLE IF NOT EXISTS analytics_segments (
  id VARCHAR(50) PRIMARY KEY,
  sellerId VARCHAR(50) NOT NULL,
  segmentName VARCHAR(100),
  segmentType VARCHAR(50),
  customerCount INT,
  revenue DECIMAL(12, 2),
  avgOrderValue DECIMAL(10, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_seller (sellerId)
);

-- Task 1324: Mobile Apps (iOS/Android)
CREATE TABLE IF NOT EXISTS mobile_app_users (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  appType ENUM('ios', 'android') NOT NULL,
  appVersion VARCHAR(20),
  deviceId VARCHAR(100),
  lastActiveAt TIMESTAMP,
  installDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_device (userId, appType, deviceId)
);

CREATE TABLE IF NOT EXISTS mobile_app_sessions (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  appType ENUM('ios', 'android') NOT NULL,
  sessionDuration INT,
  features JSON,
  startTime TIMESTAMP,
  endTime TIMESTAMP,
  INDEX idx_user (userId)
);

-- Task 1327: Affiliate Program
CREATE TABLE IF NOT EXISTS affiliate_accounts (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  affiliateCode VARCHAR(50) UNIQUE NOT NULL,
  status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
  commissionRate DECIMAL(5, 2),
  paymentMethod VARCHAR(50),
  bankDetails JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user (userId)
);

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id VARCHAR(50) PRIMARY KEY,
  affiliateId VARCHAR(50) NOT NULL,
  affiliateCode VARCHAR(50),
  referrerUrl TEXT,
  ipAddress VARCHAR(45),
  userAgent TEXT,
  clickedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (affiliateId) REFERENCES affiliate_accounts(id),
  INDEX idx_affiliate (affiliateId),
  INDEX idx_code (affiliateCode)
);

CREATE TABLE IF NOT EXISTS affiliate_sales (
  id VARCHAR(50) PRIMARY KEY,
  affiliateId VARCHAR(50) NOT NULL,
  orderId VARCHAR(50),
  amount DECIMAL(12, 2),
  currency VARCHAR(3) DEFAULT 'usd',
  commission DECIMAL(12, 2),
  status ENUM('pending', 'approved', 'paid', 'rejected') DEFAULT 'pending',
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (affiliateId) REFERENCES affiliate_accounts(id),
  INDEX idx_affiliate (affiliateId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id VARCHAR(50) PRIMARY KEY,
  affiliateId VARCHAR(50) NOT NULL,
  amount DECIMAL(12, 2),
  currency VARCHAR(3) DEFAULT 'usd',
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  paymentMethod VARCHAR(50),
  transactionId VARCHAR(100),
  requestedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completedAt TIMESTAMP,
  FOREIGN KEY (affiliateId) REFERENCES affiliate_accounts(id),
  INDEX idx_affiliate (affiliateId),
  INDEX idx_status (status)
);

-- Task 1333: Live Chat Support
CREATE TABLE IF NOT EXISTS live_chat_sessions (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50),
  visitorName VARCHAR(100),
  visitorEmail VARCHAR(100),
  agentId VARCHAR(50),
  status ENUM('active', 'waiting', 'closed') DEFAULT 'waiting',
  startTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  endTime TIMESTAMP,
  duration INT,
  rating INT,
  feedback TEXT,
  INDEX idx_user (userId),
  INDEX idx_agent (agentId),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS live_chat_messages (
  id VARCHAR(50) PRIMARY KEY,
  sessionId VARCHAR(50) NOT NULL,
  senderId VARCHAR(50),
  senderType ENUM('visitor', 'agent', 'system') DEFAULT 'visitor',
  message TEXT,
  attachments JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sessionId) REFERENCES live_chat_sessions(id),
  INDEX idx_session (sessionId),
  INDEX idx_sender (senderId)
);

CREATE TABLE IF NOT EXISTS live_chat_agents (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  status ENUM('online', 'offline', 'busy', 'away') DEFAULT 'offline',
  activeChats INT DEFAULT 0,
  maxChats INT DEFAULT 5,
  totalChats INT DEFAULT 0,
  avgRating DECIMAL(3, 2),
  lastActiveAt TIMESTAMP,
  UNIQUE KEY unique_user (userId)
);

-- Task 1334: Knowledge Base
CREATE TABLE IF NOT EXISTS knowledge_base_articles (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content LONGTEXT NOT NULL,
  category VARCHAR(100),
  tags JSON,
  author VARCHAR(100),
  status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
  views INT DEFAULT 0,
  helpful INT DEFAULT 0,
  notHelpful INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_status (status),
  FULLTEXT INDEX ft_search (title, content)
);

CREATE TABLE IF NOT EXISTS knowledge_base_feedback (
  id VARCHAR(50) PRIMARY KEY,
  articleId VARCHAR(50) NOT NULL,
  isHelpful BOOLEAN,
  feedback TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (articleId) REFERENCES knowledge_base_articles(id),
  INDEX idx_article (articleId)
);

CREATE TABLE IF NOT EXISTS knowledge_base_faqs (
  id VARCHAR(50) PRIMARY KEY,
  question VARCHAR(255) NOT NULL,
  answer LONGTEXT NOT NULL,
  category VARCHAR(100),
  `order` INT DEFAULT 0,
  views INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_order (`order`)
);

-- Create indexes for performance
CREATE INDEX idx_ai_grading_seller ON ai_card_grades(sellerId);
CREATE INDEX idx_affiliate_code ON affiliate_clicks(affiliateCode);
CREATE INDEX idx_chat_session ON live_chat_messages(sessionId);
CREATE INDEX idx_kb_category ON knowledge_base_articles(category);
