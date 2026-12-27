import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '../MainLayout'
import { CATEGORIES, getSection, getCategoriesWithSections, getByCategory, navigateToSection, searchSections, getRelated } from './learnRegistry'
import { useCmsPublishedSlugs } from './cmsLearn'
import CmsArticle from './CmsArticle'
import ArticleLayout from './ArticleLayout'
import { touchStreak, getStats, syncFromServer, markComplete } from './learnProgress'
import { setLearnHead } from './seo'
import { trackLearnEvent, fetchPopular } from './analytics'

const LEVEL_FILTERS = ['All', 'Beginner', 'Intermediate', 'Expert']

// URL helpers: Learn Hub owns the ?section= param (App owns ?tab=)
function readSectionFromUrl() {
  return new URL(window.location).searchParams.get('section') || ''
}
function writeSectionToUrl(key) {
  const url = new URL(window.location)
  if (key) url.searchParams.set('section', key)
  else url.searchParams.delete('section')
  window.history.replaceState({}, '', url.toString())
}

function LevelPill({ level }) {
  if (!level || level === 'All') return null
  const color = level === 'Beginner' ? 'var(--green)' : level === 'Intermediate' ? 'var(--orange)' : 'var(--purple)'
  return (
    <span style={{
      display: 'inline-block', padding: '0.12rem 0.5rem', borderRadius: '999px',
      fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase',
      color, background: `color-mix(in srgb, ${color} 14%, transparent)`,
      border: `1px solid color-mix(in srgb, ${color} 35%, transparent)`,
      whiteSpace: 'nowrap', flexShrink: 0, lineHeight: 1.4,
    }}>{level}</span>
  )
}

