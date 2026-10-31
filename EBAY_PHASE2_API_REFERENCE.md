# eBay Phase 2 API Reference Guide

## Quick Start

All endpoints are prefixed with `/api/ebay/`

### Base URL
```
http://localhost:3003/api/ebay/
```

---

## Inventory Management Endpoints

### Get All Inventory Items
```
GET /inventory
Query Parameters:
  - limit: number (default: 100)
  - offset: number (default: 0)

Response:
{
  "success": true,
  "items": [...],
  "total": 0
}
```

### Get Inventory Item by SKU
```
GET /inventory/:sku

Response:
{
  "success": true,
  "item": {...}
}
```

### Create Inventory Item
```
POST /inventory
Body:
{
  "sku": "SKU-001",
  "title": "Product Title",
  "description": "Product Description",
  "quantity": 10,
  "condition": "NEW",
  "category": "Sports Cards",
  "price": 29.99,
  "imageUrls": ["url1", "url2"],
  "aspects": {}
}

Response:
{
  "success": true,
  "sku": "SKU-001",
  "message": "Inventory item created successfully"
}
```

### Update Inventory Item
```
PUT /inventory/:sku
Body: (any fields to update)
{
  "title": "Updated Title",
  "price": 34.99
}

Response:
{
  "success": true,
  "sku": "SKU-001",
  "message": "Inventory item updated successfully"
}
```

### Update Inventory Quantity
```
PATCH /inventory/:sku/quantity
Body:
{
  "quantity": 15
}

Response:
{
  "success": true,
  "sku": "SKU-001",
  "quantity": 15,
  "message": "Inventory quantity updated successfully"
}
```

### Delete Inventory Item
```
DELETE /inventory/:sku

Response:
{
  "success": true,
  "sku": "SKU-001",
  "message": "Inventory item deleted successfully"
}
```

