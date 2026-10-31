-- Phase 4: Investment Analytics Database Migrations

-- Market Indexes Tables
CREATE TABLE IF NOT EXISTS market_indexes (
  id VARCHAR(50) PRIMARY KEY,
  indexType VARCHAR(50) NOT NULL,
  indexName VARCHAR(100),
  value DECIMAL(12, 2),
  change DECIMAL(10, 2),
  changePercent DECIMAL(8, 2),
  components INT,
  lastUpdated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type (indexType)
);

CREATE TABLE IF NOT EXISTS player_indexes (
  id VARCHAR(50) PRIMARY KEY,
  playerId VARCHAR(50),
  playerName VARCHAR(100),
  sport VARCHAR(50),
  team VARCHAR(100),
  position VARCHAR(50),
  priceChange DECIMAL(8, 2),
  volumeChange DECIMAL(8, 2),
  trend VARCHAR(20),
  avgPrice DECIMAL(12, 2),
  highPrice DECIMAL(12, 2),
  lowPrice DECIMAL(12, 2),
  volume INT,
  momentum VARCHAR(50),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_player (playerId),
  INDEX idx_sport (sport)
);

CREATE TABLE IF NOT EXISTS segment_indexes (
  id VARCHAR(50) PRIMARY KEY,
  segment VARCHAR(100),
  priceIndex DECIMAL(10, 2),
  volumeIndex DECIMAL(10, 2),
  trend VARCHAR(20),
  cardCount INT,
  avgPrice DECIMAL(12, 2),
  priceChange DECIMAL(8, 2),
  volumeChange DECIMAL(8, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_segment (segment)
);

-- Predictive Pricing Tables
CREATE TABLE IF NOT EXISTS price_predictions (
  id VARCHAR(50) PRIMARY KEY,
  cardId VARCHAR(50) NOT NULL,
  currentPrice DECIMAL(12, 2),
  predictedPrice DECIMAL(12, 2),
  priceChange DECIMAL(12, 2),
  priceChangePercent DECIMAL(8, 2),
  confidence DECIMAL(5, 2),
  trend VARCHAR(20),
  recommendation VARCHAR(20),
  factors JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card (cardId)
);

CREATE TABLE IF NOT EXISTS price_forecasts (
  id VARCHAR(50) PRIMARY KEY,
  cardId VARCHAR(50) NOT NULL,
  forecastDays INT,
  dataPoints JSON,
  trend VARCHAR(20),
  volatility VARCHAR(50),
  recommendation VARCHAR(20),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card (cardId)
);

CREATE TABLE IF NOT EXISTS price_sensitivity (
  id VARCHAR(50) PRIMARY KEY,
  cardId VARCHAR(50) NOT NULL,
  factors JSON,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card (cardId)
);

-- Set Registry Tables
CREATE TABLE IF NOT EXISTS set_registries (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  setName VARCHAR(100) NOT NULL,
  setYear INT,
  manufacturer VARCHAR(100),
  totalCards INT,
  cardsOwned INT DEFAULT 0,
  cardsNeeded INT,
  completionPercentage DECIMAL(5, 2) DEFAULT 0,
  gpa DECIMAL(5, 2) DEFAULT 0,
  totalValue DECIMAL(12, 2) DEFAULT 0,
  description TEXT,
  isPublic BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_set (setName)
);

CREATE TABLE IF NOT EXISTS registry_cards (
  id VARCHAR(50) PRIMARY KEY,
  registryId VARCHAR(50) NOT NULL,
  cardNumber VARCHAR(50),
  cardName VARCHAR(100),
  grade INT,
  purchasePrice DECIMAL(12, 2),
  purchaseDate TIMESTAMP,
  addedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registryId) REFERENCES set_registries(id),
  INDEX idx_registry (registryId)
);

CREATE TABLE IF NOT EXISTS registry_shares (
  id VARCHAR(50) PRIMARY KEY,
  registryId VARCHAR(50) NOT NULL,
  sharedWith JSON,
  shareType VARCHAR(20),
  expiresAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registryId) REFERENCES set_registries(id),
  INDEX idx_registry (registryId)
);

