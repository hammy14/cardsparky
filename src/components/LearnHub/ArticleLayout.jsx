import { useEffect, useRef, useState } from 'react'
import { DifficultyBadge, ReadTimePill } from './ui'

function slugify(t) { return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }

// Consistent reading view: hero (title, difficulty, read time), auto TOC, constrained
// width, and a related-articles footer. Wraps any section component as children.
export default function ArticleLayout({ section, related = [], onNavigate, children }) {
  const bodyRef = useRef(null)
  const rootRef = useRef(null)
  const [toc, setToc] = useState([])
  const [activeId, setActiveId] = useState(null)

  // Move focus to the article on section change (screen-reader/keyboard friendly)
  useEffect(() => {
    if (rootRef.current) rootRef.current.focus()
  }, [section?.key])

  // Build a TOC from the rendered headings after the content mounts.
  useEffect(() => {
    if (!bodyRef.current) return
    const t = setTimeout(() => {
      const heads = Array.from(bodyRef.current.querySelectorAll('h2, h3'))
        .filter(h => (h.textContent || '').trim().length > 1)
      const items = heads.map(h => {
        if (!h.id) h.id = slugify(h.textContent)
        return { id: h.id, text: h.textContent.trim(), level: h.tagName === 'H3' ? 3 : 2 }
      })
      setToc(items)
      if (items.length) {
        const obs = new IntersectionObserver(
          entries => entries.forEach(e => { if (e.isIntersecting) setActiveId(e.target.id) }),
          { rootMargin: '0px 0px -70% 0px' }
        )
        heads.forEach(h => obs.observe(h))
        return () => obs.disconnect()
      }
    }, 150)
    return () => clearTimeout(t)
  }, [section?.key])

  function scrollTo(id) {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const hasMeta = (section?.level && section.level !== 'All') || section?.readTime

  return (
    <article className="learn-article" ref={rootRef} tabIndex={-1} aria-label={section?.title} style={{ outline: 'none' }}>
      <div className="learn-article-grid">
        {/* Body (wide, left). The meta chips float to the top-right so the page's
            own title sits on the same line to their left. */}
        <div ref={bodyRef} className="learn-article-body">
          {hasMeta && (
            <div className="learn-article-meta">
              <DifficultyBadge level={section?.level} />
              <ReadTimePill minutes={section?.readTime} />
            </div>
          )}
          {children}

          {/* Related footer */}
          {related.length > 0 && (
            <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Related</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {related.map(r => (
                  <button key={r.key} onClick={() => onNavigate && onNavigate(r.key)}
                    style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem 0.75rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text)' }}>
                    {r.title} →
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* TOC — right rail on wide screens */}
        {toc.length >= 2 && (
          <nav className="learn-article-toc" aria-label="On this page">
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>On this page</div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {toc.map(i => (
                <li key={i.id} style={{ marginLeft: i.level === 3 ? '0.75rem' : 0 }}>
                  <button onClick={() => scrollTo(i.id)}
                    style={{ background: 'none', border: 'none', textAlign: 'left', padding: '0.2rem 0', cursor: 'pointer', fontSize: '0.8rem', color: activeId === i.id ? 'var(--blue)' : 'var(--text-muted)', fontWeight: activeId === i.id ? 700 : 400 }}>
                    {i.text}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </article>
  )
}
