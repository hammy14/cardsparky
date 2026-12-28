import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import { API } from '../../config/api'
import { track } from '../../utils/track'
import PriceSearchButton from '../../components/AddCards/PriceSearchButton'
import PostPriceModal from '../../components/AddCards/PostPriceModal'
import AddCardWizard from '../../components/AddCards/AddCardWizard'
import DuplicateWarningModal from '../../components/AddCards/DuplicateWarningModal'
import { validateForm, validateField, hasErrors } from '../../utils/cardFormValidation'
import { debounceAsync } from '../../utils/debounce'
import { CARD_FIELDS, ALL_SPORTS, CARD_TYPES, SPORTS_CARDPRO } from '../../constants/cardFields'
import { exportTemplateWithSamples, exportEmptyTemplate } from '../../utils/csvTemplateExporter'
import { checkForDuplicates, formatDuplicateResult } from '../../utils/duplicateDetection'
import { fcur } from './_shared/formatters'

const SPORTS = ALL_SPORTS
const TYPES  = CARD_TYPES
const DRAFT_KEY = 'cs_add_card_draft'

const EMPTY = {
  [CARD_FIELDS.SPORT]: '',
  [CARD_FIELDS.YEAR]: new Date().getFullYear().toString(),
  [CARD_FIELDS.CARD_SET]: '',
  [CARD_FIELDS.NAME]: '',
  [CARD_FIELDS.NUMBER]: '',
  [CARD_FIELDS.TYPE]: '',
  [CARD_FIELDS.ROOKIE_CARD]: '0',
  [CARD_FIELDS.SERIAL_NUMBERED]: '0',
  [CARD_FIELDS.QTY]: '1',
  [CARD_FIELDS.UNGRADED_PRICE]: '',
  [CARD_FIELDS.COST]: '0',
  [CARD_FIELDS.SERIAL_NUMBER]: '',
  [CARD_FIELDS.PRODUCT_TYPE]: '',
  [CARD_FIELDS.PURCHASE_NAME]: '',
  [CARD_FIELDS.IMAGE_URL]: '',
  [CARD_FIELDS.GRADING_COMPANY]: '',
  [CARD_FIELDS.GRADE]: '',
  [CARD_FIELDS.SPORTSCARDSPRO_ID]: '',
  [CARD_FIELDS.PRICECHARTING_ID]: '',
  catalog_card_id: '',
  set_id: ''
}

function loadDraft() {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT_KEY)) } }
  catch { return EMPTY }
}

// Fields kept after a successful add so sequential entry from the same set is fast
const KEEP_FIELDS = ['Sport', 'Year', 'Card', 'Name', 'Number', 'Type', 'ProductType', 'PurchaseName', 'Cost']
function nextFormAfterAdd(prev) {
  const base = { ...EMPTY }
  for (const k of KEEP_FIELDS) base[k] = prev[k] ?? ''
  return base
}

function Autocomplete({ value, suggestions = [], onChange, placeholder, style }) {
  const [open, setOpen] = useState(false)
  const [localValue, setLocalValue] = useState(value)
  const inputRef = useRef(null)
  const prevValueRef = useRef(value)

  // Only sync when value prop changes from outside (e.g., form reset)
  // Don't sync on every render - only when the prop actually changes
  useEffect(() => { 
    if (value !== prevValueRef.current) {
      setLocalValue(value)
      prevValueRef.current = value
    }
  }, [value])

  const handleChange = (e) => {
    const newValue = e.target.value
    setLocalValue(newValue)
    prevValueRef.current = newValue
    onChange(newValue)
    setOpen(true)
  }

  const handleSelect = (s) => {
    setLocalValue(s)
    prevValueRef.current = s
    onChange(s)
    setOpen(false)
  }

  return (
    <div style={{ position: 'relative' }}>
      <input
        ref={inputRef}
        className="opp-search"
        style={{ width: '100%', ...style }}
        placeholder={placeholder}
        value={localValue}
        onChange={handleChange}
        onFocus={() => suggestions.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && suggestions.length > 0 && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 4, boxShadow: 'var(--shadow-lg)', zIndex: 50, maxHeight: 200, overflowY: 'auto' }}>
          {suggestions.map(s => (
            <button key={s} onMouseDown={() => handleSelect(s)}
              style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.4rem 0.75rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text)' }}
              onMouseEnter={e => e.target.style.background = 'var(--gray-50)'}
              onMouseLeave={e => e.target.style.background = 'none'}
            >{s}</button>
          ))}
        </div>
      )}
    </div>
  )
}

