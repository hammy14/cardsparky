import { useState } from 'react'
import { useAuth, TIERS, TIER_META, TIER_LIMITS, tierRank } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { API } from '../config/api'
import { track } from '../utils/track'
import '../styles/premium.css'

// Marketing-friendly feature bullets per tier (each tier includes the ones below it)
const TIER_FEATURES = {
  explorer: [
    'Full Learn Hub',
    `${TIER_LIMITS.explorer.lookupsPerDay} card price lookups / day`,
    `Store up to ${TIER_LIMITS.explorer.maxCards} cards`,
    'Community & wishlist',
  ],
  collector: [
    'Everything in Explorer',
    `Store up to ${TIER_LIMITS.collector.maxCards.toLocaleString()} cards`,
    'Cost basis & ROI tracking',
    'Portfolio (P&L, top movers)',
    'Price alerts',
  ],
  premier: [
    'Everything in Collector',
    'Research & trend tools',
    'Advanced search',
    'Buy & sell with other collectors',
    `${TIER_LIMITS.premier.lookupsPerDay.toLocaleString()} lookups / day`,
  ],
  elite: [
    'Everything in Premier',
    'eBay selling & shipping',
    'Advanced analytics',
    'Bulk tools & API access',
    'Unlimited lookups & storage',
  ],
}

export default function PremiumPage() {
  const { currentUser } = useAuth()
  const showToast = useToast()
  const [requesting, setRequesting] = useState(null)
  const [billing, setBilling] = useState('monthly') // 'monthly' | 'annual' (task #2478)

  const isAdmin = currentUser?.role === 'admin'
  const currentPlan = isAdmin ? 'elite' : (currentUser?.plan || 'explorer')
  const currentRank = tierRank(currentPlan)

  async function requestPlan(plan) {
    setRequesting(plan)
    try {
      const res = await fetch(`${API.AUTH}/plan-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id,
          email: currentUser?.email,
          owner: currentUser?.owner,
          requestedPlan: plan,
          billingCadence: billing,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Request failed')
      track('plan_request', { requested_plan: plan, billing_cadence: billing })
      showToast(data.message || 'Request received — an admin will review it shortly.', 'success')
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
    } finally {
      setRequesting(null)
    }
  }

  return (
    <div className="premium-page">
      <div className="premium-header">
        <h1>👑 Plans & Upgrades</h1>
        <p>
          {isAdmin
            ? 'You have full admin access to every feature.'
            : <>You're on the <strong>{TIER_META[currentPlan]?.label}</strong> plan. Upgrade any time to unlock more.</>}
        </p>
        <div className="premium-billing-toggle" role="group" aria-label="Billing cadence">
          <button
            className={`premium-billing-opt${billing === 'monthly' ? ' active' : ''}`}
            onClick={() => setBilling('monthly')}
          >Monthly</button>
          <button
            className={`premium-billing-opt${billing === 'annual' ? ' active' : ''}`}
            onClick={() => setBilling('annual')}
          >Annual <span className="premium-billing-save">2 months free</span></button>
        </div>
      </div>

      <div className="premium-plans-grid">
        {TIERS.map(tier => {
          const meta = TIER_META[tier]
          const isCurrent = tier === currentPlan
          const rank = tierRank(tier)
          const isUpgrade = rank > currentRank
          const isDowngrade = rank < currentRank
          return (
            <div key={tier} className={`premium-plan-card${isCurrent ? ' current' : ''}${tier === 'premier' ? ' featured' : ''}`}>
              <div className="premium-plan-head">
                <h3>{meta.label}</h3>
                <div className="premium-plan-price">
                  {meta.price === 0 ? 'Free'
                    : billing === 'annual'
                      ? <>${meta.priceAnnual}<span>/yr</span></>
                      : <>${meta.price}<span>/mo</span></>}
                </div>
                <p className="premium-plan-blurb">{meta.blurb}</p>
              </div>
              <ul className="premium-plan-features">
                {TIER_FEATURES[tier].map((f, i) => <li key={i}>✅ {f}</li>)}
              </ul>
              <div className="premium-plan-action">
                {isCurrent ? (
                  <button className="btn-current" disabled>✓ Current Plan</button>
                ) : isAdmin ? (
                  <button className="btn-current" disabled>Included</button>
                ) : (
                  <button
                    className={isUpgrade ? 'btn-upgrade' : 'btn-downgrade'}
                    disabled={requesting === tier}
                    onClick={() => requestPlan(tier)}
                  >
                    {requesting === tier ? 'Requesting…' : isUpgrade ? `Upgrade to ${meta.label}` : `Switch to ${meta.label}`}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <p className="premium-note">
        Payments aren't wired up yet — requesting a plan sends a note to the team and we'll switch you over.
      </p>
    </div>
  )
}