export default function LearnHubShell() {
  const [activeSection, setActiveSection] = useState(readSectionFromUrl)
  const cmsPublished = useCmsPublishedSlugs() // Set of slugs published in the Denick CMS for this site
  const [query, setQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState('All')
  const [activeCategory, setActiveCategory] = useState('all')
  const categories = getCategoriesWithSections()
  const lastKey = (() => { try { return localStorage.getItem('cs_learn_last') } catch { return null } })()
  const lastSection = lastKey ? getSection(lastKey) : null
  const FEATURED = ['learning-paths', 'grading-hub', 'where-to-sell', 'track-cardsparky'].map(getSection).filter(Boolean)

  useEffect(() => { writeSectionToUrl(activeSection) }, [activeSection])

  // Manage document head (title/description/canonical/OG/JSON-LD) for SEO
  useEffect(() => {
    setLearnHead(activeSection ? getSection(activeSection) : null)
  }, [activeSection])

  // Update the daily streak (local) and pull/merge server progress on mount.
  useEffect(() => { touchStreak(); syncFromServer() }, [])

  // Most-read (data-driven via analytics)
  const [popular, setPopular] = useState([])
  useEffect(() => {
    fetchPopular().then(rows => setPopular(rows.map(r => getSection(r.section)).filter(Boolean).slice(0, 4)))
  }, [])

  // Keep state in sync with browser back/forward
  useEffect(() => {
    const onPop = () => setActiveSection(readSectionFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const openSection = useCallback(key => {
    setActiveSection(key)
    try { localStorage.setItem('cs_learn_last', key) } catch {}
    trackLearnEvent(key, 'view')
    // Auto-mark readable lessons complete on open (sections with a read time).
    const sec = getSection(key)
    if (sec?.readTime) markComplete(key)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const section = activeSection ? getSection(activeSection) : null

  // Reading view for a single section
  if (section) {
    const cat = CATEGORIES.find(c => c.key === section.category)
    const Component = section.Component
    const related = getRelated(section.key, 4)
    return (
      <main aria-label="Learn Hub article">
        <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveSection('')} style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', padding: 0 }}>📚 Learn Hub</button>
          <span style={{ color: 'var(--text-muted)' }}>/</span>
          {cat && <><span style={{ color: 'var(--text-muted)' }}>{cat.icon} {cat.label}</span><span style={{ color: 'var(--text-muted)' }}>/</span></>}
          <span style={{ fontWeight: 600 }}>{section.title}</span>
        </nav>
        {cmsPublished.has(section.key) ? (
          // CMS-fed: this section is published in the Denick CMS — render it via
          // the shared engine. Existing React page stays as the fallback below.
          <ArticleLayout section={section} related={related} onNavigate={openSection}>
            <CmsArticle slug={section.key} onRedirect={(to) => openSection(to)} />
          </ArticleLayout>
        ) : Component ? (
          <ArticleLayout section={section} related={related} onNavigate={openSection}>
            <Component getByCategory={getByCategory} navigateToSection={navigateToSection} categoriesWithSections={getCategoriesWithSections()} />
          </ArticleLayout>
        ) : <div className="opp-empty">This section is coming soon.</div>}
      </main>
    )
  }

  // Landing: category groups with section cards
  return (
    <main aria-label="Learn Hub">
      <PageHeader title="📚 Learn Hub" subtitle="Everything you need to know — from first card to full-time flipper." />
      <button
        onClick={() => openSection('learning-paths')}
        style={{ width: '100%', textAlign: 'left', cursor: 'pointer', border: '1px solid var(--blue)', background: 'rgba(2,113,235,0.06)', borderRadius: 'var(--radius)', padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}
      >
        <span>
          <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>🧭 New here? Start with a Learning Path</span>
          <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>Guided journeys from beginner to expert — track your progress as you go.</span>
        </span>
        <span style={{ color: 'var(--blue)', fontWeight: 700, whiteSpace: 'nowrap' }}>Start →</span>
      </button>

      {/* Progress strip */}
      {(() => {
        const st = getStats()
        if (st.completed === 0 && st.streak <= 1) return null
        return (
          <button onClick={() => openSection('achievements')}
            style={{ width: '100%', textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--card)', borderRadius: 'var(--radius)', padding: '0.6rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700 }}>🎖️ Level {st.level}</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{st.points} pts · {st.completed} lessons · 🔥 {st.streak}-day streak</span>
            <span style={{ marginLeft: 'auto', color: 'var(--blue)', fontWeight: 600, fontSize: '0.85rem' }}>View achievements →</span>
          </button>
        )
      })()}

      {/* Unified search */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <input
          type="text"
          placeholder="Search all guides, lessons, and references..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          aria-label="Search Learn Hub"
          style={{ flex: 1, minWidth: 220, padding: '0.55rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)' }}
        />
        <div style={{ display: 'flex', gap: '0.3rem' }}>
          {LEVEL_FILTERS.map(l => (
            <button key={l} onClick={() => setLevelFilter(l)} aria-pressed={levelFilter === l}
              style={{ padding: '0.35rem 0.7rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, background: levelFilter === l ? 'var(--blue)' : 'var(--card)', color: levelFilter === l ? 'white' : 'var(--text-muted)' }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {query.trim() ? (() => {
        let results = searchSections(query)
        if (levelFilter !== 'All') results = results.filter(s => s.level === levelFilter || s.level === 'All')
        return (
          <div className="opp-section" aria-live="polite">
            <div className="opp-header"><h3>🔎 {results.length} result{results.length === 1 ? '' : 's'} for "{query}"</h3></div>
            {results.length === 0 ? (
              <div className="opp-empty" style={{ padding: '1.5rem' }}>No matches. Try a different term or clear the level filter.</div>
            ) : (
              <div style={{ padding: '0.5rem 0' }}>
                {results.map(s => {
                  const cat = CATEGORIES.find(c => c.key === s.category)
                  return (
                    <button key={s.key} onClick={() => openSection(s.key)}
                      style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: '1px solid var(--border)', padding: '0.7rem 1.5rem', cursor: 'pointer' }}>
                      <span style={{ fontWeight: 600, color: 'var(--blue)' }}>{s.title}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{cat ? `${cat.icon} ${cat.label}` : ''}{s.level && s.level !== 'All' ? ` · ${s.level}` : ''}</span>
                      {s.summary && <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{s.summary}</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })() : (<>
        {/* Persistent category sub-tab bar (level 1). Selecting a tab filters the
            page to that category; sections open into their own view, and hub
            sections carry their own sub-tabs (level 3). */}
        <nav className="sub-tabs" style={{ marginBottom: '1.25rem', padding: 0 }} aria-label="Learn Hub categories">
          <button className={`sub-tab ${activeCategory === 'all' ? 'sub-tab-active' : ''}`} onClick={() => setActiveCategory('all')}>All</button>
          {categories.map(cat => (
            <button key={cat.key} className={`sub-tab ${activeCategory === cat.key ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveCategory(cat.key)} aria-current={activeCategory === cat.key ? 'page' : undefined}>
              {cat.icon} {cat.label} <span style={{ opacity: 0.55 }}>{cat.sections.length}</span>
            </button>
          ))}
        </nav>

        {/* Continue learning */}
        {lastSection && (
          <button onClick={() => openSection(lastSection.key)}
            style={{ width: '100%', textAlign: 'left', cursor: 'pointer', border: '1px solid var(--green)', background: 'rgba(3,194,82,0.07)', borderRadius: 'var(--radius)', padding: '0.9rem 1.25rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
            <span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Continue learning</span>
              <span style={{ display: 'block', fontWeight: 700, marginTop: '0.15rem' }}>{lastSection.title}</span>
            </span>
            <span style={{ color: 'var(--green)', fontWeight: 700, whiteSpace: 'nowrap' }}>Resume →</span>
          </button>
        )}

        {/* Featured */}
        {activeCategory === 'all' && FEATURED.length > 0 && (
          <div className="opp-section" style={{ marginBottom: '1.5rem' }}>
            <div className="opp-header"><h3>⭐ Featured</h3></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
              {FEATURED.map(s => (
                <button key={s.key} onClick={() => openSection(s.key)} className="learn-card"
                  style={{ textAlign: 'left', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.9rem 1rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                  <span style={{ fontWeight: 600 }}>{s.title}</span>
                  {s.summary && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.summary}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Most read (data-driven) */}
        {activeCategory === 'all' && popular.length > 0 && (
          <div className="opp-section" style={{ marginBottom: '1.5rem' }}>
            <div className="opp-header"><h3>🔥 Most read</h3></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
              {popular.map(s => (
                <button key={s.key} onClick={() => openSection(s.key)} className="learn-card"
                  style={{ textAlign: 'left', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.9rem 1rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                  <span style={{ fontWeight: 600 }}>{s.title}</span>
                  {s.summary && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.summary}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {categories
          .filter(cat => activeCategory === 'all' || cat.key === activeCategory)
          .map(cat => {
          const secs = levelFilter === 'All'
            ? cat.sections
            : cat.sections.filter(s => s.level === levelFilter || s.level === 'All')
          if (!secs.length) return null
          return (
        <div key={cat.key} id={`cat-${cat.key}`} className="opp-section" style={{ marginBottom: '1.5rem' }}>
          <div className="opp-header">
            <h3>{cat.icon} {cat.label}</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cat.description}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
            {secs.map(s => (
              <button
                key={s.key}
                onClick={() => openSection(s.key)}
                className="learn-card"
                style={{ textAlign: 'left', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.9rem 1rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.4rem', transition: 'border-color 0.2s, transform 0.1s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{s.title}</span>
                {s.summary && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.summary}</span>}
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '0.3rem' }}>
                  <LevelPill level={s.level} />
                  {s.readTime && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>⏱ {s.readTime} min</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
          )
        })}
      </>)}
    </main>
  )
}
