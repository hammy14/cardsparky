import { useState, useEffect } from 'react'
import { fetchLearnHub } from '../../learnhub-render'
import API from '../../config/api'

// Which Learn Hub slugs are PUBLISHED for this site in the Denick CMS. Used by
// the shell to decide, per section, whether to serve CMS content (via the shared
// render engine) or fall back to the existing React page. Fail-soft + cached by
// the render package, so a Denick hiccup just leaves the existing pages in place.
export function useCmsPublishedSlugs() {
  const [slugs, setSlugs] = useState(() => new Set())
  useEffect(() => {
    let active = true
    const apply = d => { if (active && d) setSlugs(new Set((d.articles || []).map(a => a.slug))) }
    fetchLearnHub(API.DENICK, API.SITE_ID, { onUpdate: apply }).then(r => apply(r.data)).catch(() => {})
    return () => { active = false }
  }, [])
  return slugs
}
