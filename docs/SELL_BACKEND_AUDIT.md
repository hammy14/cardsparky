# Unmounted Sell Backend — Audit & Build-Readiness Map

**Task:** #2359 (project #109, Phase 1) · **Owner:** Eric · **Status:** Reference for project #110

## Summary

The C2C marketplace backend exists as **substantial but entirely dormant code**:
9 route files (~88 endpoints) and their service classes are written, but **none are
mounted** in `server.js` and **none of their ~40 database tables exist** in any live
DB. This is scaffolding to finish, not live code — safe to build on, but nothing
works until it is mounted and the schema is created.

Verdict: **build-ready as a starting point.** The endpoint shapes and service logic
give project #110 a head start, but every module needs (1) table migrations, (2)
mounting under `requireAuth` with owner scoping, and (3) wiring to real Stripe/EasyPost.

## Route files (all unmounted)

| Route file | Endpoints | Purpose |
|---|---:|---|
| `checkout.js` | 12 | Orders, payments, refunds, confirmation, tracking, order stats |
| `shoppingCart.js` | 10 | Cart CRUD, group-by-seller, totals, seller lookup, shipping rates |
| `shipping.js` | 11 | Carriers, rates, labels (buy/void/download), tracking, batches |
| `sellerVerification.js` | 8 | Multi-step seller KYC/verification workflow + audit |
| `sellerBadges.js` | 9 | Badge award/revoke/history (New/Verified/Gold Star/Certified) |
| `sellerFeedback.js` | 9 | Buyer feedback/reviews, responses, flags, analytics, templates |
| `sellerFilter.js` | 10 | Verified/top-rated filtering, buyer preferences, exclusions |
| `sellerMetrics.js` | 8 | Seller performance metrics, history, trends, comparisons |
| `featuredSellers.js` | 11 | Featured-seller tiers, applications, analytics, payments |
| **Total** | **~88** | |

## Service layer & integrations

- **`paymentService.js`** — order/payment/refund/confirmation persistence with
  `stripe_payment_id` / `stripe_charge_id` / `stripe_refund_id` columns, but **does
  not import the Stripe SDK** and never charges a card. It expects Stripe IDs to be
  passed in from a payment layer that was never built. → #110 task **2372**.
- **`shippingService.js`** — **real EasyPost integration** (`api.easypost.com/v2`)
  for rates, label purchase, and tracking. Needs `EASYPOST_API_KEY` (not set). →
  #110 task **2374**.
- **`internationalShippingService.js`** — customs/international support. → #110 task **2376**.
- **`shoppingCartService.js`** — MySQL-backed cart grouped by seller. → #110 task **2370**.
- **Seller services** (verification/badge/feedback/filter/metrics/featured) — logic
  present, tableless. → #110 tasks **2379** (ecosystem) and **2378** (onboarding).

## Database tables — referenced vs. existing

**~40 tables are referenced; 0 exist.** A live scan across all `tex7275_*` databases
found only eBay tables (`ebay_orders`, `ebay_order_fulfillments`,
`ebay_order_operations_log`). The marketplace tables below must all be created:

- **Orders/payments:** `orders`, `order_items`, `order_confirmations`,
  `order_tracking`, `shipping_addresses`, `payments`, `payment_retries`, `refunds`
- **Cart:** `shopping_carts`, `cart_items`, `cart_sessions`, `cart_data`
- **Shipping:** `shipping_carriers`, `shipping_rates`, `shipping_labels`,
  `shipment_tracking`, `label_batches`, `label_batch_items`, `seller_shipping_rates`
- **Sellers:** `sellers`, `seller_verification`, `seller_verification_step`,
  `seller_verification_audit`, `seller_badges`, `seller_badge_requirements`,
  `seller_badge_history`, `seller_metrics`, `seller_metrics_history`,
  `seller_performance_trends`, `seller_category_performance`,
  `seller_filter_preferences`, `seller_filter_history`
- **Featured:** `featured_sellers`, `featured_seller_tiers`,
  `featured_seller_requirements`, `featured_seller_history`,
  `featured_seller_analytics`, `featured_seller_payments`

> Note: `tex7275_ProjectTracker` has unrelated `shipping_rates` / `shipping_providers`
> / `seller_performance` tables used by the tracker — do **not** reuse those; the
> marketplace schema belongs in `tex7275_Auth`.

## Gaps & risks to carry into #110

1. **Schema is 100% greenfield** — budget real time for ~40 idempotent migrations
   with FKs, indexes, and owner scoping. This is the true Phase-1 cost, not the routes.
2. **No authorization** — routes take `:userId`/`:sellerId` as path params with no
   `requireAuth` or ownership check. Every mounted route must enforce that the caller
   owns the resource (same class of issue as the unauthenticated `plan-requests`
   endpoint). **Do not mount as-is.**
3. **No payment engine** — `paymentService` is a data layer only; real charging +
   Connect payouts are net-new (#110 task 2372 / 2378).
4. **Secrets missing** — `STRIPE_*` and `EASYPOST_API_KEY` are unset.
5. **Frontend disconnect** — cart is localStorage-only; checkout totals are hardcoded;
   `ShippingLabelGenerator` has a Vite env bug and no order context (fixed in #109 task 2360).
6. **Scope discipline** — featured-seller payments and some analytics endpoints are
   beyond a v1 marketplace; defer rather than mount everything.

## Recommended mount order (for #110)

1. `shopping_carts`/`cart_items`/`sellers` + mount `shoppingCart.js` (task 2370)
2. `orders`/`order_items`/`payments`/`refunds` + Stripe engine (tasks 2371, 2372)
3. Shipping tables + EasyPost + mount `shipping.js` (task 2374)
4. Seller onboarding (Connect/KYC) then the seller ecosystem tables/routes (2378, 2379)
5. Disputes/refunds workflow (2380); featured-seller + advanced analytics last/deferred

---
*Generated for Project Tracker task #2359. Endpoint counts and table lists derived
from a static scan of the unmounted route/service files and a live DB table scan.*
