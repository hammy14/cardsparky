import { useState } from 'react'
import { PageHeader } from '../MainLayout'
import { useSiteContent } from '../../hooks/useSiteContent'

// Surfaces the same published hobby-news feed that powers the Home page. News
// is curated in the Denick admin portal (RSS -> review -> publish) and served
// via the shared site-content endpoint, so this stays fresh with no extra
// pipeline. Defaults to most-recent; toggles filter by recency, and Archived
// groups older items by year.
function cleanText(s = '') {
  if (!s) return ''
  return String(s)
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
const fmtDate = d => { try { return d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '' } catch { return '' } }
const daysAgo = d => { try { return (Date.now() - new Date(d).getTime()) / 86400000 } catch { return Infinity } }

const FILTERS = [
  { key: 'recent', label: 'Most Recent' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'archived', label: 'Archived' },
]

function NewsRow({ n }) {
  const title = cleanText(n.title)
  const summary = cleanText(n.summary)
  return (
    <a href={n.url || '#'} target="_blank" rel="noopener noreferrer"
      style={{ display: 'block', textDecoration: 'none', color: 'inherit', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.85rem 1rem', marginBottom: '0.6rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
        {n.source && <span className="badge" style={{ background: 'rgba(2,113,235,0.1)', color: 'var(--blue)' }}>{n.source}</span>}
        {n.published_at && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{fmtDate(n.published_at)}</span>}
      </div>
      <div style={{ fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.35 }}>{title}</div>
      {summary && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0.3rem 0 0' }}>{summary}</p>}
    </a>
  )
}

export default function HobbyNewsGuide() {
  const { news, loading } = useSiteContent()
  const [filter, setFilter] = useState('recent')

  const all = (Array.isArray(news) ? news : [])
    .slice()
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))

  let visible = all
  if (filter === '7d') visible = all.filter(n => daysAgo(n.published_at) <= 7)
  else if (filter === '30d') visible = all.filter(n => daysAgo(n.published_at) <= 30)
  else if (filter === 'archived') visible = all.filter(n => daysAgo(n.published_at) > 30)

  // For Archived, group by year.
  const byYear = {}
  if (filter === 'archived') {
    for (const n of visible) {
      const y = n.published_at ? new Date(n.published_at).getFullYear() : 'Undated'
      ;(byYear[y] ||= []).push(n)
    }
  }
  const years = Object.keys(byYear).sort((a, b) => Number(b) - Number(a))

  return (
    <div>
      <PageHeader title="📰 Hobby News" subtitle="The latest manufacturer and industry news across the trading-card hobby." />

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding: '0.4rem 0.9rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, background: filter === f.key ? 'var(--blue)' : 'var(--card)', color: filter === f.key ? '#fff' : 'var(--text-muted)' }}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="opp-empty" style={{ padding: '1.5rem' }}>Loading the latest news…</div>
      ) : visible.length === 0 ? (
        <div className="opp-empty" style={{ padding: '1.5rem' }}>
          {filter === 'archived' ? 'No archived news yet.' : 'No news in this window — try a wider range.'}
        </div>
      ) : filter === 'archived' ? (
        years.map(y => (
          <div key={y} style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.6rem', color: 'var(--text-muted)' }}>{y}</h3>
            {byYear[y].map(n => <NewsRow key={n.id} n={n} />)}
          </div>
        ))
      ) : (
        visible.map(n => <NewsRow key={n.id} n={n} />)
      )}
    </div>
  )
}
