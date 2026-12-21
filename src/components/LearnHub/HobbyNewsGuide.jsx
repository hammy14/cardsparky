import { PageHeader } from '../MainLayout'
import { useSiteContent } from '../../hooks/useSiteContent'

// Surfaces the same published hobby-news feed that powers the Home page. News
// is curated in the Denick admin portal (RSS → review → publish) and served via
// the shared site-content endpoint, so this stays fresh with no extra pipeline.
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

const fmtDate = d => {
  try { return d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '' }
  catch { return '' }
}

export default function HobbyNewsGuide() {
  const { news, loading } = useSiteContent()
  const items = Array.isArray(news) ? news : []

  return (
    <div>
      <PageHeader title="📰 Hobby News" subtitle="The latest manufacturer and industry news across the trading-card hobby." />

      {loading ? (
        <div className="opp-empty" style={{ padding: '1.5rem' }}>Loading the latest news…</div>
      ) : items.length === 0 ? (
        <div className="opp-empty" style={{ padding: '1.5rem' }}>
          No news just yet — check back soon. News is curated and published regularly.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
          {items.map(n => {
            const title = cleanText(n.title)
            const summary = cleanText(n.summary)
            return (
              <a key={n.id} href={n.url || '#'} target="_blank" rel="noopener noreferrer" className="home-tile">
                <div className="home-tile-media">
                  {n.image_url
                    ? <img src={n.image_url} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} />
                    : <span className="home-tile-media-fallback">{(n.source || title || '📰').trim().charAt(0).toUpperCase()}</span>}
                </div>
                <div className="home-tile-body">
                  <div className="home-tile-meta">
                    {n.source && <span className="badge" style={{ background: 'rgba(2,113,235,0.1)', color: 'var(--blue)' }}>{n.source}</span>}
                    {n.published_at && <span className="home-tile-date">{fmtDate(n.published_at)}</span>}
                  </div>
                  <div className="home-tile-title">{title}</div>
                  {summary && <p className="home-tile-summary">{summary}</p>}
                </div>
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}
