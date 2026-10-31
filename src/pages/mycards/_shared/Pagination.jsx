// Shared pagination control for the My Cards summary tabs

const btn = (active = false, disabled = false) => ({
  padding: '0.4rem 0.8rem',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  background: active ? 'var(--blue)' : 'var(--card)',
  color: active ? 'white' : 'var(--text)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.5 : 1,
  fontWeight: active ? 600 : 400,
})

export default function Pagination({ page, totalPages, perpage, onPage, onPerpage }) {
  if (totalPages <= 1) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', background: 'var(--gray-50)' }}>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <button onClick={() => onPage(1)} disabled={page === 1} style={btn(false, page === 1)}>First</button>
        <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page === 1} style={btn(false, page === 1)}>Prev</button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i
          return <button key={p} onClick={() => onPage(p)} style={btn(p === page)}>{p}</button>
        })}
        <button onClick={() => onPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} style={btn(false, page === totalPages)}>Next</button>
        <button onClick={() => onPage(totalPages)} disabled={page === totalPages} style={btn(false, page === totalPages)}>Last</button>
      </div>
      {onPerpage && (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Per page:</label>
          <select value={perpage} onChange={e => { onPerpage(Number(e.target.value)) }} style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', fontSize: '0.85rem' }}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
        </div>
      )}
    </div>
  )
}
