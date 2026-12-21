import { useState, useEffect, useCallback } from 'react'
import { API } from '../config/api'

// Recent edit history + one-click revert for a card (#2077). Reads the
// server-side audit log and reverts a change back to its recorded old value.
export default function CardAuditLog({ cardId, owner, onReverted }) {
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)

  const load = useCallback(() => {
    if (!cardId) return
    fetch(`${API.MYCARDS}/card-audit/${cardId}?owner=${encodeURIComponent(owner || '')}`)
      .then(r => r.json())
      .then(d => setRows(Array.isArray(d) ? d : []))
      .catch(() => setRows([]))
  }, [cardId, owner])
  useEffect(() => { load() }, [load])

  async function revert(entry) {
    if (!window.confirm(`Revert ${entry.column_name} back to "${entry.old_value ?? '(empty)'}"?`)) return
    setBusy(entry.id)
    try {
      const res = await fetch(`${API.MYCARDS}/card-audit/${entry.id}/revert`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Revert failed')
      onReverted?.(d.cardId, d.column, d.value)
      load()
    } catch (e) { window.alert(e.message) } finally { setBusy(null) }
  }

  if (!rows.length) return null
  const fmt = v => (v === null || v === undefined || v === '') ? '—' : String(v)

  return (
    <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
      <div onClick={() => setOpen(o => !o)} role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o) } }}
        style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
        <span>Recent Changes ({rows.length})</span><span>{open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div style={{ maxHeight: 220, overflow: 'auto' }}>
          {rows.map(e => (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.78rem', padding: '0.3rem 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{e.column_name}</div>
                <div style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {fmt(e.old_value)} → {fmt(e.new_value)}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.68rem' }}>{e.changed_at ? new Date(e.changed_at).toLocaleString() : ''}</div>
              </div>
              <button onClick={() => revert(e)} disabled={busy === e.id} title="Revert this change"
                style={{ flex: '0 0 auto', fontSize: '0.72rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-400)', borderRadius: 4, background: 'var(--card)', color: 'var(--blue)', cursor: 'pointer' }}>
                {busy === e.id ? '…' : '↩ Revert'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
