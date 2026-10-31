# Tasks 80, 81, 87 Implementation Plan

## Overview
Three CardSparky Site Enhancement tasks to add price tracking and set completion features.

### Task 80: Complete Price Tracking
- **Goal**: Add a `price_history` table to each sport DB. Record `TotalValue` snapshots on a schedule (or on each manual update). Add a chart endpoint and wire up the existing UI.
- **Status**: Backlog → In Progress
- **Size**: S | Priority: Medium

### Task 81: Complete Set Completion Tracker
- **Goal**: Use the existing `TotalCards` and `CardList` data to calculate completion percentages per set. Display a filterable table with progress bars.
- **Status**: Backlog → In Progress
- **Size**: S | Priority: Medium

### Task 87: Add Price History for Individual Cards
- **Goal**: Add a `card_price_history` table. Record `UngraduedPrice` with a timestamp whenever it changes. Show a mini sparkline in the Individual Cards table.
- **Status**: Backlog → In Progress
- **Size**: S | Priority: Medium

## Implementation Steps

### Phase 1: Database Schema (COMPLETED)
- ✅ Created `price_history` table in each sport database
- ✅ Created `card_price_history` table in each sport database

### Phase 2: API Endpoints
1. **Task 80 - Price History Endpoints**
   - `GET /api/analysis/price-history/:sport` - Get price history for a sport
   - `POST /api/analysis/record-price-snapshot/:sport` - Record current TotalValue snapshot
   - `GET /api/analysis/price-chart/:sport/:setId` - Get chart data for a specific set

2. **Task 81 - Set Completion Endpoints**
   - Already have `/api/analysis/priceinfo` and `/api/analysis/cardlist`
   - Enhance SetCompletionTracker component to show completion percentages

3. **Task 87 - Card Price History Endpoints**
   - `GET /api/mycards/card-price-history/:cardId` - Get price history for a card
   - `POST /api/mycards/record-card-price/:cardId` - Record price change
   - `GET /api/mycards/price-sparkline/:cardId` - Get sparkline data

### Phase 3: Frontend Components
1. **Task 80**: Enhance PriceTrackerPage with historical data
2. **Task 81**: SetCompletionTracker already exists, enhance with better UI
3. **Task 87**: Add sparkline to IndividualCards table

### Phase 4: Scheduling
- Add cron job to record price snapshots daily
- Record card price changes on manual updates

## Database Tables Created

### price_history (Task 80)
```sql
CREATE TABLE price_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  set_id INT NOT NULL,
  total_value DECIMAL(16,2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_set_id (set_id),
  INDEX idx_recorded_at (recorded_at)
)
```

### card_price_history (Task 87)
```sql
CREATE TABLE card_price_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  card_id INT NOT NULL,
  ungraded_price DECIMAL(16,2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_card_id (card_id),
  INDEX idx_recorded_at (recorded_at)
)
```

## Next Steps
1. Add API endpoints to server.js
2. Create price history recording service
3. Update frontend components with new features
4. Test across all sports databases
5. Deploy and monitor
