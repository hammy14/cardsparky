/**
 * eBay Listing Manager Component
 * Manages listing drafts, templates, and publishing
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../Toast'
import './ListingManager.css'

// A blank listing form. Includes trading-card-specific fields (graded/raw,
// grader, grade, cert #, and card aspects) so a correct eBay listing can be
// built without starting from an existing card.
const blankListing = () => ({
  title: '',
  description: '',
  price: 0,
  quantity: 1,
  category: '',
  condition: 'NEW',
  imageUrls: [],
  shippingCost: 0,
  shippingType: 'FLAT_RATE',
  // Trading-card fields
  graded: false,
  gradingCompany: '',
  grade: '',
  certNumber: '',
  sport: '',
  year: '',
  setName: '',
  player: '',
  cardNumber: '',
  parallel: '',
  rookie: false,
})

const ListingManager = () => {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''
  const showToast = useToast()
  const [listings, setListings] = useState([])
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [view, setView] = useState('drafts') // 'drafts', 'templates', 'create', 'edit'
  const [selectedListing, setSelectedListing] = useState(null)
  const [selectedTemplate, setSelectedTemplate] = useState(null)

  // Form state
  const [formData, setFormData] = useState(blankListing())

  const [templateForm, setTemplateForm] = useState({
    name: '',
    title: '',
    description: '',
    category: '',
    condition: 'NEW',
    shippingCost: 0,
    shippingType: 'FLAT_RATE'
  })

  // Fetch listings
  const fetchListings = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!owner) { setListings([]); return }
      const response = await fetch(`/api/ebay/listings/drafts?owner=${encodeURIComponent(owner)}`)
      if (!response.ok) throw new Error('Failed to fetch listings')
      const data = await response.json()
      setListings(data.drafts || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch templates
  const fetchTemplates = async () => {
    if (!owner) { setTemplates([]); return }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/listings/templates?owner=${encodeURIComponent(owner)}`)
      if (!response.ok) throw new Error('Failed to fetch templates')
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load data on component mount (and when view or signed-in owner changes)
  useEffect(() => {
    if (view === 'drafts') {
      fetchListings()
    } else if (view === 'templates') {
      fetchTemplates()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, owner])

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox'
        ? checked
        : (name === 'price' || name === 'quantity' || name === 'shippingCost' ? parseFloat(value) : value),
    }))
  }

  // Handle template form input changes
  const handleTemplateInputChange = (e) => {
    const { name, value } = e.target
    setTemplateForm(prev => ({
      ...prev,
      [name]: name === 'shippingCost' ? parseFloat(value) : value
    }))
  }

  // Build eBay item aspects from the trading-card fields on the form.
  const buildAspects = (f) => {
    const a = {}
    const add = (k, v) => { const s = String(v ?? '').trim(); if (s) a[k] = [s] }
    add('Sport', f.sport)
    add('Year', f.year)
    add('Player', f.player)
    add('Set', f.setName)
    add('Card Number', f.cardNumber)
    add('Parallel/Variety', f.parallel)
    a['Graded'] = [f.graded ? 'Yes' : 'No']
    if (f.graded) {
      add('Professional Grader', f.gradingCompany)
      add('Grade', f.grade)
      add('Certification Number', f.certNumber)
    }
    if (f.rookie) a['Features'] = ['Rookie']
    return a
  }

  // Create listing draft
  const handleCreateListing = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Graded slabs list as USED (collectible) on eBay regardless of the dropdown.
      const condition = formData.graded ? 'USED' : formData.condition
      const payload = { ...formData, owner, condition, aspects: buildAspects(formData) }
      const response = await fetch('/api/ebay/listings/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!response.ok) throw new Error('Failed to create listing')

      setFormData(blankListing())
      setView('drafts')
      fetchListings()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Create template
  const handleCreateTemplate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/ebay/listings/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...templateForm, owner })
      })
      if (!response.ok) throw new Error('Failed to create template')
      
      setTemplateForm({
        name: '',
        title: '',
        description: '',
        category: '',
        condition: 'NEW',
        shippingCost: 0,
        shippingType: 'FLAT_RATE'
      })
      setView('templates')
      fetchTemplates()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Publish listing
  const handlePublish = async (draftId) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/listings/drafts/${draftId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner })
      })
      if (!response.ok) {
        const d = await response.json().catch(() => ({}))
        throw new Error(d.error || 'Failed to publish listing')
      }

      showToast('Listing published to eBay', 'success')
      fetchListings()
    } catch (err) {
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Delete listing
  const handleDeleteListing = async (draftId) => {
    if (!window.confirm('Delete this listing draft?')) return
    
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/listings/drafts/${draftId}?owner=${encodeURIComponent(owner)}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete listing')
      
      fetchListings()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Delete template
  const handleDeleteTemplate = async (templateName) => {
    if (!window.confirm(`Delete template "${templateName}"?`)) return
    
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/listings/templates/${encodeURIComponent(templateName)}?owner=${encodeURIComponent(owner)}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete template')
      
      fetchTemplates()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="listing-manager">
      <div className="listing-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        <div className="header-tabs" style={{ display: 'inline-flex', background: 'var(--bg-soft, #f1f2f6)', borderRadius: 10, padding: 3, gap: 2 }}>
          <button
            className={`tab ${view === 'drafts' ? 'active' : ''}`}
            onClick={() => setView('drafts')}
          >
            Drafts
          </button>
          <button
            className={`tab ${view === 'templates' ? 'active' : ''}`}
            onClick={() => setView('templates')}
          >
            Templates
          </button>
        </div>
        <button
          className="btn btn-sm btn-primary"
          onClick={() => {
            setView('create')
            setFormData(blankListing())
          }}
        >
          + New Listing
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {view === 'drafts' && (
        <div className="listing-drafts-view">
          {loading ? (
            <div className="loading">Loading drafts...</div>
          ) : listings.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No Listing Drafts</h3>
              <p>Create a new listing to get started</p>
              <button
                className="btn btn-primary"
                onClick={() => setView('create')}
              >
                Create Listing
              </button>
            </div>
          ) : (
            <div className="drafts-grid">
              {listings.map(listing => (
                <div key={listing.draftId} className="draft-card">
                  <div className="draft-header">
                    <h3>{listing.title}</h3>
                    <span className={`status ${listing.status?.toLowerCase()}`}>
                      {listing.status}
                    </span>
                  </div>
                  <div className="draft-body">
                    <p className="description">{listing.description}</p>
                    <div className="draft-details">
                      <div className="detail">
                        <span className="label">Price:</span>
                        <span className="value">${listing.price?.toFixed(2)}</span>
                      </div>
                      <div className="detail">
                        <span className="label">Quantity:</span>
                        <span className="value">{listing.quantity}</span>
                      </div>
                      <div className="detail">
                        <span className="label">Condition:</span>
                        <span className="value">{listing.condition}</span>
                      </div>
                    </div>
                  </div>
                  <div className="draft-actions">
                    <button
                      className="btn btn-sm btn-success"
                      onClick={() => handlePublish(listing.draftId)}
                    >
                      Publish
                    </button>
                    <button
                      className="btn btn-sm btn-info"
                      onClick={() => {
                        setSelectedListing(listing)
                        setFormData({ ...blankListing(), ...listing })
                        setView('edit')
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteListing(listing.draftId)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'templates' && (
        <div className="listing-templates-view">
          <div className="templates-header">
            <h2>Listing Templates</h2>
            <button
              className="btn btn-primary"
              onClick={() => {
                setView('create-template')
                setTemplateForm({
                  name: '',
                  title: '',
                  description: '',
                  category: '',
                  condition: 'NEW',
                  shippingCost: 0,
                  shippingType: 'FLAT_RATE'
                })
              }}
            >
              + New Template
            </button>
          </div>

          {loading ? (
            <div className="loading">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>No Templates</h3>
              <p>Create a template to reuse listing configurations</p>
            </div>
          ) : (
            <div className="templates-grid">
              {templates.map(template => (
                <div key={template.name} className="template-card">
                  <div className="template-header">
                    <h3>{template.name}</h3>
                  </div>
                  <div className="template-body">
                    <div className="template-detail">
                      <span className="label">Title:</span>
                      <span className="value">{template.title}</span>
                    </div>
                    <div className="template-detail">
                      <span className="label">Category:</span>
                      <span className="value">{template.category || '-'}</span>
                    </div>
                    <div className="template-detail">
                      <span className="label">Condition:</span>
                      <span className="value">{template.condition}</span>
                    </div>
                    <div className="template-detail">
                      <span className="label">Shipping:</span>
                      <span className="value">${template.shippingCost?.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="template-actions">
                    <button
                      className="btn btn-sm btn-info"
                      onClick={() => {
                        setFormData({
                          ...blankListing(),
                          title: template.title,
                          description: template.description,
                          category: template.category,
                          condition: template.condition,
                          shippingCost: template.shippingCost,
                          shippingType: template.shippingType,
                        })
                        setView('create')
                      }}
                    >
                      Use Template
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteTemplate(template.name)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'create' && (
        <div className="listing-form-view">
          <h2>Create New Listing</h2>
          <form onSubmit={handleCreateListing} className="listing-form">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                placeholder="Listing title"
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Detailed description"
                rows="6"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Price *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label>Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                  min="1"
                />
              </div>

              <div className="form-group">
                <label>Condition</label>
                <select
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                >
                  <option value="NEW">New</option>
                  <option value="USED">Used</option>
                  <option value="REFURBISHED">Refurbished</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category</label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  placeholder="e.g., Sports Cards"
                />
              </div>

              <div className="form-group">
                <label>Shipping Cost</label>
                <input
                  type="number"
                  name="shippingCost"
                  value={formData.shippingCost}
                  onChange={handleInputChange}
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label>Shipping Type</label>
                <select
                  name="shippingType"
                  value={formData.shippingType}
                  onChange={handleInputChange}
                >
                  <option value="FLAT_RATE">Flat Rate</option>
                  <option value="CALCULATED">Calculated</option>
                  <option value="FREE">Free</option>
                </select>
              </div>
            </div>

            <fieldset className="form-section" style={{ border: '1px solid var(--border, #e3e6ef)', borderRadius: 8, padding: '0.75rem 1rem', margin: '0.5rem 0' }}>
              <legend style={{ padding: '0 0.4rem', fontWeight: 600 }}>Trading Card Details</legend>

              <div className="form-row">
                <div className="form-group">
                  <label>Sport / Game</label>
                  <input type="text" name="sport" value={formData.sport} onChange={handleInputChange} placeholder="e.g., Baseball" />
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <input type="text" name="year" value={formData.year} onChange={handleInputChange} placeholder="e.g., 2021" />
                </div>
                <div className="form-group">
                  <label>Set</label>
                  <input type="text" name="setName" value={formData.setName} onChange={handleInputChange} placeholder="e.g., Topps Chrome" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Player / Character</label>
                  <input type="text" name="player" value={formData.player} onChange={handleInputChange} placeholder="e.g., Mike Trout" />
                </div>
                <div className="form-group">
                  <label>Card Number</label>
                  <input type="text" name="cardNumber" value={formData.cardNumber} onChange={handleInputChange} placeholder="e.g., 27" />
                </div>
                <div className="form-group">
                  <label>Parallel / Variety</label>
                  <input type="text" name="parallel" value={formData.parallel} onChange={handleInputChange} placeholder="e.g., Refractor" />
                </div>
              </div>

              <div className="form-row" style={{ alignItems: 'center' }}>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input type="checkbox" id="graded" name="graded" checked={formData.graded} onChange={handleInputChange} />
                  <label htmlFor="graded" style={{ margin: 0 }}>Graded (slab)</label>
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input type="checkbox" id="rookie" name="rookie" checked={formData.rookie} onChange={handleInputChange} />
                  <label htmlFor="rookie" style={{ margin: 0 }}>Rookie card</label>
                </div>
              </div>

              {formData.graded && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Grading Company</label>
                    <select name="gradingCompany" value={formData.gradingCompany} onChange={handleInputChange}>
                      <option value="">Select grader</option>
                      <option value="PSA">PSA</option>
                      <option value="BGS">BGS (Beckett)</option>
                      <option value="SGC">SGC</option>
                      <option value="CGC">CGC</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Grade</label>
                    <input type="text" name="grade" value={formData.grade} onChange={handleInputChange} placeholder="e.g., 10" />
                  </div>
                  <div className="form-group">
                    <label>Certification #</label>
                    <input type="text" name="certNumber" value={formData.certNumber} onChange={handleInputChange} placeholder="Cert number" />
                  </div>
                </div>
              )}
              <p className="muted" style={{ fontSize: '0.78rem', color: 'var(--text-muted, #6b7280)', margin: '0.3rem 0 0' }}>
                These feed the eBay item aspects (graded slabs list as "Used/Collectible"). Leave blank for a plain listing.
              </p>
            </fieldset>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Draft'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setView('drafts')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'create-template' && (
        <div className="listing-form-view">
          <h2>Create New Template</h2>
          <form onSubmit={handleCreateTemplate} className="listing-form">
            <div className="form-group">
              <label>Template Name *</label>
              <input
                type="text"
                name="name"
                value={templateForm.name}
                onChange={handleTemplateInputChange}
                required
                placeholder="e.g., Standard Card Listing"
              />
            </div>

            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                name="title"
                value={templateForm.title}
                onChange={handleTemplateInputChange}
                required
                placeholder="Template title"
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={templateForm.description}
                onChange={handleTemplateInputChange}
                placeholder="Template description"
                rows="4"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category</label>
                <input
                  type="text"
                  name="category"
                  value={templateForm.category}
                  onChange={handleTemplateInputChange}
                  placeholder="e.g., Sports Cards"
                />
              </div>

              <div className="form-group">
                <label>Condition</label>
                <select
                  name="condition"
                  value={templateForm.condition}
                  onChange={handleTemplateInputChange}
                >
                  <option value="NEW">New</option>
                  <option value="USED">Used</option>
                  <option value="REFURBISHED">Refurbished</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Shipping Cost</label>
                <input
                  type="number"
                  name="shippingCost"
                  value={templateForm.shippingCost}
                  onChange={handleTemplateInputChange}
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label>Shipping Type</label>
                <select
                  name="shippingType"
                  value={templateForm.shippingType}
                  onChange={handleTemplateInputChange}
                >
                  <option value="FLAT_RATE">Flat Rate</option>
                  <option value="CALCULATED">Calculated</option>
                  <option value="FREE">Free</option>
                </select>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Template'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setView('templates')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default ListingManager
