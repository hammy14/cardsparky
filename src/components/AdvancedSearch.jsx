/**
 * Task 1812: Advanced Search with Multiple Criteria + Saved Presets
 * Provides multi-criteria search across all columns with save/load functionality.
 */
import { useState, useEffect } from 'react'

const STORAGE_KEY = 'cardsparky_search_presets'

function getPresets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch { return [] }
}

function savePresets(presets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets))
}

export default function AdvancedSearch({ fields, onApply, onClose }) {
  const [criteria, setCriteria] = useState(fields.map(f => ({ ...f, value: '' })))
  const [presets, setPresets] = useState(getPresets)
  const [presetName, setPresetName] = useState('')
  const [showPresets, setShowPresets] = useState(false)

  function updateCriteria(index, value) {
    setCriteria(c => c.map((item, i) => i === index ? { ...item, value } : item))
  }

  function handleApply() {
    const filters = {}
    criteria.forEach(c => {
      if (c.value) filters[c.key] = c.value
    })
    onApply(filters)
  }

  function handleClear() {
    setCriteria(c => c.map(item => ({ ...item, value: '' })))
    onApply({})
  }

  function handleSavePreset() {
    if (!presetName.trim()) return
    const filters = {}
    criteria.forEach(c => { if (c.value) filters[c.key] = c.value })
    const newPresets = [...presets, { name: presetName.trim(), filters, created: Date.now() }]
    setPresets(newPresets)
    savePresets(newPresets)
    setPresetName('')
  }

  function handleLoadPreset(preset) {
    setCriteria(c => c.map(item => ({ ...item, value: preset.filters[item.key] || '' })))
    setShowPresets(false)
    // Auto-apply
    onApply(preset.filters)
  }

  function handleDeletePreset(index) {
    const newPresets = presets.filter((_, i) => i !== index)
    setPresets(newPresets)
    savePresets(newPresets)
  }

  const hasValues = criteria.some(c => c.value)

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '1rem', boxShadow: 'var(--shadow-sm)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600 }}>🔎 Advanced Search</h4>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setShowPresets(s => !s)}
            style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.25rem 0.5rem', fontSize: '0.7rem', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            📁 Presets ({presets.length})
          </button>
          {onClose && (
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.9rem' }}>✕</button>
          )}
        </div>
      </div>

      {/* Criteria Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem', marginBottom: '0.75rem' }}>
        {criteria.map((c, i) => (
          <div key={c.key}>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{c.label}</label>
            {c.options ? (
              <select
                value={c.value}
                onChange={e => updateCriteria(i, e.target.value)}
                style={{ width: '100%', padding: '0.3rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.8rem', background: 'var(--card)', color: 'var(--text)' }}
              >
                <option value="">All</option>
                {c.options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
              </select>
            ) : (
              <input
                type="text"
                value={c.value}
                onChange={e => updateCriteria(i, e.target.value)}
                placeholder={c.placeholder || `Search ${c.label}...`}
                onKeyDown={e => e.key === 'Enter' && handleApply()}
                style={{ width: '100%', padding: '0.3rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.8rem', background: 'var(--card)', color: 'var(--text)' }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn-save" onClick={handleApply}>Search</button>
        <button className="btn-cancel" onClick={handleClear} disabled={!hasValues}>Clear All</button>
        {hasValues && (
          <div style={{ display: 'flex', gap: '0.3rem', marginLeft: 'auto', alignItems: 'center' }}>
            <input
              type="text"
              value={presetName}
              onChange={e => setPresetName(e.target.value)}
              placeholder="Preset name..."
              onKeyDown={e => e.key === 'Enter' && handleSavePreset()}
              style={{ width: 120, padding: '0.25rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.75rem', background: 'var(--card)', color: 'var(--text)' }}
            />
            <button className="btn-save" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }} onClick={handleSavePreset} disabled={!presetName.trim()}>💾 Save</button>
          </div>
        )}
      </div>

      {/* Presets Dropdown */}
      {showPresets && presets.length > 0 && (
        <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Saved Presets</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {presets.map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.6rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <button
                  onClick={() => handleLoadPreset(p)}
                  style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.8rem', color: 'var(--text)', fontWeight: 500 }}
                >
                  {p.name}
                </button>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                  {Object.keys(p.filters).length} criteria
                </span>
                <button
                  onClick={() => handleDeletePreset(i)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-muted)' }}
                  title="Delete preset"
                >🗑️</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showPresets && presets.length === 0 && (
        <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.5rem' }}>
          No saved presets yet. Use the search criteria above and save them for reuse.
        </div>
      )}
    </div>
  )
}
