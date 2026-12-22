# Payment Processor Decision — CardSparky Subscription Tiers

**Task:** #2341 (project #107, Phase 10) · **Decision owner:** Eric · **Status:** Recommendation

## Context

CardSparky plans to charge recurring monthly subscriptions for three paid tiers
(Collector $5.99, Premier $12.99, Elite $27.99; Explorer is free). Today the
Premium page only runs a **manual** plan-request flow (`POST /api/auth/plan-request`)
with no payment collection. The backend is Node/Express on a GoDaddy VPS with a
MySQL Auth DB that stores each user's `plan`.

The decision hinges on one axis more than fees: **who is the merchant of record (MoR)**
— i.e., who is legally responsible for registering, collecting, and remitting sales
tax/VAT across US states and internationally. For a small/solo operator, that
compliance burden is the biggest hidden cost, not the percentage fee.

## Options compared

| Processor | Fee (SaaS subscriptions) | Merchant of record? | Tax handling | Node fit |
|---|---|---|---|---|
| **Paddle** | Flat 5% + $0.50, no intl surcharge | **Yes** | Files & remits global sales tax/VAT for you | Hosted checkout + webhooks |
| Lemon Squeezy | 5% + $0.50, +0.5% subs, +1.5% intl cards | Yes | Same MoR model | Good DX — **but shutting down** |
| Stripe (Billing + Tax) | ~2.9% + $0.30, +0.7% Billing, +~0.5% Tax (~4.1–4.7% domestic, ~7% foreign card) | **No** | Stripe Tax *calculates* tax; **you** register & remit | Best-in-class SDK/docs |
| GoDaddy Payments | ~2.3% + $0.30 | No | None for SaaS | Built for GoDaddy storefront/POS, not custom subscription APIs |

Fee notes: Paddle and Lemon Squeezy share a 5% + 50¢ headline rate as merchants of
record, but Lemon Squeezy layers on extra surcharges (subscriptions, international
cards, PayPal), per published fee breakdowns ([idealogic](https://idealogic.io/blog/paddle-vs-lemon-squeezy),
[quasa](https://quasa.io/stories/paddle-or-lemon-squeezy-for-saas-the-same-base-fee-hides-a-wider-gap)).
Stripe's effective SaaS cost lands near 4.7% domestic once Billing (0.7%) and Tax
are added on top of the 2.9% + 30¢ base ([comecero](https://comecero.com/blog/stripe-fees),
[flexprice](https://flexprice.io/blog/stripe-pricing-breakdown-2026)). *Content
rephrased for compliance with licensing restrictions; verify current rates on each
provider's own pricing page before signing up.*

## Recommendation: **Paddle**

Use **Paddle** as the launch processor.

**Why:**
1. **It removes tax compliance entirely.** As merchant of record, Paddle registers,
   collects, and remits sales tax/VAT everywhere CardSparky sells. For a solo
   operator this avoids registering in ~45 US states plus international VAT regimes,
   and avoids the accountant/filing overhead. That is worth far more than the fee gap.
2. **The fee is simple and flat** (5% + $0.50, no international surcharge), so margins
   are predictable at CardSparky's price points.
3. **It integrates cleanly with the existing Express backend** via hosted checkout +
   signed webhooks — set the user's `plan` on a `subscription.activated` event, downgrade
   on cancel. No PCI scope on our servers.
4. **Lemon Squeezy — the other MoR option — is being wound down** following its Stripe
   acquisition, so it is not a viable choice for a new integration
   ([rework](https://resources.rework.com/tools/billing-revenue/paddle-vs-lemon-squeezy),
   [beancount](https://beancount.io/blog/2026/11/22/paddle-vs-lemon-squeezy-vs-gumroad-merchant-of-record-guide)).

**Explicitly not recommended:**
- **GoDaddy Payments** — despite CardSparky being on GoDaddy hosting, GoDaddy Payments
  targets GoDaddy's own Online Store / Websites + Marketing / POS products. It has no
  first-class subscription-billing API for a custom Node app and no MoR tax handling.
  Wrong tool for programmatic recurring SaaS billing.

## Future path: Stripe

Revisit **Stripe Billing + Stripe Tax** once volume is high enough that the ~0.5–1%
fee savings outweighs taking on tax registration/remittance liability yourself. Stripe
has the best Node SDK and docs, but it is **not** a merchant of record — Stripe Tax only
*calculates* tax; CardSparky would be legally responsible for remitting it. Keep plan
state in the same `plan` column so a later Paddle → Stripe migration only swaps the
checkout + webhook layer.

## Integration plan (Paddle)

1. **Create Paddle account**; define Collector/Premier/Elite as Paddle products with
   monthly recurring prices. Map each Paddle price ID to the internal tier key.
2. **Enforce `TIER_LIMITS` server-side first** (dependency from the Premium findings doc):
   per-day lookup counter and max-cards cap keyed on `owner`, plus a `requireTier()` gate
   on premium endpoints. Without this there is nothing to sell.
3. **Frontend:** replace the manual "Upgrade" buttons on `PremiumPage` with Paddle
   Checkout (overlay), passing the user's `owner`/`email` and the selected price ID.
4. **Backend:** add `POST /api/billing/webhook` to receive Paddle events; verify the
   Paddle signature; on `subscription.activated`/`updated` set `plan`, on
   `canceled`/`past_due` downgrade to `explorer`. Log via `logActivity`.
5. **Self-service management:** link users to Paddle's hosted customer portal to
   update card / cancel.
6. **Keep** the existing `plan_requests` manual flow as an admin fallback; **add auth**
   to `GET /api/auth/plan-requests` (currently unauthenticated).
7. **Test in Paddle sandbox** end-to-end (checkout → webhook → plan sync → feature gate)
   before go-live.

## Dependencies & risks

- Tier-limit enforcement must land before billing, or paid tiers have no value.
- Confirm Paddle approves the account/category (digital SaaS — straightforward).
- Verify current Paddle fees and sandbox webhook signature flow at build time.

---
*Generated for Project Tracker task #2341. Sources accessed via web search; rates
change — confirm on each provider's official pricing page before implementation.*
