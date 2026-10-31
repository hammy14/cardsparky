# Integration Guide: Tasks 1197-1330

## Quick Start Integration

### 1. Database Setup

Run migrations in order:

```bash
# Task 1197 - Shipping
mysql -u root -p cardsparky < migrations/task_1197_shipping.sql

# Task 1329 - Search
mysql -u root -p cardsparky < migrations/task_1329_search.sql

# Task 1330 - Wishlist
mysql -u root -p cardsparky < migrations/task_1330_wishlist.sql
```

### 2. Environment Variables

Add to `.env`:

```env
# Shipping (Task 1197)
EASYPOST_API_KEY=your_easypost_api_key
WAREHOUSE_ADDRESS=123 Main St
WAREHOUSE_CITY=New York
WAREHOUSE_STATE=NY
WAREHOUSE_ZIP=10001

# Search (Task 1329)
SEARCH_RESULTS_PER_PAGE=20
SEARCH_CACHE_TTL=3600

# Wishlist (Task 1330)
PRICE_CHECK_INTERVAL=3600
ALERT_NOTIFICATION_BATCH_SIZE=100
```

### 3. Server Integration

In `server.js`, add route initialization:

```javascript
import shippingRoutes, { initializeShippingRoutes } from './routes/shipping.js';
import searchRoutes, { initializeSearchRoutes } from './routes/search.js';
import wishlistRoutes, { initializeWishlistRoutes } from './routes/wishlist.js';

// Initialize services
initializeShippingRoutes(dbConfig);
initializeSearchRoutes(dbConfig);
initializeWishlistRoutes(dbConfig);

// Mount routes
app.use('/api/shipping', shippingRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/wishlist', wishlistRoutes);
```

### 4. Component Integration

In your main app or pages:

```javascript
import ShippingLabelGenerator from './components/ShippingLabelGenerator';
import AdvancedSearch from './components/AdvancedSearch';
import Wishlist from './components/Wishlist';
import PriceAlerts from './components/PriceAlerts';

// In your page/component
<ShippingLabelGenerator orderId={orderId} orderData={orderData} />
<AdvancedSearch onSearch={handleSearch} />
<Wishlist userId={userId} />
<PriceAlerts userId={userId} />
```

---

## API Endpoint Reference

### Shipping API (Task 1197)

```
GET    /api/shipping/carriers
GET    /api/shipping/rates?fromZip=10001&toZip=90210&weightOz=4
POST   /api/shipping/labels
GET    /api/shipping/labels/:labelId
GET    /api/shipping/labels/:labelId/download
POST   /api/shipping/labels/:labelId/void
GET    /api/shipping/tracking/:labelId
POST   /api/shipping/batches
GET    /api/shipping/batches/:batchId
```

### Search API (Task 1329)

```
POST   /api/search/advanced
GET    /api/search/suggestions?query=pokemon
POST   /api/search/save
GET    /api/search/saved
DELETE /api/search/saved/:searchId
POST   /api/search/saved/:searchId/favorite
POST   /api/search/presets
GET    /api/search/presets
DELETE /api/search/presets/:presetId
GET    /api/search/facets?query=pokemon
GET    /api/search/analytics
```

### Wishlist API (Task 1330)

```
POST   /api/wishlist
GET    /api/wishlist?userId=1
GET    /api/wishlist/:wishlistId
POST   /api/wishlist/:wishlistId/items
DELETE /api/wishlist/items/:itemId
PUT    /api/wishlist/items/:itemId
POST   /api/price-alerts
GET    /api/price-alerts?userId=1
PUT    /api/price-alerts/:alertId
DELETE /api/price-alerts/:alertId
GET    /api/price-alerts/notifications?userId=1
GET    /api/price-alerts/preferences?userId=1
PUT    /api/price-alerts/preferences
GET    /api/price-alerts/history/:cardId
```

---

## Component Props Reference

### ShippingLabelGenerator

```javascript
<ShippingLabelGenerator
  orderId={123}
  orderData={{
    shippingAddress: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      address: '123 Main St',
      city: 'New York',
      state: 'NY',
      zip_code: '10001',
      country: 'US'
    }
  }}
/>
```

### AdvancedSearch

```javascript
<AdvancedSearch
  onSearch={(results) => {
    console.log('Search results:', results);
  }}
/>
```

### Wishlist

```javascript
<Wishlist userId={123} />
```

### PriceAlerts

```javascript
<PriceAlerts userId={123} />
```

---

## Data Flow Examples

### Shipping Label Generation Flow

