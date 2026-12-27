/**
 * eBay Pricing & Promotion Manager Component
 * Manages price rules, promotions, and pricing strategies
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import './PricingManager.css'

const PricingManager = () => {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''
  const [priceRules, setPriceRules] = useState([])
  const [promotions, setPromotions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [view, setView] = useState('rules') // 'rules', 'promotions', 'create-rule', 'create-promo'

  // Price rule form state
  const [ruleForm, setRuleForm] = useState({
    name: '',
    type: 'PERCENTAGE',
    value: 0,
    minPrice: 0,
    maxPrice: 999999.99,
    active: true
  })

  // Promotion form state
  const [promoForm, setPromoForm] = useState({
    name: '',
    type: 'PERCENTAGE_OFF',
    discount: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    active: true
  })

  // Fetch price rules
  const fetchPriceRules = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!owner) { setPriceRules([]); return }
      const response = await fetch(`/api/ebay/pricing/rules?owner=${encodeURIComponent(owner)}`)
      if (!response.ok) throw new Error('Failed to fetch price rules')
      const data = await response.json()
      setPriceRules(data.rules || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch promotions
  const fetchPromotions = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!owner) { setPromotions([]); return }
      const response = await fetch(`/api/ebay/pricing/promotions?owner=${encodeURIComponent(owner)}`)
      if (!response.ok) throw new Error('Failed to fetch promotions')
      const data = await response.json()
      setPromotions(data.promotions || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load data on component mount
  useEffect(() => {
    if (view === 'rules' || view === 'create-rule') {
      fetchPriceRules()
    } else if (view === 'promotions' || view === 'create-promo') {
      fetchPromotions()
    }
  }, [view])

  // Handle price rule form changes
  const handleRuleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setRuleForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (name === 'value' || name === 'minPrice' || name === 'maxPrice' ? parseFloat(value) : value)
    }))
  }

  // Handle promotion form changes
  const handlePromoInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setPromoForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (name === 'discount' ? parseFloat(value) : value)
    }))
  }

  // Create price rule
  const handleCreateRule = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/ebay/pricing/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...ruleForm, owner })
      })
      if (!response.ok) throw new Error('Failed to create price rule')

      setRuleForm({
        name: '',
        type: 'PERCENTAGE',
        value: 0,
        minPrice: 0,
        maxPrice: 999999.99,
        active: true
      })
      setView('rules')
      fetchPriceRules()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Create promotion
  const handleCreatePromo = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/ebay/pricing/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...promoForm, owner })
      })
      if (!response.ok) throw new Error('Failed to create promotion')

      setPromoForm({
        name: '',
        type: 'PERCENTAGE_OFF',
        discount: 0,
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        active: true
      })
      setView('promotions')
      fetchPromotions()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Delete price rule
  const handleDeleteRule = async (ruleName) => {
    if (!window.confirm(`Delete rule "${ruleName}"?`)) return

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/pricing/rules/${encodeURIComponent(ruleName)}?owner=${encodeURIComponent(owner)}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete price rule')

      fetchPriceRules()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Delete promotion
  const handleDeletePromo = async (promoName) => {
    if (!window.confirm(`Delete promotion "${promoName}"?`)) return

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/pricing/promotions/${encodeURIComponent(promoName)}?owner=${encodeURIComponent(owner)}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete promotion')

      fetchPromotions()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pricing-manager">
      <div className="pricing-header" style={{ marginBottom: '0.9rem' }}>
        <div className="header-tabs" style={{ display: 'inline-flex', background: 'var(--bg-soft, #f1f2f6)', borderRadius: 10, padding: 3, gap: 2 }}>
          <button
            className={`tab ${view === 'rules' || view === 'create-rule' ? 'active' : ''}`}
            onClick={() => setView('rules')}
          >
            Price Rules
          </button>
          <button
            className={`tab ${view === 'promotions' || view === 'create-promo' ? 'active' : ''}`}
            onClick={() => setView('promotions')}
          >
            Promotions
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {(view === 'rules' || view === 'create-rule') && (
        <div className="pricing-rules-view">
          <div className="section-header" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                setView('create-rule')
                setRuleForm({
                  name: '',
                  type: 'PERCENTAGE',
                  value: 0,
                  minPrice: 0,
                  maxPrice: 999999.99,
                  active: true
                })
              }}
            >
              + New Rule
            </button>
          </div>

          {view === 'rules' && (
            <>
              {loading ? (
                <div className="loading">Loading price rules...</div>
              ) : priceRules.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">💰</div>
                  <h3>No Price Rules</h3>
                  <p>Create a price rule to automatically adjust prices</p>
                </div>
              ) : (
                <div className="rules-grid">
                  {priceRules.map(rule => (
                    <div key={rule.name} className="rule-card">
                      <div className="rule-header">
                        <h3>{rule.name}</h3>
                        <span className={`status ${rule.active ? 'active' : 'inactive'}`}>
                          {rule.active ? '✓ Active' : '✗ Inactive'}
                        </span>
                      </div>
                      <div className="rule-body">
                        <div className="rule-detail">
                          <span className="label">Type:</span>
                          <span className="value">{rule.type}</span>
                        </div>
                        <div className="rule-detail">
                          <span className="label">Value:</span>
                          <span className="value">
                            {rule.type === 'PERCENTAGE' ? `${rule.value}%` : `$${rule.value?.toFixed(2)}`}
                          </span>
                        </div>
                        <div className="rule-detail">
                          <span className="label">Price Range:</span>
                          <span className="value">
                            ${rule.minPrice?.toFixed(2)} - ${rule.maxPrice?.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div className="rule-actions">
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeleteRule(rule.name)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {view === 'create-rule' && (
            <div className="pricing-form-view">
              <h2>Create New Price Rule</h2>
              <form onSubmit={handleCreateRule} className="pricing-form">
                <div className="form-group">
                  <label>Rule Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={ruleForm.name}
                    onChange={handleRuleInputChange}
                    required
                    placeholder="e.g., Summer Sale 20%"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Rule Type *</label>
                    <select
                      name="type"
                      value={ruleForm.type}
                      onChange={handleRuleInputChange}
                      required
                    >
                      <option value="PERCENTAGE">Percentage</option>
                      <option value="FIXED">Fixed Amount</option>
                      <option value="TIERED">Tiered</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Value *</label>
                    <input
                      type="number"
                      name="value"
                      value={ruleForm.value}
                      onChange={handleRuleInputChange}
                      required
                      step="0.01"
                      placeholder={ruleForm.type === 'PERCENTAGE' ? 'e.g., 20' : 'e.g., 5.00'}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Minimum Price</label>
                    <input
                      type="number"
                      name="minPrice"
                      value={ruleForm.minPrice}
                      onChange={handleRuleInputChange}
                      min="0"
                      step="0.01"
                    />
                  </div>

                  <div className="form-group">
                    <label>Maximum Price</label>
                    <input
                      type="number"
                      name="maxPrice"
                      value={ruleForm.maxPrice}
                      onChange={handleRuleInputChange}
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>

                <div className="form-group checkbox">
                  <input
                    type="checkbox"
                    name="active"
                    id="rule-active"
                    checked={ruleForm.active}
                    onChange={handleRuleInputChange}
                  />
                  <label htmlFor="rule-active">Active</label>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Creating...' : 'Create Rule'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setView('rules')}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {(view === 'promotions' || view === 'create-promo') && (
        <div className="pricing-promotions-view">
          <div className="section-header" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                setView('create-promo')
                setPromoForm({
                  name: '',
                  type: 'PERCENTAGE_OFF',
                  discount: 0,
                  startDate: new Date().toISOString().split('T')[0],
                  endDate: '',
                  active: true
                })
              }}
            >
              + New Promotion
            </button>
          </div>

          {view === 'promotions' && (
            <>
              {loading ? (
                <div className="loading">Loading promotions...</div>
              ) : promotions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🎉</div>
                  <h3>No Promotions</h3>
                  <p>Create a promotion to boost sales</p>
                </div>
              ) : (
                <div className="promotions-grid">
                  {promotions.map(promo => {
                    const now = new Date()
                    const startDate = new Date(promo.startDate)
                    const endDate = new Date(promo.endDate)
                    let promoStatus = 'upcoming'
                    if (now >= startDate && now <= endDate) promoStatus = 'active'
                    if (now > endDate) promoStatus = 'expired'

                    return (
                      <div key={promo.name} className="promo-card">
                        <div className="promo-header">
                          <h3>{promo.name}</h3>
                          <span className={`status ${promoStatus}`}>
                            {promoStatus.toUpperCase()}
                          </span>
                        </div>
                        <div className="promo-body">
                          <div className="promo-detail">
                            <span className="label">Type:</span>
                            <span className="value">{promo.type}</span>
                          </div>
                          <div className="promo-detail">
                            <span className="label">Discount:</span>
                            <span className="value">
                              {promo.type === 'PERCENTAGE_OFF' ? `${promo.discount}%` : `$${promo.discount?.toFixed(2)}`}
                            </span>
                          </div>
                          <div className="promo-detail">
                            <span className="label">Start:</span>
                            <span className="value">
                              {new Date(promo.startDate).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="promo-detail">
                            <span className="label">End:</span>
                            <span className="value">
                              {new Date(promo.endDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="promo-actions">
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeletePromo(promo.name)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {view === 'create-promo' && (
            <div className="pricing-form-view">
              <h2>Create New Promotion</h2>
              <form onSubmit={handleCreatePromo} className="pricing-form">
                <div className="form-group">
                  <label>Promotion Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={promoForm.name}
                    onChange={handlePromoInputChange}
                    required
                    placeholder="e.g., Summer Sale"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Promotion Type *</label>
                    <select
                      name="type"
                      value={promoForm.type}
                      onChange={handlePromoInputChange}
                      required
                    >
                      <option value="PERCENTAGE_OFF">Percentage Off</option>
                      <option value="FIXED_PRICE">Fixed Price</option>
                      <option value="BUY_ONE_GET_ONE">Buy One Get One</option>
                      <option value="VOLUME_DISCOUNT">Volume Discount</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Discount Value *</label>
                    <input
                      type="number"
                      name="discount"
                      value={promoForm.discount}
                      onChange={handlePromoInputChange}
                      required
                      step="0.01"
                      placeholder={promoForm.type === 'PERCENTAGE_OFF' ? 'e.g., 20' : 'e.g., 9.99'}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input
                      type="date"
                      name="startDate"
                      value={promoForm.startDate}
                      onChange={handlePromoInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>End Date *</label>
                    <input
                      type="date"
                      name="endDate"
                      value={promoForm.endDate}
                      onChange={handlePromoInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-group checkbox">
                  <input
                    type="checkbox"
                    name="active"
                    id="promo-active"
                    checked={promoForm.active}
                    onChange={handlePromoInputChange}
                  />
                  <label htmlFor="promo-active">Active</label>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Creating...' : 'Create Promotion'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setView('promotions')}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default PricingManager