function RecentCards({ owner, refresh, onEdit }) {
  const [cards, setCards] = useState([])
  const showToast = useToast()

  const load = useCallback(() => {
    if (!owner) return
    fetch(`${API.MYCARDS}/recent?owner=${encodeURIComponent(owner)}&limit=8`)
      .then(r => r.json()).then(setCards).catch(() => {})
  }, [owner, refresh])

  useEffect(() => { load() }, [load])

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete "${name}"?`)) return
    await fetch(`${API.MYCARDS}/card/${id}?owner=${encodeURIComponent(owner)}`, { method: 'DELETE' })
    showToast('Card deleted', 'info')
    load()
  }

  if (!cards.length) return null

  return (
    <div className="opp-section" style={{ marginTop: '1.5rem' }}>
      <div className="opp-header"><h3>🕐 Recently Added</h3></div>
      <div className="home-card-list">
        {cards.map(c => (
          <div key={c.ID} className="home-list-item">
            <div className="home-list-main">
              <span className="home-list-title">{c.Name} — {c.Card}</span>
              <span className="home-list-sub">{c.Sport} · {c.Year}{c.Number ? ` #${c.Number}` : ''}{c.Type ? ` · ${c.Type}` : ''}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--green)', fontWeight: 500 }}>{fcur(c.UngradedPrice)}</span>
              <button className="icon-btn" onClick={() => onEdit(c)} title="Edit" aria-label={`Edit ${c.Name}`}>✏️</button>
              <button className="icon-btn" onClick={() => handleDelete(c.ID, c.Name)} title="Delete" aria-label={`Delete ${c.Name}`}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AddCards() {
  const { currentUser } = useAuth()
  const showToast = useToast()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const [form, setForm] = useState(loadDraft)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [quickAdd, setQuickAdd] = useState(false)
  const [copies, setCopies] = useState(1)
  const [refreshRecent, setRefreshRecent] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [mode, setMode] = useState('single')
  const [wizardOpen, setWizardOpen] = useState(false) // guided wizard (#2070)
  const [bulkRows, setBulkRows] = useState([{ ...EMPTY }])
  const [nameSuggestions, setNameSuggestions] = useState([])
  const [numberSuggestions, setNumberSuggestions] = useState([])
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, isRunning: false })
  const [showPostPriceModal, setShowPostPriceModal] = useState(false)
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false)
  const [duplicateCheckResult, setDuplicateCheckResult] = useState(null)
  const [pendingSubmission, setPendingSubmission] = useState(null)
  const [bulkRowPriceApplying, setBulkRowPriceApplying] = useState(null)
  const [showBulkRowPriceSearch, setShowBulkRowPriceSearch] = useState(null)
  // #2747 catalog picker
  const [catQ, setCatQ] = useState('')
  const [catResults, setCatResults] = useState([])
  const [catLoading, setCatLoading] = useState(false)
  const catTimer = useRef(null)
  const nameTimer = useRef(null)
  const numberTimer = useRef(null)
  const draftTimer = useRef(null)

  // Search the sport's Cards catalog (#2747). Falls back silently when the
  // sport isn't catalogued (endpoint returns []).
  function searchCatalog(q) {
    clearTimeout(catTimer.current)
    if (!form.Sport || q.trim().length < 2) { setCatResults([]); return }
    setCatLoading(true)
    catTimer.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ sport: form.Sport, q: q.trim() })
        const r = await fetch(`${API.MYCARDS}/catalog-search?${params}`)
        setCatResults(r.ok ? await r.json() : [])
      } catch { setCatResults([]) } finally { setCatLoading(false) }
    }, 250)
  }
  function pickCatalogCard(c) {
    setForm(f => ({
      ...f,
      Card: c.SetName || f.Card,
      Year: c.Year || f.Year,
      Name: c.Name || f.Name,
      Number: c.Number || '',
      Type: c.Variation || c.CardType || f.Type,
      catalog_card_id: String(c.catalog_card_id),
      set_id: c.set_id != null ? String(c.set_id) : '',
      ...(c.loose_price != null ? { UngradedPrice: String(c.loose_price) } : {}),
    }))
    setCatResults([]); setCatQ('')
  }
  function clearCatalogLink() {
    setForm(f => ({ ...f, catalog_card_id: '', set_id: '' }))
  }

  function fetchNameSuggestions(q) {
    clearTimeout(nameTimer.current)
    if (q.length < 2) { setNameSuggestions([]); return }
    nameTimer.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ owner, q, sport: form.Sport })
        const res = await fetch(`${API.MYCARDS}/suggest?${params}`)
        setNameSuggestions(await res.json())
      } catch {}
    }, 300)
  }

  function fetchNumberSuggestions(q) {
    clearTimeout(numberTimer.current)
    if (!form.Sport || !form.Card) return
    numberTimer.current = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ owner, sport: form.Sport, card: form.Card })
        const res = await fetch(`${API.MYCARDS}/numbersuggest?${params}`)
        setNumberSuggestions(await res.json())
      } catch {}
    }, 300)
  }

  // Auto-save draft (debounced 500ms to avoid per-keystroke lag).
  // Skip while editing an existing card so we don't clobber the draft.
  useEffect(() => {
    if (editingId) return
    clearTimeout(draftTimer.current)
    draftTimer.current = setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    }, 500)
    return () => clearTimeout(draftTimer.current)
  }, [form, editingId])

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
    if (errors[field]) setErrors(e => ({ ...e, [field]: null }))
  }

  function validate(f = form) {
    const errors = validateForm(f)
    setErrors(errors)
    if (hasErrors(errors)) {
      const order = ['Sport', 'Year', 'Card', 'Name', 'Qty', 'SerielNumbered', 'SerialNumber']
      const first = order.find(k => errors[k])
      if (first) setTimeout(() => document.getElementById(`field-${first}`)?.focus(), 0)
      return false
    }
    return true
  }

  async function submitCard(data) {
    const isEditing = !!editingId
    const url = isEditing ? `${API.MYCARDS}/card/${editingId}` : `${API.MYCARDS}/add`
    const res = await fetch(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        owner,
        SerialNumber: Number(data.SerialNumber) || 0,
        SerielNumbered: Number(data.SerielNumbered) || 0,
        UngradedPrice: Number(data.UngradedPrice) || 0,
        Cost: Number(data.Cost) || 0,
        Qty: Number(data.Qty) || 1,
        Type: data.Type || '',
        Number: data.Number || '',
        ProductType: data.ProductType || '',
        PurchaseName: data.PurchaseName || '',
        ImageUrl: data.ImageUrl || '',
        GradingCompany: data.GradingCompany || '',
        Grade: data.Grade || '',
        sportscardspro_id: data.sportscardspro_id || '',
        pricecharting_id: data.pricecharting_id || '',
        catalog_card_id: data.catalog_card_id || '',
        set_id: data.set_id || '',
      })
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error)
    if (!isEditing) track('add_to_collection', { sport: data.Sport || null, set: data.Card || null })
    return json
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    
    // Check for duplicates
    try {
      const duplicateResult = await checkForDuplicates(form, owner, editingId)
      const formatted = formatDuplicateResult(duplicateResult)
      
      if (formatted.hasDuplicates) {
        // Show duplicate warning modal
        setDuplicateCheckResult(formatted.exactMatches.concat(formatted.similarCards))
        setShowDuplicateWarning(true)
        setPendingSubmission({ type: 'single', data: form })
        return
      }
    } catch (error) {
      console.error('Error checking duplicates:', error)
      // Continue with submission if duplicate check fails
    }
    
    // Proceed with submission
    performSubmit(form)
  }

  async function performSubmit(formData) {
    const wasEditing = !!editingId
    const n = wasEditing ? 1 : Math.max(1, Math.min(100, Number(copies) || 1))
    setSubmitting(true)
    try {
      let added = 0
      for (let i = 0; i < n; i++) {
        await submitCard(formData)
        added++
      }
      const label = wasEditing
        ? `✅ Updated: ${formData.Name} — ${formData.Card}`
        : `✅ Added ${added} ${added === 1 ? 'card' : 'cards'}: ${formData.Name} — ${formData.Card}`
      showToast(label, 'success')
      setRefreshRecent(r => r + 1)
      setEditingId(null)
      // Keep frequently-reused fields (Sport, Year, Card, Name, Number, Type, Product Type, Purchase Name)
      setForm(f => nextFormAfterAdd(f))
      setCopies(1)
      localStorage.removeItem(DRAFT_KEY)
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
    } finally {
      setSubmitting(false)
      setShowDuplicateWarning(false)
      setPendingSubmission(null)
    }
  }

  async function handleBulkSubmit() {
    const valid = bulkRows.filter(r => r.Sport && r.Year && r.Card && r.Name)
    if (!valid.length) { showToast('No valid rows to submit', 'error'); return }
    
    setSubmitting(true)
    setBulkProgress({ current: 0, total: valid.length, isRunning: true })
    
    let count = 0
    for (let i = 0; i < valid.length; i++) {
      try { 
        await submitCard(valid[i])
        count++
      } catch (err) {
        console.error('Bulk import error:', err)
      }
      setBulkProgress({ current: i + 1, total: valid.length, isRunning: true })
    }
    
    showToast(`✅ Added ${count}/${valid.length} cards`, 'success')
    setRefreshRecent(r => r + 1)
    setBulkRows([{ ...EMPTY }])
    setBulkProgress({ current: 0, total: 0, isRunning: false })
    setSubmitting(false)
  }

  function handleEdit(card) {
    setEditingId(card.ID)
    setMode('single')
    setForm({
      Sport: card.Sport ?? '', Year: card.Year ?? '', Card: card.Card ?? '',
      Name: card.Name ?? '', Number: card.Number ?? '', Type: card.Type ?? '',
      RookieCard: card.RookieCard ?? '0', SerielNumbered: card.SerielNumbered ?? '',
      Qty: card.Qty ?? '1', UngradedPrice: card.UngradedPrice ?? '',
      Cost: card.Cost ?? '', SerialNumber: card.SerialNumber ?? '', ProductType: card.ProductType ?? '', PurchaseName: card.PurchaseName ?? '',
      ImageUrl: card.ImageUrl ?? '', GradingCompany: card.GradingCompany ?? '', Grade: card.Grade ?? '',
      sportscardspro_id: card.sportscardspro_id ?? '', pricecharting_id: card.pricecharting_id ?? ''
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Prefill the form from the most recently added card (without entering edit mode)
  async function handleDuplicateLast() {
    try {
      const res = await fetch(`${API.MYCARDS}/recent?owner=${encodeURIComponent(owner)}&limit=1`)
      const cards = await res.json()
      if (!cards?.length) { showToast('No recent card to duplicate', 'info'); return }
      const c = cards[0]
      setEditingId(null)
      setMode('single')
      setForm({
        Sport: c.Sport ?? '', Year: c.Year ?? '', Card: c.Card ?? '',
        Name: c.Name ?? '', Number: c.Number ?? '', Type: c.Type ?? '',
        RookieCard: c.RookieCard ?? '0', SerielNumbered: c.SerielNumbered ?? '',
        Qty: c.Qty ?? '1', UngradedPrice: c.UngradedPrice ?? '',
        Cost: c.Cost ?? '', SerialNumber: '', ProductType: c.ProductType ?? '', PurchaseName: c.PurchaseName ?? '',
        ImageUrl: c.ImageUrl ?? '', GradingCompany: c.GradingCompany ?? '', Grade: c.Grade ?? '',
        sportscardspro_id: c.sportscardspro_id ?? '', pricecharting_id: c.pricecharting_id ?? ''
      })
      showToast(`Duplicated: ${c.Name} — ${c.Card}`, 'info')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      showToast('Could not load last card', 'error')
    }
  }

  // Ctrl/Cmd+Enter submits the single-add form
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && mode === 'single' && !submitting) {
        e.preventDefault()
        document.getElementById('add-card-form')?.requestSubmit()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mode, submitting])

  const inputStyle = useCallback((field) => ({
    width: '100%', padding: '0.5rem 0.75rem',
    border: `1px solid ${errors[field] ? 'var(--red)' : 'var(--gray-200)'}`,
    borderRadius: 'var(--radius)', fontSize: '0.9rem',
    background: 'var(--card)', color: 'var(--text)'
  }), [errors])

  const Field = useCallback(({ label, field, required, children }) => (
    <div>
      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: errors[field] ? 'var(--red)' : 'var(--text-muted)', marginBottom: '0.25rem' }}>
        {label}{required && ' *'}
      </label>
      {children}
      {errors[field] && <span style={{ fontSize: '0.75rem', color: 'var(--red)' }}>{errors[field]}</span>}
    </div>
  ), [errors])

  const SectionHeader = useCallback(({ title, cols = '1 / -1' }) => (
    <div style={{ gridColumn: cols, borderBottom: '2px solid var(--blue)', paddingBottom: '0.2rem', marginTop: '0.1rem' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--blue)' }}>{title}</span>
    </div>
  ), [])

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div className="opp-section">
        <div className="opp-header" style={{ position: 'sticky', top: 0, zIndex: 20, background: 'var(--card)' }}>
          <h3>{editingId ? '✏️ Edit Card' : '➕ Add a Card'}</h3>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {/* Mode switch — determines the whole panel, kept first */}
            <div className="toggle-group">
              <button className={`toggle-btn ${mode === 'single' ? 'toggle-active' : ''}`} onClick={() => setMode('single')}>Single</button>
              <button className={`toggle-btn ${mode === 'bulk' ? 'toggle-active' : ''}`} onClick={() => setMode('bulk')}>Bulk</button>
            </div>

            {/* Secondary tools group */}
            {mode === 'single' && !editingId && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', paddingLeft: '0.75rem', borderLeft: '1px solid var(--border)' }}>
                <button type="button" className="btn-cancel" onClick={() => setWizardOpen(true)} style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }} title="Guided step-by-step add with set autocomplete from the catalog">🪄 Wizard</button>
                <button
                  type="button"
                  onClick={handleDuplicateLast}
                  className="btn-cancel"
                  style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                  title="Prefill the form from your most recently added card"
                >
                  ⧉ Duplicate Last
                </button>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', cursor: 'pointer', userSelect: 'none' }} title="Automatically create card after selecting price">
                  <input 
                    type="checkbox" 
                    checked={quickAdd} 
                    onChange={e => setQuickAdd(e.target.checked)}
                    style={{ width: '14px', height: '14px', cursor: 'pointer', margin: '0' }}
                  />
                  <span style={{ fontWeight: '500', color: 'var(--text-muted)' }}>Quick-add</span>
                </label>
              </div>
            )}

            {/* Primary action group: quantity + price search + add */}
            {mode === 'single' && !editingId && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', paddingLeft: '0.75rem', borderLeft: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} title="How many copies (separate rows) to create">
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>Qty rows</label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <button type="button" onClick={() => setCopies(c => Math.max(1, Number(c) - 1))} disabled={submitting}
                    style={{ padding: '0.35rem 0.6rem', border: 'none', background: 'var(--card)', color: 'var(--text)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }} aria-label="Decrease quantity">−</button>
                  <input type="number" min="1" max="100" value={copies}
                    onChange={e => setCopies(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                    disabled={submitting}
                    style={{ width: 48, textAlign: 'center', border: 'none', borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)', padding: '0.35rem 0.25rem', background: 'var(--card)', color: 'var(--text)' }}
                    aria-label="Number of copies to create" />
                  <button type="button" onClick={() => setCopies(c => Math.min(100, Number(c) + 1))} disabled={submitting}
                    style={{ padding: '0.35rem 0.6rem', border: 'none', background: 'var(--card)', color: 'var(--text)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }} aria-label="Increase quantity">+</button>
                </div>
              </div>
              <PriceSearchButton
                year={form[CARD_FIELDS.YEAR]}
                card={form[CARD_FIELDS.CARD_SET]}
                name={form[CARD_FIELDS.NAME]}
                number={form[CARD_FIELDS.NUMBER]}
                sport={form[CARD_FIELDS.SPORT]}
                owner={currentUser?.owner ?? currentUser?.name ?? ''}
                onLinkOnly={(productId) => {
                  // #2045/#2071: attach the product ID without a price so a
                  // product whose price tier is N/A can still be mapped.
                  const isSportsCard = form[CARD_FIELDS.SPORT] && SPORTS_CARDPRO.includes(form[CARD_FIELDS.SPORT])
                  setForm(f => ({
                    ...f,
                    [CARD_FIELDS.SPORTSCARDSPRO_ID]: isSportsCard ? productId : '',
                    [CARD_FIELDS.PRICECHARTING_ID]: isSportsCard ? '' : productId,
                  }))
                  showToast('🔗 Product linked (no price applied)', 'success')
                }}
                onPriceApplied={(price, productId, apiType) => {
                  set(CARD_FIELDS.UNGRADED_PRICE, price.toString())
                  
                  // Determine which ID field to update based on sport
                  const isSportsCard = form[CARD_FIELDS.SPORT] && SPORTS_CARDPRO.includes(form[CARD_FIELDS.SPORT])
                  
                  if (isSportsCard) {
                    setForm(f => ({ ...f, [CARD_FIELDS.SPORTSCARDSPRO_ID]: productId, [CARD_FIELDS.PRICECHARTING_ID]: '' }))
                  } else {
                    setForm(f => ({ ...f, [CARD_FIELDS.PRICECHARTING_ID]: productId, [CARD_FIELDS.SPORTSCARDSPRO_ID]: '' }))
                  }
                  
                  // Show post-price confirmation modal (unless quick-add is enabled)
                  if (!quickAdd) {
                    setShowPostPriceModal(true)
                  } else {
                    // Quick-add: auto-submit card
                    setSubmitting(true)
                    const dataToSubmit = { ...form, [CARD_FIELDS.UNGRADED_PRICE]: price.toString() }
                    if (isSportsCard) {
                      dataToSubmit[CARD_FIELDS.SPORTSCARDSPRO_ID] = productId
                      dataToSubmit[CARD_FIELDS.PRICECHARTING_ID] = ''
                    } else {
                      dataToSubmit[CARD_FIELDS.PRICECHARTING_ID] = productId
                      dataToSubmit[CARD_FIELDS.SPORTSCARDSPRO_ID] = ''
                    }
                    submitCard(dataToSubmit)
                      .then(() => {
                        showToast(`✅ Added: ${form[CARD_FIELDS.NAME]} — ${form[CARD_FIELDS.CARD_SET]}`, 'success')
                        setRefreshRecent(r => r + 1)
                        setForm(f => ({
                          ...f,
                          [CARD_FIELDS.SPORTSCARDSPRO_ID]: '',
                          [CARD_FIELDS.PRICECHARTING_ID]: '',
                          [CARD_FIELDS.SERIAL_NUMBER]: '',
                          [CARD_FIELDS.IMAGE_URL]: '',
                          [CARD_FIELDS.GRADING_COMPANY]: '',
                          [CARD_FIELDS.GRADE]: ''
                        }))
                        localStorage.removeItem(DRAFT_KEY)
                      })
                      .catch(err => {
                        showToast(`❌ ${err.message}`, 'error')
                      })
                      .finally(() => {
                        setSubmitting(false)
                      })
                  }
                }}
              />
              <button 
                type="submit" 
                form="add-card-form"
                className="btn-save" 
                style={{ padding: '0.5rem 1.5rem', fontSize: '0.9rem', minWidth: '120px' }}
                disabled={submitting}
              >
                {submitting ? '⏳ Adding...' : (copies > 1 ? `➕ Add ${copies} Cards` : '➕ Add Card')}
              </button>
              </div>
            )}
            {mode === 'bulk' && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  type="button"
                  onClick={() => exportTemplateWithSamples()}
                  title="Download CSV template with example rows"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  📥 Template
                </button>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Download template for bulk import</span>
              </div>
            )}
            {editingId && (
              <button className="btn-cancel" onClick={() => { setEditingId(null); setForm(EMPTY) }}>Cancel Edit</button>
            )}
          </div>
        </div>

        {mode === 'single' && (
          <form id="add-card-form" onSubmit={handleSubmit} style={{ padding: '1rem 1.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', rowGap: '0.6rem', columnGap: '1rem' }}>
            <SectionHeader title="Card Identity" />

            {/* #2747 — catalog picker: search the sport's Cards and link the exact card */}
            <div style={{ gridColumn: '1 / -1', position: 'relative' }}>
              {form.catalog_card_id ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--brand-subtle)', border: '1px solid var(--brand)', borderRadius: 'var(--radius)', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}>
                  <span>🔗 Linked to catalog card <strong>#{form.catalog_card_id}</strong> — value and details will follow the catalog.</span>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={clearCatalogLink} style={{ marginLeft: 'auto' }}>Unlink</button>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={catQ}
                    disabled={!form.Sport}
                    onChange={e => { setCatQ(e.target.value); searchCatalog(e.target.value) }}
                    placeholder={form.Sport ? `🔎 Search the ${form.Sport} catalog by player or number (optional)…` : 'Pick a sport first to search the catalog…'}
                    style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem' }}
                  />
                  {(catLoading || catResults.length > 0) && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', maxHeight: 280, overflowY: 'auto', marginTop: 2 }}>
                      {catLoading && <div style={{ padding: '0.5rem 0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Searching…</div>}
                      {catResults.map(c => (
                        <button type="button" key={c.catalog_card_id} onClick={() => pickCatalogCard(c)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: '1px solid var(--border)', padding: '0.45rem 0.75rem', cursor: 'pointer', color: 'var(--text)', fontSize: '0.82rem' }}>
                          <strong>{c.Name}</strong>{c.Number ? ` #${c.Number}` : ''}{c.Variation ? ` · ${c.Variation}` : ''}<br />
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{c.Year} {c.SetName}{c.loose_price != null ? ` · $${Number(c.loose_price).toFixed(2)}` : ''}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <Field label="Sport" field="Sport" required>
              <select id="field-Sport" value={form.Sport} onChange={e => set('Sport', e.target.value)} style={inputStyle('Sport')}>
                <option value="">Select...</option>
                {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>

            <Field label="Year" field="Year" required>
              <input id="field-Year" type="number" value={form.Year} onChange={e => set('Year', e.target.value)} style={inputStyle('Year')} />
            </Field>

            <Field label="Card (Set Name)" field="Card" required>
              <input id="field-Card" type="text" value={form.Card} onChange={e => set('Card', e.target.value)} style={inputStyle('Card')} placeholder="e.g. Topps Chrome" />
            </Field>

            <Field label="Name (Player/Subject)" field="Name" required>
              <input
                id="field-Name"
                type="text"
                value={form.Name}
                onChange={e => set('Name', e.target.value)}
                style={{ ...inputStyle('Name'), width: '100%' }}
                placeholder="e.g. Mike Trout"
              />
              {errors.Name && <span style={{ fontSize: '0.75rem', color: 'var(--red)' }}>{errors.Name}</span>}
            </Field>

            <SectionHeader title="Card Details" />

            <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem' }}>
              <Field label="Number" field="Number">
                <input
                  type="text"
                  value={form.Number}
                  onChange={e => set('Number', e.target.value)}
                  style={inputStyle('Number')}
                  placeholder="Card #"
                />
              </Field>
              <Field label="Type" field="Type">
                <select value={form.Type} onChange={e => set('Type', e.target.value)} style={inputStyle('Type')}>
                  <option value="">Select...</option>
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Rookie Card" field="RookieCard">
                <select value={form.RookieCard} onChange={e => set('RookieCard', e.target.value)} style={inputStyle('RookieCard')}>
                  <option value="0">No</option>
                  <option value="1">Yes</option>
                </select>
              </Field>
              <Field label="Serial Numbered (out of)" field="SerielNumbered">
                <input type="number" value={form.SerielNumbered} onChange={e => set('SerielNumbered', e.target.value)} style={inputStyle('SerielNumbered')} placeholder="e.g. 25" />
              </Field>
              {Number(form.SerielNumbered) > 0
                ? <Field label="Serial # (your card)" field="SerialNumber">
                    <input type="number" value={form.SerialNumber} onChange={e => set('SerialNumber', e.target.value)} style={inputStyle('SerialNumber')} placeholder="e.g. 12" />
                  </Field>
                : <Field label="Qty" field="Qty">
                    <input type="number" min="1" value={form.Qty} onChange={e => set('Qty', e.target.value)} style={inputStyle('Qty')} />
                  </Field>
              }
              {Number(form.SerielNumbered) > 0 && (
                <Field label="Qty" field="Qty">
                  <input type="number" min="1" value={form.Qty} onChange={e => set('Qty', e.target.value)} style={inputStyle('Qty')} />
                </Field>
              )}
            </div>

            {/* API ID Display Section - Shows when price is applied */}
            {(() => {
              const scp = form.sportscardspro_id
              const pc = form.pricecharting_id
              const linked = !!(scp || pc)
              return (
                <div style={{ gridColumn: '1 / -1', padding: '0.75rem', background: linked ? 'rgba(34, 197, 94, 0.08)' : 'var(--gray-50)', border: `1px solid ${linked ? 'rgba(34, 197, 94, 0.35)' : 'var(--border)'}`, borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: linked ? 'var(--green)' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                    {linked ? '✅ Price Mapping Linked' : 'Price Mapping — not linked yet'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.8rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem', fontSize: '0.7rem', fontWeight: 600 }}>SportsCardPro ID:</span>
                      {scp ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ color: 'var(--green)', fontWeight: 500, fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 }}>{scp}</span>
                          <button type="button" onClick={() => { navigator.clipboard.writeText(scp); showToast('ID copied to clipboard', 'success') }} style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', background: 'var(--green)', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer' }} title="Copy to clipboard">📋</button>
                        </div>
                      ) : <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>—</span>}
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem', fontSize: '0.7rem', fontWeight: 600 }}>PriceCharting ID:</span>
                      {pc ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ color: 'var(--green)', fontWeight: 500, fontFamily: 'monospace', wordBreak: 'break-all', flex: 1 }}>{pc}</span>
                          <button type="button" onClick={() => { navigator.clipboard.writeText(pc); showToast('ID copied to clipboard', 'success') }} style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', background: 'var(--green)', color: 'white', border: 'none', borderRadius: '3px', cursor: 'pointer' }} title="Copy to clipboard">📋</button>
                        </div>
                      ) : <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>—</span>}
                    </div>
                  </div>
                </div>
              )
            })()}

            {/* Financial + Purchase Info combined row */}
            <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1fr 1px 1fr', gap: '1rem', alignItems: 'start' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <SectionHeader title="Financial" cols="1 / -1" />
                <Field label="Value (Ungraded Price)" field="UngradedPrice">
                  <input type="number" step="0.01" value={form.UngradedPrice} onChange={e => set('UngradedPrice', e.target.value)} style={inputStyle('UngradedPrice')} placeholder="0.00" />
                </Field>
                <Field label="Cost (What you paid)" field="Cost">
                  <input type="number" step="0.01" value={form.Cost} onChange={e => set('Cost', e.target.value)} style={inputStyle('Cost')} placeholder="0.00" />
                </Field>
              </div>
              <div style={{ background: 'var(--border)', alignSelf: 'stretch', margin: '0 0.5rem' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <SectionHeader title="Purchase Info" cols="1 / -1" />
                <Field label="Product Type" field="ProductType">
                  <input type="text" maxLength={150} value={form.ProductType} onChange={e => set('ProductType', e.target.value)} style={inputStyle('ProductType')} placeholder="e.g. Hobby Box" />
                </Field>
                <Field label="Purchase Name" field="PurchaseName">
                  <input type="text" maxLength={25} value={form.PurchaseName} onChange={e => set('PurchaseName', e.target.value)} style={inputStyle('PurchaseName')} placeholder="e.g. eBay" />
                </Field>
              </div>
            </div>

            <SectionHeader title="Grading & Image" cols="1 / -1" />

            <Field label="Image URL" field="ImageUrl">
              <input type="text" value={form.ImageUrl} onChange={e => set('ImageUrl', e.target.value)} style={inputStyle('ImageUrl')} placeholder="https://..." />
            </Field>

            <Field label="Grading Company" field="GradingCompany">
              <input type="text" value={form.GradingCompany} onChange={e => set('GradingCompany', e.target.value)} style={inputStyle('GradingCompany')} placeholder="e.g. PSA, BGS, CGC" />
            </Field>

            <Field label="Grade" field="Grade">
              <input type="text" value={form.Grade} onChange={e => set('Grade', e.target.value)} style={inputStyle('Grade')} placeholder="e.g. 10, 9.5, 8" />
            </Field>

            {/* Form submit button moved to header - only show in editing mode */}
            {editingId && (
              <div style={{ gridColumn: '1 / -1' }}>
                <button type="submit" className="btn-save" style={{ width: '100%', padding: '0.75rem', fontSize: '1rem' }} disabled={submitting}>
                  {submitting ? 'Saving...' : '💾 Save Changes'}
                </button>
              </div>
            )}
          </form>
        )}

        {mode === 'bulk' && (
          <div style={{ padding: '1.25rem 1.5rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>Fill in each row. Sport, Year, Card, and Name are required per row.</p>
            <div style={{ overflowX: 'auto' }}>
              <table className="opp-table">
                <thead>
                  <tr>
                    {['Sport','Year','Card','Name','Number','Type','RC','Qty','Value','Cost',''].map(h => <th key={h} style={{ fontSize: '0.75rem', padding: '0.5rem' }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {bulkRows.map((row, i) => (
                    <tr key={i}>
                      {[
                        <select value={row.Sport} onChange={e => { const r=[...bulkRows]; r[i]={...r[i],Sport:e.target.value}; setBulkRows(r) }} style={{ ...inputStyle(''), width: 100, padding: '0.25rem' }}>
                          <option value="">Sport</option>{SPORTS.map(s=><option key={s} value={s}>{s}</option>)}
                        </select>,
                        <input type="number" value={row.Year} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Year:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:70,padding:'0.25rem'}} placeholder="Year" />,
                        <input type="text" value={row.Card} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Card:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:120,padding:'0.25rem'}} placeholder="Card" />,
                        <input type="text" value={row.Name} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Name:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:120,padding:'0.25rem'}} placeholder="Name" />,
                        <input type="text" value={row.Number} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Number:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:60,padding:'0.25rem'}} placeholder="#" />,
                        <select value={row.Type} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Type:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:80,padding:'0.25rem'}}>
                          <option value="">Type</option>{TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                        </select>,
                        <select value={row.RookieCard} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],RookieCard:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:60,padding:'0.25rem'}}>
                          <option value="0">No</option><option value="1">Yes</option>
                        </select>,
                        <input type="number" value={row.Qty} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Qty:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:50,padding:'0.25rem'}} />,
                        <input type="number" step="0.01" value={row.UngradedPrice} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],UngradedPrice:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:80,padding:'0.25rem'}} placeholder="0.00" />,
                        <input type="number" step="0.01" value={row.Cost} onChange={e=>{const r=[...bulkRows];r[i]={...r[i],Cost:e.target.value};setBulkRows(r)}} style={{...inputStyle(''),width:80,padding:'0.25rem'}} placeholder="0.00" />,
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button 
                            type="button"
                            onClick={() => setShowBulkRowPriceSearch(i)}
                            disabled={!row.Sport || !row.Year || !row.Card || !row.Name}
                            className="icon-btn"
                            title="Search price for this row"
                            style={{ opacity: (!row.Sport || !row.Year || !row.Card || !row.Name) ? 0.5 : 1, cursor: (!row.Sport || !row.Year || !row.Card || !row.Name) ? 'not-allowed' : 'pointer' }}
                          >
                            💰
                          </button>
                          <button className="icon-btn" onClick={() => setBulkRows(r => r.filter((_, ri) => ri !== i))} title="Delete row">🗑️</button>
                        </div>,
                      ].map((cell, ci) => <td key={ci} style={{ padding: '0.5rem' }}>{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
              <button className="btn-cancel" onClick={() => setBulkRows(r => [...r, { ...EMPTY }])}>+ Add Row</button>
              <button className="btn-save" onClick={handleBulkSubmit} disabled={submitting}>{submitting ? 'Saving...' : `➕ Add ${bulkRows.filter(r => r.Sport && r.Year && r.Card && r.Name).length} Cards`}</button>
            </div>

            {/* Bulk Row Price Search Modal */}
            {showBulkRowPriceSearch !== null && bulkRows[showBulkRowPriceSearch] && (
              <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0, 112, 192, 0.05)', border: '1px solid rgba(0, 112, 192, 0.1)', borderRadius: 'var(--radius)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: 0 }}>💰 Search Price for Row {showBulkRowPriceSearch + 1}</h4>
                  <button type="button" onClick={() => setShowBulkRowPriceSearch(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
                </div>
                <PriceSearchButton
                  year={bulkRows[showBulkRowPriceSearch].Year}
                  card={bulkRows[showBulkRowPriceSearch].Card}
                  name={bulkRows[showBulkRowPriceSearch].Name}
                  number={bulkRows[showBulkRowPriceSearch].Number}
                  sport={bulkRows[showBulkRowPriceSearch].Sport}
                  owner={owner}
                  onPriceApplied={(price, productId, apiType) => {
                    const updated = [...bulkRows]
                    updated[showBulkRowPriceSearch] = {
                      ...updated[showBulkRowPriceSearch],
                      UngradedPrice: price.toString(),
                      [CARD_FIELDS.SPORTSCARDSPRO_ID]: apiType === 'sportscardpro' ? productId : ''
                    }
                    setBulkRows(updated)
                    setShowBulkRowPriceSearch(null)
                  }}
                />
              </div>
            )}

            {bulkProgress.isRunning && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                  <span>Progress: {bulkProgress.current}/{bulkProgress.total}</span>
                  <span>{Math.round((bulkProgress.current / bulkProgress.total) * 100)}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'var(--gray-200)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    background: 'var(--blue)',
                    width: `${(bulkProgress.current / bulkProgress.total) * 100}%`,
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <RecentCards owner={owner} refresh={refreshRecent} onEdit={handleEdit} />

      {/* Guided Add-Card wizard (#2070) */}
      {wizardOpen && (
        <AddCardWizard
          owner={owner}
          onClose={() => setWizardOpen(false)}
          onAdded={() => { setRefreshRecent(r => r + 1); showToast('✅ Card added', 'success') }}
        />
      )}

      {/* Post-Price Modal - Shows after applying price */}
      <PostPriceModal
        isOpen={showPostPriceModal}
        form={form}
        isSubmitting={submitting}
        onCreateCard={async (qty = 1) => {
          setSubmitting(true)
          try {
            // Create multiple cards based on qty
            for (let i = 0; i < qty; i++) {
              await submitCard(form)
            }
            const cardLabel = qty > 1 ? `${qty} cards` : form[CARD_FIELDS.NAME]
            showToast(`✅ Added: ${cardLabel}`, 'success')
            setRefreshRecent(r => r + 1)
            setShowPostPriceModal(false)
            // Reset form
            setForm(f => ({
              ...f,
              [CARD_FIELDS.SPORTSCARDSPRO_ID]: '',
              [CARD_FIELDS.PRICECHARTING_ID]: '',
              [CARD_FIELDS.SERIAL_NUMBER]: '',
              [CARD_FIELDS.IMAGE_URL]: '',
              [CARD_FIELDS.GRADING_COMPANY]: '',
              [CARD_FIELDS.GRADE]: ''
            }))
            localStorage.removeItem(DRAFT_KEY)
          } catch (err) {
            showToast(`❌ ${err.message}`, 'error')
          } finally {
            setSubmitting(false)
          }
        }}
        onContinueEditing={() => {
          setShowPostPriceModal(false)
        }}
      />

      {/* Duplicate Warning Modal - Shows when duplicate cards detected */}
      <DuplicateWarningModal
        isOpen={showDuplicateWarning}
        duplicates={duplicateCheckResult || []}
        isLoading={submitting}
        onConfirm={() => {
          if (pendingSubmission) {
            performSubmit(pendingSubmission.data)
          }
        }}
        onCancel={() => {
          setShowDuplicateWarning(false)
          setPendingSubmission(null)
        }}
      />
    </div>
  )
}
