// Lightweight document head manager for Learn Hub (SPA, no SSR).
// Sets title/description/canonical/OG and injects Article JSON-LD per section.

const SITE = 'CardSparky'
const BASE = 'https://www.cardsparky.com'

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
  return el
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
  return el
}

const JSONLD_ID = 'learn-jsonld'

export function setLearnHead(section) {
  const baseTitle = `Learn Hub · ${SITE}`
  if (!section) {
    document.title = `${baseTitle} — Trading Card Hobby Guides`
    upsertMeta('name', 'description', 'Learn everything about the trading card hobby — collecting, grading, buying, selling, and flipping — with CardSparky.')
    upsertLink('canonical', `${BASE}/?tab=learn`)
    removeJsonLd()
    return
  }
  const title = `${section.title} · ${baseTitle}`
  const desc = section.summary || `${section.title} — a CardSparky Learn Hub guide.`
  const url = `${BASE}/?tab=learn&section=${section.key}`
  document.title = title
  upsertMeta('name', 'description', desc)
  upsertMeta('property', 'og:title', title)
  upsertMeta('property', 'og:description', desc)
  upsertMeta('property', 'og:type', 'article')
  upsertMeta('property', 'og:url', url)
  upsertLink('canonical', url)
  setJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: section.title,
    description: desc,
    about: (section.tags || []).join(', '),
    url,
    publisher: { '@type': 'Organization', name: SITE },
  })
}

function setJsonLd(obj) {
  let el = document.getElementById(JSONLD_ID)
  if (!el) {
    el = document.createElement('script')
    el.type = 'application/ld+json'
    el.id = JSONLD_ID
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(obj)
}

function removeJsonLd() {
  const el = document.getElementById(JSONLD_ID)
  if (el) el.remove()
}