CREATE TABLE IF NOT EXISTS registry_leaderboards (
  id VARCHAR(50) PRIMARY KEY,
  setId VARCHAR(50),
  userId VARCHAR(50),
  rank INT,
  completionPercentage DECIMAL(5, 2),
  gpa DECIMAL(5, 2),
  cardsOwned INT,
  registryValue DECIMAL(12, 2),
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_set (setId),
  INDEX idx_user (userId),
  INDEX idx_rank (rank)
);

-- Portfolio Benchmark Tables
CREATE TABLE IF NOT EXISTS portfolio_benchmarks (
  id VARCHAR(50) PRIMARY KEY,
  portfolioId VARCHAR(50) NOT NULL,
  benchmarkType VARCHAR(50),
  timeframe VARCHAR(20),
  portfolioReturn DECIMAL(8, 2),
  benchmarkReturn DECIMAL(8, 2),
  outperformance DECIMAL(8, 2),
  ranking VARCHAR(50),
  generatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_portfolio (portfolioId)
);

CREATE TABLE IF NOT EXISTS performance_metrics (
  id VARCHAR(50) PRIMARY KEY,
  portfolioId VARCHAR(50) NOT NULL,
  timeframe VARCHAR(20),
  totalReturn DECIMAL(8, 2),
  annualizedReturn DECIMAL(8, 2),
  volatility DECIMAL(8, 2),
  sharpeRatio DECIMAL(8, 2),
  sortinoRatio DECIMAL(8, 2),
  maxDrawdown DECIMAL(8, 2),
  calmarRatio DECIMAL(8, 2),
  informationRatio DECIMAL(8, 2),
  beta DECIMAL(8, 2),
  alpha DECIMAL(8, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_portfolio (portfolioId)
);

CREATE TABLE IF NOT EXISTS attribution_analysis (
  id VARCHAR(50) PRIMARY KEY,
  portfolioId VARCHAR(50) NOT NULL,
  category VARCHAR(100),
  weight DECIMAL(5, 2),
  categoryReturn DECIMAL(8, 2),
  contribution DECIMAL(8, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_portfolio (portfolioId)
);

-- Investment Alerts Tables
CREATE TABLE IF NOT EXISTS investment_alerts (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  alertType VARCHAR(50) NOT NULL,
  cardId VARCHAR(50),
  targetValue DECIMAL(12, 2),
  condition VARCHAR(20),
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  triggeredAt TIMESTAMP,
  triggeredCount INT DEFAULT 0,
  INDEX idx_user (userId),
  INDEX idx_type (alertType),
  INDEX idx_active (isActive)
);

CREATE TABLE IF NOT EXISTS alert_history (
  id VARCHAR(50) PRIMARY KEY,
  userId VARCHAR(50) NOT NULL,
  alertId VARCHAR(50),
  triggered BOOLEAN,
  triggeredAt TIMESTAMP,
  targetValue DECIMAL(12, 2),
  actualValue DECIMAL(12, 2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_alert (alertId)
);

CREATE TABLE IF NOT EXISTS alert_notifications (
  id VARCHAR(50) PRIMARY KEY,
  alertId VARCHAR(50),
  userId VARCHAR(50) NOT NULL,
  message TEXT,
  type VARCHAR(50),
  read BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (userId),
  INDEX idx_alert (alertId),
  INDEX idx_read (read)
);

-- Create indexes for performance
CREATE INDEX idx_market_index_type ON market_indexes(indexType);
CREATE INDEX idx_player_sport ON player_indexes(sport);
CREATE INDEX idx_segment_name ON segment_indexes(segment);
CREATE INDEX idx_price_card ON price_predictions(cardId);
CREATE INDEX idx_registry_user ON set_registries(userId);
CREATE INDEX idx_benchmark_portfolio ON portfolio_benchmarks(portfolioId);
CREATE INDEX idx_alert_user ON investment_alerts(userId);
