#!/usr/bin/env node
/**
 * Prerender published Learn Hub articles into static SEO HTML (#2653).
 *
 * Why SSG and not live SSR: this site's Node server is API-only (Apache serves
 * the static build and proxies only /api). Generating real HTML at build time
 * gives crawlers the full title/meta/canonical/JSON-LD + body in dist/ — served
 * by the existing Apache rules with no server or .htaccess change — instead of
 * an empty SPA shell. Runs as a `postbuild` step after `vite build`.
 *
 * Source of truth is the Denick Learn Hub API (published-only; drafts never
 * appear). Fail-soft: if Denick is unreachable it writes an empty hub + sitemap
 * and exits 0, so a content hiccup never breaks the deploy.
 *
 * Output:
 *   dist/learn/index.html            — hub listing (canonical /learn/)
 *   dist/learn/<slug>/index.html     — one article   (canonical /learn/<slug>/)
 *   dist/sitemap-learn.xml           — published article URLs
 */
import { mkdir, writeFile, access } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DIST = join(ROOT, 'dist')

// ── Per-site config (env overrides for flexibility) ────────────────────────
const DENICK = (process.env.VITE_DENICK_API_URL || process.env.DENICK_API_URL || 'https://denick.com').replace(/\/$/, '')
const SITE_ID = process.env.LEARN_SITE_ID || '1'
const BASE_URL = (process.env.SITE_BASE_URL || 'https://cardsparky.com').replace(/\/$/, '')
const SITE_NAME = 'CardSparky'
const ACCENT = '#0271eb'
// Deep-link tool routes for {{tool: key | Label | params}}. CardSparky's tools
// are tab-based (no standalone routes), so this is empty — tool tokens degrade to
// their label text and authors use inline {{widget: key}} embeds instead.
const TOOLS = {}

const API = `${DENICK}/api/content/learn/${SITE_ID}`

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Minimal, safe Markdown -> HTML (dep-free). Escapes first, then a small subset.
// {{widget: key}} placeholders become a static callout (the live interactive
// tool renders in the SPA; the static page just needs crawlable context).
// Turn Learn Hub tokens into plain Markdown before rendering:
//   {{tool: key | Label | params}} -> [Label →](route?params) when routed, else **Label**
//   {{widget: key [| params]}}     -> a standalone marker line (rendered as a callout)
function preprocessTokens(md) {
  return String(md || '')
    .replace(/\{\{\s*tool\s*:\s*([a-z0-9-]+)\s*(?:\|([^}]*))?\}\}/gi, (_m, key, rest) => {
      const parts = (rest || '').split('|')
      const label = (parts[0] || 'Try it now').trim()
      const q = (parts[1] || '').trim()
      const route = TOOLS[key.toLowerCase()]
      if (route) return `[${label} →](${q ? `${route}?${q}` : route})`
      return `**${label}**`
    })
    .replace(/\{\{\s*widget\s*:\s*([a-z0-9-]+)\s*(?:\|[^}]*)?\}\}/gi, (_m, key) => `\n\n{{widget:${key.toLowerCase()}}}\n\n`)
}

function renderMarkdown(md) {
  const lines = preprocessTokens(md).replace(/\r\n/g, '\n').split('\n')
  const out = []
  let para = [], list = null
  const inline = (t) => esc(t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2" rel="noopener">$1</a>')
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = [] } }
  const flushList = () => { if (list) { out.push(`<${list.type}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.type}>`); list = null } }
  for (const raw of lines) {
    const line = raw.trimEnd()
    let m
    if (!line.trim()) { flushPara(); flushList(); continue }
    if (/^<!--/.test(line.trim())) { continue } // drop editorial/migration comments
    if ((m = line.match(/\{\{\s*widget:\s*([a-z0-9-]+)\s*\}\}/i))) {
      flushPara(); flushList()
      out.push(`<aside class="widget" role="note"><strong>Interactive tool:</strong> ${esc(m[1])} — open ${esc(SITE_NAME)} to use it.</aside>`)
      continue
    }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { flushPara(); flushList(); const lvl = Math.min(m[1].length + 1, 5); out.push(`<h${lvl}>${inline(m[2])}</h${lvl}>`); continue }
    if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { flushPara(); if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] } } list.items.push(m[1]); continue }
    if ((m = line.match(/^\s*\d+\.\s+(.*)$/))) { flushPara(); if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] } } list.items.push(m[1]); continue }
    flushList(); para.push(line)
  }
  flushPara(); flushList()
  return out.join('\n')
}

