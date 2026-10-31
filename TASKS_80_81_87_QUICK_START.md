# Tasks 80, 81, 87 - Quick Start Guide

## Overview

Three new features have been added to CardSparky:
1. **Task 80**: Price tracking with historical snapshots
2. **Task 81**: Set completion tracker (already existed, enhanced)
3. **Task 87**: Individual card price history with sparklines

---

## Task 80: Price Tracking

### Recording Price Snapshots

Record current TotalValue for all sets in a sport:

```bash
curl -X POST http://localhost:3001/api/analysis/record-price-snapshot/baseball
```

Response:
```json
{
  "ok": true,
  "recorded": 150,
  "sport": "baseball"
}
```

### Retrieving Price History

Get price history for a specific set:

```bash
curl http://localhost:3001/api/analysis/price-history/baseball/42
```

Response:
```json
[
  {
    "id": 1,
    "set_id": 42,
    "total_value": "1500.00",
    "recorded_at": "2026-05-25T10:00:00.000Z"
  },
  {
    "id": 2,
    "set_id": 42,
    "total_value": "1520.50",
    "recorded_at": "2026-05-26T10:00:00.000Z"
  }
]
```

### Supported Sports

All 24 sports are supported:
- baseball, basketball, football, soccer, hockey, mma, wrestling, racing
- miscSports, multiSport, boxing, cricket, formula1, golf, rugby, softball
- tennis, gaming, magic, pokemon, nonsports, yugioh, funko

---

## Task 81: Set Completion Tracker

### Accessing the Feature

Navigate to: **Analysis → Set Completion Tracker**

### Features

- **KPI Cards**: Shows total sets, average PriceInfo %, average CardList %, sports tracked
- **Donut Chart**: Visual representation of overall completion
- **Sortable Table**: Click column headers to sort
- **Search**: Filter by sport name
- **Progress Bars**: Color-coded completion percentages
  - 🟢 Green: ≥80% complete
  - 🟠 Orange: 50-79% complete
  - 🔴 Red: <50% complete

### Data Sources

- **PriceInfo %**: Percentage of sets with price information
- **CardList %**: Percentage of sets with card lists

---

## Task 87: Card Price History with Sparklines

### Viewing Price Trends

Navigate to: **My Cards → Individual Cards**

1. Select a sport
2. Look for the **"Trend"** column (new)
3. Each row shows a mini sparkline chart

### Sparkline Indicators

- **📈 Up**: Price is trending upward
- **📉 Down**: Price is trending downward
- **➡️ Flat**: Price is stable
- **—**: No price history available

### Recording Card Prices

To record a price change for a card:

```bash
curl -X POST http://localhost:3001/api/mycards/record-card-price/123 \
  -H "Content-Type: application/json" \
  -d '{"sport": "baseball", "price": 45.50}'
```

Response:
```json
{
  "ok": true,
  "recorded": true
}
```

### Getting Card Price History

```bash
curl "http://localhost:3001/api/mycards/card-price-history/123?sport=baseball"
```

Response:
```json
[
  {
    "id": 1,
    "card_id": 123,
    "ungraded_price": "40.00",
    "recorded_at": "2026-05-20T10:00:00.000Z"
  },
  {
    "id": 2,
    "card_id": 123,
    "ungraded_price": "42.50",
    "recorded_at": "2026-05-22T10:00:00.000Z"
  },
  {
    "id": 3,
    "card_id": 123,
    "ungraded_price": "45.50",
    "recorded_at": "2026-05-25T10:00:00.000Z"
  }
]
```

### Getting Sparkline Data

```bash
curl "http://localhost:3001/api/mycards/price-sparkline/123?sport=baseball"
```

Response:
```json
{
  "data": [40.00, 42.50, 45.50],
  "min": 40.00,
  "max": 45.50,
  "current": 45.50,
  "trend": "up"
}
```

---

## Integration Points

### Frontend Components

**PriceSparkline.jsx**
- Location: `src/components/PriceSparkline.jsx`
- Usage: `<PriceSparkline cardId={123} sport="baseball" />`
- Displays mini SVG chart with trend indicator

**IndividualCards.jsx**
- Location: `src/pages/mycards/IndividualCards.jsx`
- New "Trend" column shows sparkline for each card
- Automatically fetches price history on render

### API Endpoints

All endpoints are available at `http://localhost:3001/api/`

**Price History (Task 80)**
- `POST /analysis/record-price-snapshot/:sport`
- `GET /analysis/price-history/:sport/:setId`

**Card Price History (Task 87)**
- `POST /mycards/record-card-price/:cardId`
- `GET /mycards/card-price-history/:cardId?sport=:sport`
- `GET /mycards/price-sparkline/:cardId?sport=:sport`

---

## Database Tables

### price_history (Task 80)

```sql
SELECT * FROM price_history WHERE set_id = 42 ORDER BY recorded_at DESC LIMIT 10;
```

### card_price_history (Task 87)

```sql
SELECT * FROM card_price_history WHERE card_id = 123 ORDER BY recorded_at DESC LIMIT 10;
```

---

## Troubleshooting

### Sparkline Not Showing

1. Check browser console for errors
2. Verify sport parameter is correct
3. Ensure card has price history recorded
4. Check network tab to see API response

### No Price History Data

1. Use the API endpoint to record a price first
2. Wait for the component to fetch data
3. Check that the sport parameter matches the database

### API Errors

- **400 Bad Request**: Missing required parameters
- **404 Not Found**: Sport or card not found
- **500 Server Error**: Database connection issue

---

## Next Steps

1. **Set up automated recording**
   - Create cron job to record price snapshots daily
   - Auto-record card prices when manually updated

2. **Add charting**
   - Integrate full-size price charts to PriceTrackerPage
   - Add date range filtering

3. **Price alerts**
   - Notify users of significant price changes
   - Set target buy/sell prices

---

## Support

For issues or questions:
1. Check the implementation summary: `TASKS_80_81_87_COMPLETION_SUMMARY.md`
2. Review API endpoint documentation above
3. Check browser console for error messages
4. Verify database tables exist: `SHOW TABLES LIKE 'price%';`