```
1. User selects carrier → GET /api/shipping/carriers
2. System calculates rates → GET /api/shipping/rates
3. User selects rate → POST /api/shipping/labels
4. Label generated via EasyPost API
5. Label saved to database
6. User downloads PDF → GET /api/shipping/labels/:labelId/download
7. Tracking updates → GET /api/shipping/tracking/:labelId
```

### Search Flow

```
1. User types query → GET /api/search/suggestions
2. Suggestions displayed
3. User applies filters → POST /api/search/advanced
4. Results returned with facets
5. User can save search → POST /api/search/save
6. Search saved to database
```

### Wishlist & Price Alert Flow

```
1. User creates wishlist → POST /api/wishlist
2. User adds items → POST /api/wishlist/:wishlistId/items
3. User sets target price
4. User creates price alert → POST /api/price-alerts
5. System monitors prices
6. Price drops → Alert triggered
7. Notification sent to user
8. User views notification → GET /api/price-alerts/notifications
```

---

## Error Handling

All endpoints return standard error responses:

```javascript
// Success (2xx)
{
  "data": {...},
  "message": "Operation successful"
}

// Client Error (4xx)
{
  "error": "Description of what went wrong",
  "code": "ERROR_CODE"
}

// Server Error (5xx)
{
  "error": "Internal server error",
  "code": "INTERNAL_ERROR"
}
```

---

## Performance Tips

### Shipping
- Cache carrier list (rarely changes)
- Batch label generation for bulk orders
- Implement rate limiting for API calls

### Search
- Use database indexes on search columns
- Implement pagination (default 20 items)
- Cache popular searches
- Limit facet results

### Wishlist
- Batch price checks (run hourly)
- Cache price history
- Implement notification queuing
- Use database indexes on user_id

---

## Security Considerations

1. **API Keys:**
   - Store EASYPOST_API_KEY in environment variables
   - Never commit keys to repository
   - Rotate keys regularly

2. **User Data:**
   - Validate all user inputs
   - Sanitize search queries
   - Verify user ownership of wishlists

3. **Rate Limiting:**
   - Implement rate limiting on search API
   - Limit batch operations
   - Throttle price check updates

4. **Authentication:**
   - Verify user ID in requests
   - Use JWT tokens for API access
   - Implement CORS properly

---

## Monitoring & Logging

### Key Metrics to Track

1. **Shipping:**
   - Label generation success rate
   - Average label generation time
   - Carrier API response times

2. **Search:**
   - Average search response time
   - Popular search terms
   - Search result click-through rate

3. **Wishlist:**
   - Number of wishlists created
   - Average items per wishlist
   - Alert trigger frequency
   - Notification delivery rate

### Logging Points

```javascript
// Shipping
logger.info('Label generated', { orderId, carrier, trackingNumber });
logger.error('Label generation failed', { orderId, error });

// Search
logger.info('Search performed', { query, resultCount, duration });
logger.warn('Search took too long', { query, duration });

// Wishlist
logger.info('Price alert triggered', { alertId, oldPrice, newPrice });
logger.error('Notification failed', { alertId, error });
```

---

## Testing Checklist

### Unit Tests
- [ ] Shipping rate calculation
- [ ] Search filter logic
- [ ] Price alert triggering
- [ ] Component rendering

### Integration Tests
- [ ] Shipping label creation
- [ ] Search with filters
- [ ] Wishlist CRUD operations
- [ ] Price alert notifications

### E2E Tests
- [ ] Complete shipping workflow
- [ ] Search and save workflow
- [ ] Wishlist management workflow
- [ ] Price alert workflow

---

## Troubleshooting

### Shipping Issues
- **Labels not generating:** Check EASYPOST_API_KEY
- **Rates not showing:** Verify warehouse address in env
- **Tracking not updating:** Check EasyPost webhook configuration

### Search Issues
- **No results:** Check database indexes
- **Slow searches:** Implement pagination
- **Suggestions not showing:** Verify search_suggestions table populated

### Wishlist Issues
- **Alerts not triggering:** Check price_history updates
- **Notifications not sent:** Verify alert_preferences
- **Items not saving:** Check database constraints

---

## Next Steps

1. Run database migrations
2. Configure environment variables
3. Initialize services in server.js
4. Mount API routes
5. Import components in pages
6. Test all endpoints
7. Deploy to production
8. Monitor performance

---

## Support & Documentation

For detailed documentation, see:
- `/PHASE_1_TASKS_1197_1330_COMPLETION.md` - Complete feature overview
- Individual service files for API documentation
- Component files for prop documentation

</content>
</invoke>