// Detect a simple FAQ section (## FAQ followed by "**Q...?** A...") for FAQPage JSON-LD.
function extractFaq(md) {
  const text = String(md || '')
  const idx = text.search(/^#{1,4}\s*(faq|frequently asked)/im)
  if (idx === -1) return null
  // Drop the "## FAQ" heading line itself so it can't leak into the first question.
  const section = text.slice(idx).replace(/^#{1,4}[^\n]*\n/, '')
  const qa = []
  const re = /(?:^|\n)\s*(?:\*\*|#{2,4}\s*)?(.+?\?)(?:\*\*)?\s*\n+([^\n].*?)(?=\n\s*\n|\n\s*(?:\*\*|#{2,4})|$)/gs
  let m
  while ((m = re.exec(section)) && qa.length < 20) {
    const q = m[1].replace(/[*#]/g, '').trim()
    const a = m[2].replace(/[*#]/g, '').trim()
    if (q.length > 3 && a.length > 1) qa.push({ q, a })
  }
  return qa.length ? qa : null
}

function layout({ title, description, canonical, bodyHtml, jsonLd }) {
  const ld = (jsonLd || []).filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:type" content="article" />
<meta property="og:url" content="${esc(canonical)}" />
${ld}
<style>
  :root{--accent:${ACCENT};--muted:#64748b;--border:#e5e7eb}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0b1f3a;line-height:1.7;background:#fff}
  .wrap{max-width:760px;margin:0 auto;padding:1.5rem 1.25rem}
  a{color:var(--accent)}
  h1{font-size:2rem;line-height:1.2;margin:.5rem 0}
  h2{font-size:1.4rem;margin:1.8rem 0 .6rem}
  h3{font-size:1.15rem;margin:1.4rem 0 .5rem}
  .level{display:inline-block;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;background:#eef4fe;color:#0b1f3a;padding:.15rem .5rem;border-radius:999px;margin-bottom:.5rem}
  .meta{color:var(--muted);font-size:.9rem}
  .card{display:block;border:1px solid var(--border);border-radius:12px;padding:1.1rem 1.25rem;margin-bottom:1rem;text-decoration:none;color:inherit}
  .card:hover{border-color:var(--accent)}
  .widget{border:1px dashed var(--accent);border-radius:10px;padding:.75rem 1rem;margin:1rem 0;background:#f8fbff}
  code{background:#f1f5f9;padding:.1rem .3rem;border-radius:4px;font-size:.9em}
</style>
</head>
<body>
<main class="wrap">
${bodyHtml}
</main>
</body>
</html>`
}

async function fetchJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e }
  return r.json()
}

async function write(rel, html) {
  const path = join(DIST, rel)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, html, 'utf8')
}

async function main() {
  try { await access(DIST) } catch { console.error(`[prerender-learn] no dist/ (run vite build first) — skipping`); return }

  let hub
  try {
    hub = await fetchJson(API)
  } catch (e) {
    console.warn(`[prerender-learn] ${SITE_NAME}: hub fetch failed (${e.message}) — writing empty hub + sitemap, build continues`)
    hub = { articles: [], paths: [] }
  }
  const articles = Array.isArray(hub.articles) ? hub.articles : []

  // Hub index page
  const cards = articles.length
    ? articles.map((a) => `<a class="card" href="/learn/${esc(a.slug)}/"><h2 style="margin:.1rem 0 .35rem;font-size:1.2rem">${esc(a.title)}</h2><p class="meta">${esc(a.excerpt || '')}</p></a>`).join('\n')
    : '<p class="meta">No published guides yet.</p>'
  await write('learn/index.html', layout({
    title: `Learn Hub — ${SITE_NAME}`,
    description: `Guides and tutorials from ${SITE_NAME}.`,
    canonical: `${BASE_URL}/learn/`,
    bodyHtml: `<h1>Learn Hub</h1><p class="meta">Guides, tutorials, and tools.</p>${cards}`,
    jsonLd: [{
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: `Learn Hub — ${SITE_NAME}`,
      url: `${BASE_URL}/learn/`, hasPart: articles.map((a) => ({ '@type': 'Article', headline: a.title, url: `${BASE_URL}/learn/${a.slug}/` })),
    }],
  }))

  // One page per published article
  let written = 0
  const urls = []
  for (const meta of articles) {
    let data
    try { data = await fetchJson(`${API}/articles/${encodeURIComponent(meta.slug)}`) }
    catch (e) { console.warn(`[prerender-learn] skip ${meta.slug}: ${e.message}`); continue }
    const art = data && data.article
    if (!art) continue
    const canonical = `${BASE_URL}/learn/${art.slug}/`
    const faq = extractFaq(art.body)
    const jsonLd = [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: art.title,
        description: art.excerpt || art.seo_description || '', dateModified: art.updated_at || undefined,
        mainEntityOfPage: canonical, publisher: { '@type': 'Organization', name: SITE_NAME },
      },
      faq && {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
      },
    ]
    const bodyHtml = `<article>
<a href="/learn/" class="meta" style="text-decoration:none">← All guides</a>
${art.level ? `<div class="level">${esc(art.level)}</div>` : ''}
<h1>${esc(art.title)}</h1>
${art.excerpt ? `<p class="meta">${esc(art.excerpt)}</p>` : ''}
${renderMarkdown(art.body)}
</article>`
    await write(`learn/${art.slug}/index.html`, layout({
      title: `${art.title} — ${SITE_NAME}`,
      description: art.seo_description || art.excerpt || art.title,
      canonical, bodyHtml, jsonLd,
    }))
    urls.push(canonical)
    written++
  }

  // Sitemap of published articles (+ the hub)
  const today = new Date().toISOString().split('T')[0]
  const u = (loc, pr) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${pr}</priority>\n  </url>\n`
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  xml += u(`${BASE_URL}/learn/`, '0.7')
  for (const loc of urls) xml += u(loc, '0.6')
  xml += '</urlset>'
  await writeFile(join(DIST, 'sitemap-learn.xml'), xml, 'utf8')

  console.log(`[prerender-learn] ${SITE_NAME}: wrote ${written} article page(s) + hub + sitemap-learn.xml (site ${SITE_ID})`)
}

main().catch((e) => { console.warn(`[prerender-learn] non-fatal: ${e.message}`); process.exit(0) })
