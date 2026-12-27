// Renders a Learn Hub article body: prose (Markdown) interleaved with interactive
// tools referenced by {{widget: key}}. Widgets are resolved against a per-site
// registry (sports widgets on CardSparky, TCG widgets on CardVaultIndex) so the
// existing React tools stay wired — the CMS never ships code, only keys.
import React from 'react'
import { Markdown } from './markdown.jsx'

const WIDGET_RE = /\{\{\s*widget:\s*([a-z0-9-]+)\s*\}\}/gi

export function ArticleBody({ body, widgets = {} }) {
  if (!body) return null
  const segments = []
  let last = 0
  let m
  WIDGET_RE.lastIndex = 0
  while ((m = WIDGET_RE.exec(body)) !== null) {
    if (m.index > last) segments.push({ type: 'prose', text: body.slice(last, m.index) })
    segments.push({ type: 'widget', key: m[1].toLowerCase() })
    last = m.index + m[0].length
  }
  if (last < body.length) segments.push({ type: 'prose', text: body.slice(last) })

  return (
    <div className="learnhub-body">
      {segments.map((seg, i) => {
        if (seg.type === 'prose') return <Markdown key={i} text={seg.text} />
        const Widget = widgets[seg.key]
        if (Widget) return <div key={i} className="learnhub-widget" data-widget={seg.key}><Widget /></div>
        // Unknown/unavailable widget for this site — show a safe, visible placeholder
        // instead of silently dropping it (and so lint/authoring can catch it).
        return (
          <div key={i} className="learnhub-widget-missing" style={{ border: '1px dashed #c0392b', borderRadius: 8, padding: '0.6rem 0.8rem', color: '#c0392b', fontSize: '0.85rem', margin: '0.75rem 0' }}>
            ⚠️ Interactive tool “{seg.key}” isn’t available here.
          </div>
        )
      })}
    </div>
  )
}

export default ArticleBody