### Bulk Create Inventory Items
```
POST /inventory/bulk/create
Body:
{
  "items": [
    {
      "sku": "SKU-001",
      "title": "Product 1",
      "description": "Desc 1",
      "quantity": 10
    },
    {
      "sku": "SKU-002",
      "title": "Product 2",
      "description": "Desc 2",
      "quantity": 20
    }
  ]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

### Bulk Update Inventory Quantities
```
POST /inventory/bulk/update-quantities
Body:
{
  "updates": [
    {"sku": "SKU-001", "quantity": 15},
    {"sku": "SKU-002", "quantity": 25}
  ]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

### Sync Inventory to eBay
```
POST /inventory/sync
Body:
{
  "inventory": [
    {
      "sku": "SKU-001",
      "title": "Product 1",
      "quantity": 10
    }
  ]
}

Response:
{
  "created": ["SKU-001"],
  "updated": [],
  "deleted": [],
  "errors": [],
  "startTime": "2026-05-25T...",
  "endTime": "2026-05-25T..."
}
```

### Get Inventory Statistics
```
GET /inventory/stats

Response:
{
  "totalItems": 100,
  "totalQuantity": 1500,
  "itemsByCondition": {
    "NEW": 80,
    "USED": 20
  },
  "lowStockItems": [
    {"sku": "SKU-001", "quantity": 2}
  ]
}
```

---

## Listing Management Endpoints

### Create Listing Template
```
POST /listings/templates
Body:
{
  "name": "Standard Card Listing",
  "title": "Vintage Baseball Card",
  "description": "High quality vintage card",
  "category": "Sports Cards",
  "condition": "NEW",
  "shippingCost": 5.00,
  "shippingType": "FLAT_RATE",
  "returnPolicy": {},
  "paymentMethods": ["CREDIT_CARD", "PAYPAL"]
}

Response:
{
  "success": true,
  "template": {...}
}
```

### List All Templates
```
GET /listings/templates

Response:
{
  "success": true,
  "templates": [...]
}
```

### Get Template by Name
```
GET /listings/templates/:name

Response:
{
  "success": true,
  "template": {...}
}
```

### Delete Template
```
DELETE /listings/templates/:name

Response:
{
  "success": true
}
```

### Create Listing Draft
```
POST /listings/drafts
Body:
{
  "title": "Vintage Baseball Card",
  "description": "High quality vintage card",
  "price": 49.99,
  "quantity": 1,
  "category": "Sports Cards",
  "condition": "NEW",
  "imageUrls": ["url1"],
  "shippingCost": 5.00,
  "shippingType": "FLAT_RATE"
}

Response:
{
  "success": true,
  "draftId": "draft-123",
  "result": {...}
}
```

### Get Listing Draft
```
GET /listings/drafts/:draftId

Response:
{
  "success": true,
  "draft": {...}
}
```

### Update Listing Draft
```
PUT /listings/drafts/:draftId
Body: (any fields to update)
{
  "price": 59.99,
  "quantity": 2
}

Response:
{
  "success": true,
  "draftId": "draft-123"
}
```

### Publish Listing Draft
```
POST /listings/drafts/:draftId/publish

Response:
{
  "success": true,
  "draftId": "draft-123",
  "itemId": "item-456"
}
```

### Delete Listing Draft
```
DELETE /listings/drafts/:draftId

Response:
{
  "success": true,
  "draftId": "draft-123"
}
```

### Create Listing from Template
```
POST /listings/from-template
Body:
{
  "templateName": "Standard Card Listing",
  "overrides": {
    "title": "Specific Card Title",
    "price": 49.99
  }
}

Response:
{
  "success": true,
  "draftId": "draft-123"
}
```

### Create Listing with Variations
```
POST /listings/with-variations
Body:
{
  "baseData": {
    "title": "Baseball Card Set",
    "description": "Complete set",
    "category": "Sports Cards"
  },
  "variations": [
    {
      "sku": "VAR-001",
      "title": "Card 1",
      "price": 9.99,
      "quantity": 5
    },
    {
      "sku": "VAR-002",
      "title": "Card 2",
      "price": 14.99,
      "quantity": 3
    }
  ]
}

Response:
{
  "success": true,
  "draftId": "draft-123"
}
```

### Bulk Create Listings
```
POST /listings/bulk/create
Body:
{
  "listings": [
    {
      "title": "Card 1",
      "price": 9.99,
      "quantity": 5
    },
    {
      "title": "Card 2",
      "price": 14.99,
      "quantity": 3
    }
  ]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

### Bulk Publish Drafts
```
POST /listings/bulk/publish
Body:
{
  "draftIds": ["draft-123", "draft-456"]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

---

## Order Management Endpoints

### Get All Orders
```
GET /orders
Query Parameters:
  - limit: number (default: 100)
  - offset: number (default: 0)

Response:
{
  "success": true,
  "orders": [...],
  "total": 0,
  "pageSize": 100,
  "offset": 0
}
```

### Get Order by ID
```
GET /orders/:orderId

Response:
{
  "success": true,
  "order": {...}
}
```

### Get Order Status
```
GET /orders/:orderId/status

Response:
{
  "success": true,
  "orderId": "order-123",
  "status": "COMPLETED",
  "fulfillmentStatus": "FULFILLED",
  "paymentStatus": "PAID",
  "createdAt": "2026-05-25T...",
  "lastModified": "2026-05-25T..."
}
```

### Create Shipping Fulfillment
```
POST /orders/:orderId/fulfillment
Body:
{
  "trackingNumber": "1Z999AA10123456784",
  "carrier": "UPS",
  "shippedDate": "2026-05-25T...",
  "estimatedDeliveryDate": "2026-05-30T...",
  "lineItems": [...]
}

Response:
{
  "success": true,
  "orderId": "order-123",
  "fulfillmentId": "fulfillment-456"
}
```

### Get Order Fulfillments
```
GET /orders/:orderId/fulfillments

Response:
{
  "success": true,
  "orderId": "order-123",
  "fulfillments": [...]
}
```

### Get Orders by Status
```
GET /orders/by-status/:status
Path Parameters:
  - status: ACTIVE | COMPLETED | CANCELLED | ALL

Response:
{
  "success": true,
  "status": "COMPLETED",
  "orders": [...],
  "total": 50
}
```

### Get Orders by Date Range
```
GET /orders/date-range
Query Parameters:
  - startDate: ISO date string (required)
  - endDate: ISO date string (required)

Response:
{
  "success": true,
  "startDate": "2026-05-01T...",
  "endDate": "2026-05-31T...",
  "orders": [...],
  "total": 25
}
```

### Get Order Summary
```
GET /orders/:orderId/summary

Response:
{
  "success": true,
  "orderId": "order-123",
  "summary": {
    "status": "COMPLETED",
    "buyer": {...},
    "total": 99.99,
    "currency": "USD",
    "lineItems": 3,
    "fulfillments": 1,
    "createdAt": "2026-05-25T...",
    "lastModified": "2026-05-25T..."
  }
}
```

### Bulk Create Fulfillments
```
POST /orders/bulk/fulfillment
Body:
{
  "fulfillments": [
    {
      "orderId": "order-123",
      "trackingNumber": "1Z999AA10123456784",
      "carrier": "UPS"
    },
    {
      "orderId": "order-456",
      "trackingNumber": "1Z999AA10123456785",
      "carrier": "FedEx"
    }
  ]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

### Get Order Statistics
```
GET /orders/stats/:days
Path Parameters:
  - days: number (e.g., 30 for last 30 days)

Response:
{
  "period": "30 days",
  "totalOrders": 150,
  "totalRevenue": 14999.50,
  "averageOrderValue": 99.99,
  "ordersByStatus": {
    "COMPLETED": 140,
    "ACTIVE": 10
  },
  "ordersByBuyer": {...}
}
```

---

## Pricing & Promotion Endpoints

### Create Price Rule
```
POST /pricing/rules
Body:
{
  "name": "Summer Sale 20%",
  "type": "PERCENTAGE",
  "value": 20,
  "minPrice": 10.00,
  "maxPrice": 100.00,
  "conditions": {},
  "active": true
}

Response:
{
  "success": true,
  "rule": {...}
}
```

### List Price Rules
```
GET /pricing/rules

Response:
{
  "success": true,
  "rules": [...]
}
```

### Get Price Rule
```
GET /pricing/rules/:name

Response:
{
  "success": true,
  "rule": {...}
}
```

### Delete Price Rule
```
DELETE /pricing/rules/:name

Response:
{
  "success": true
}
```

### Apply Price Rule
```
POST /pricing/apply-rule
Body:
{
  "basePrice": 49.99,
  "ruleName": "Summer Sale 20%"
}

Response:
{
  "success": true,
  "basePrice": 49.99,
  "newPrice": 39.99
}
```

### Create Promotion
```
POST /pricing/promotions
Body:
{
  "name": "Buy 2 Get 1 Free",
  "type": "BUY_ONE_GET_ONE",
  "discount": 50,
  "startDate": "2026-05-25T...",
  "endDate": "2026-06-25T...",
  "applicableItems": ["SKU-001", "SKU-002"],
  "conditions": {}
}

Response:
{
  "success": true,
  "template": {...}
}
```

### List Promotions
```
GET /pricing/promotions

Response:
{
  "success": true,
  "promotions": [...]
}
```

### Get Promotion
```
GET /pricing/promotions/:name

Response:
{
  "success": true,
  "promotion": {...}
}
```

### Delete Promotion
```
DELETE /pricing/promotions/:name

Response:
{
  "success": true
}
```

### Calculate Promotional Price
```
POST /pricing/calculate-promotional-price
Body:
{
  "basePrice": 49.99,
  "templateName": "Buy 2 Get 1 Free",
  "quantity": 3
}

Response:
{
  "success": true,
  "basePrice": 49.99,
  "promotionalPrice": 33.33
}
```

### Bulk Update Prices
```
POST /pricing/bulk-update
Body:
{
  "updates": [
    {
      "sku": "SKU-001",
      "basePrice": 49.99,
      "newPrice": 39.99,
      "priceRule": "Summer Sale 20%"
    },
    {
      "sku": "SKU-002",
      "basePrice": 29.99,
      "newPrice": 24.99,
      "promotion": "Buy 2 Get 1 Free",
      "quantity": 2
    }
  ]
}

Response:
{
  "successful": [...],
  "failed": [...],
  "total": 2
}
```

### Get Price History
```
GET /pricing/history/:sku
Query Parameters:
  - limit: number (default: 10)

Response:
{
  "success": true,
  "sku": "SKU-001",
  "history": [
    {
      "oldPrice": 49.99,
      "newPrice": 39.99,
      "timestamp": "2026-05-25T...",
      "change": "-20.00%"
    }
  ]
}
```

### Get Price Statistics
```
GET /pricing/stats/:sku

Response:
{
  "sku": "SKU-001",
  "currentPrice": 39.99,
  "minPrice": 29.99,
  "maxPrice": 49.99,
  "averagePrice": "39.99",
  "totalChanges": 5,
  "averageChange": "-5.00%",
  "history": [...]
}
```

### Track Promotion Performance
```
POST /pricing/track-promotion
Body:
{
  "templateName": "Summer Sale 20%",
  "metrics": {
    "impressions": 1000,
    "clicks": 150,
    "conversions": 45,
    "revenue": 1799.55,
    "itemsSold": 45
  }
}

Response:
{
  "templateName": "Summer Sale 20%",
  "type": "PERCENTAGE_OFF",
  "metrics": {
    "impressions": 1000,
    "clicks": 150,
    "conversions": 45,
    "revenue": 1799.55,
    "itemsSold": 45,
    "ctr": "15.00%",
    "conversionRate": "30.00%",
    "averageRevenuePerItem": "39.99"
  },
  "calculatedAt": "2026-05-25T..."
}
```

---

## Error Handling

All endpoints return errors in the following format:

```json
{
  "error": "Error message describing what went wrong"
}
```

HTTP Status Codes:
- `200` - Success
- `400` - Bad Request (missing or invalid parameters)
- `500` - Server Error

---

## Testing with cURL

### Example: Create Inventory Item
```bash
curl -X POST http://localhost:3003/api/ebay/inventory \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "TEST-001",
    "title": "Test Product",
    "description": "Test Description",
    "quantity": 10,
    "price": 29.99
  }'
```

### Example: Get Inventory Statistics
```bash
curl http://localhost:3003/api/ebay/inventory/stats
```

### Example: Create Price Rule
```bash
curl -X POST http://localhost:3003/api/ebay/pricing/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Rule",
    "type": "PERCENTAGE",
    "value": 10
  }'
```

---

## Notes

- All timestamps are in ISO 8601 format
- All prices are in USD (can be extended for other currencies)
- SKU values must be unique within the inventory
- Bulk operations return both successful and failed items
- All operations are logged for audit purposes
- Services support multi-user scenarios via userId parameter

---

**Last Updated**: May 25, 2026  
**API Version**: 1.0  
**Status**: Production Ready
