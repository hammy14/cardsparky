#!/usr/bin/env node
/**
 * Prerender crawlable catalog pages (Project 138 · #2707 card detail, #2709 set
 * & player pages, #2708 wires this into the pipeline).
 *
 * Same strategy as prerender-learn.js: this site is a client-rendered SPA with
 * an API-only Node server, so we generate static HTML at build time (title/
 * meta/canonical/JSON-LD + content) that crawlers and share-unfurlers can read,
 * served by the existing static host. Each page carries an "Open in CardSparky"
 * CTA that deep-links into the SPA (?tab=…) for the interactive actions.
 *
 * Sources (per the #2737 spike + #2738 model):
 *   • Set pages   — every <Sport>Sets table (bounded to meaningful sets).
 *   • Card pages  — any per-sport `Cards` catalog table that exists (today just
 *                   Baseball's 2019 Topps pilot; others light up as 141 fills).
 *   • Player pages— aggregated from those Cards tables.
 *
 * Fail-soft: any DB hiccup logs and exits 0 so a data issue never breaks deploy.
 * Runs as a postbuild step after prerender-learn.js (needs dist/ to exist).
 */
import { mkdir, writeFile, access } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'
import { SPORT_MAP } from '../src/config/sports.js'

dotenv.config({ path: '.env' })
dotenv.config({ path: '.env.development' })

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DIST = join(ROOT, 'dist')
const BASE_URL = (process.env.SITE_BASE_URL || 'https://cardsparky.com').replace(/\/$/, '')
const SITE_NAME = 'CardSparky'
const ACCENT = '#0271eb'
// Bounds so the build stays fast and the page set stays high-quality.
const SETS_PER_SPORT = 150
const MAX_CARDS_PER_SPORT = 2000
// Players derive from the (already-capped) cards, so cap at the card limit to
// guarantee every card→player link resolves to a generated page.
const MAX_PLAYERS_PER_SPORT = MAX_CARDS_PER_SPORT

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'x'
const money = (v) => (v == null || v === '' || isNaN(Number(v))) ? null : `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function layout({ title, description, canonical, bodyHtml, jsonLd, cta }) {
  const ld = (jsonLd || []).filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')
  const ctaHtml = cta ? `<a class="cta" href="${esc(cta.href)}">${esc(cta.label)}</a>` : ''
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
<meta property="og:type" content="website" />
<meta property="og:url" content="${esc(canonical)}" />
${ld}
<style>
  :root{--accent:${ACCENT};--muted:#64748b;--border:#e5e7eb}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0b1f3a;line-height:1.7;background:#fff}
  .wrap{max-width:820px;margin:0 auto;padding:1.5rem 1.25rem}
  a{color:var(--accent)}
  h1{font-size:1.9rem;line-height:1.2;margin:.4rem 0}
  h2{font-size:1.3rem;margin:1.6rem 0 .6rem}
  .meta{color:var(--muted);font-size:.9rem}
  .crumbs{font-size:.85rem;margin-bottom:.5rem}
  .cta{display:inline-block;margin:1rem 0;background:var(--accent);color:#fff;text-decoration:none;font-weight:700;padding:.6rem 1rem;border-radius:10px}
  table{border-collapse:collapse;width:100%;margin:1rem 0;font-size:.92rem}
  th,td{border:1px solid var(--border);padding:.4rem .6rem;text-align:left}
  th{background:#f8fafc}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.6rem}
  .card{display:block;border:1px solid var(--border);border-radius:10px;padding:.7rem .85rem;text-decoration:none;color:inherit}
  .card:hover{border-color:var(--accent)}
  .pill{display:inline-block;font-size:.72rem;font-weight:700;background:#eef4fe;color:#0b1f3a;padding:.12rem .5rem;border-radius:999px;margin-right:.3rem}
</style>
</head>
<body>
<main class="wrap">
${bodyHtml}
${ctaHtml}
</main>
</body>
</html>`
}

async function write(rel, html) {
  const path = join(DIST, rel)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, html, 'utf8')
}

function sitemapXml(urls) {
  const today = new Date().toISOString().split('T')[0]
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  for (const { loc, pr } of urls) xml += `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${pr}</priority>\n  </url>\n`
  xml += '</urlset>'
  return xml
}

async function tableExists(conn, db, table) {
  const [r] = await conn.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME=? LIMIT 1`, [db, table])
  return r.length > 0
}

async function main() {
  try { await access(DIST) } catch { console.error('[prerender-catalog] no dist/ — skipping'); return }
  if (!process.env.DB_HOST || !process.env.DB_USER) { console.warn('[prerender-catalog] no DB env — skipping'); return }

  const base = { host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: process.env.DB_PORT || 3306, connectTimeout: 10000 }
  const urls = []
  let nSets = 0, nCards = 0, nPlayers = 0
  const hubSports = []

  for (const sport of SPORT_MAP) {
    let conn
    try {
      conn = await mysql.createConnection({ ...base, database: sport.db })
      const sportSlug = sport.key.toLowerCase()

      // ── Set pages (#2709): meaningful sets only, bounded. ──
      const [sets] = await conn.query(
        `SELECT id, SetName, Name, Year, Brand, TotalCards, TotalValue, Link, catalog_status
           FROM \`${sport.table}\`
          WHERE (SetName IS NOT NULL AND SetName <> '')
            AND (catalog_status <> 'none' OR TotalValue > 0 OR PriceInfo = 1)
          ORDER BY (catalog_status <> 'none') DESC, TotalValue DESC
          LIMIT ${SETS_PER_SPORT}`
      ).catch(() => [[]])

      // ── Card catalog (#2707): only if this sport has a Cards table. ──
      const hasCards = await tableExists(conn, sport.db, 'Cards').catch(() => false)
      const cardsBySet = new Map()
      let cards = []
      if (hasCards) {
        const [rows] = await conn.query(
          `SELECT id, set_id, SetName, Year, Number, Name, Team, CardType, Variation,
                  pricecharting_id, sportscardspro_id, loose_price, grade9_price, psa10_price,
                  retail_loose_sell, sales_volume
             FROM Cards
            WHERE Name IS NOT NULL AND Name <> ''
            ORDER BY set_id, CAST(Number AS SIGNED), Number
            LIMIT ${MAX_CARDS_PER_SPORT}`
        ).catch(() => [[]])
        cards = rows
        for (const c of cards) {
          if (!cardsBySet.has(c.set_id)) cardsBySet.set(c.set_id, [])
          cardsBySet.get(c.set_id).push(c)
        }
      }

      if (!sets.length && !cards.length) { await conn.end(); continue }

      // Always include any set that has catalogued cards (even if it isn't in
      // the top-N by value) so card→set links never dangle; merge + dedup.
      const haveSetIds = new Set(sets.map(s => s.id))
      const cardSetIds = [...cardsBySet.keys()].filter(id => id != null && !haveSetIds.has(id))
      if (cardSetIds.length) {
        const [extra] = await conn.query(
          `SELECT id, SetName, Name, Year, Brand, TotalCards, TotalValue, Link, catalog_status
             FROM \`${sport.table}\` WHERE id IN (${cardSetIds.map(() => '?').join(',')})`, cardSetIds
        ).catch(() => [[]])
        sets.push(...extra)
      }
      // set_id → real SetName (the Cards table's own SetName is often blank).
      const setById = new Map(sets.map(s => [s.id, s]))
      hubSports.push({ key: sportSlug, label: sport.label, icon: sport.icon, sets: sets.length, cards: cards.length })
      const setIndexLinks = []

      // Write set pages
      for (const s of sets) {
        const sId = s.id
        const name = s.SetName
        const canonical = `${BASE_URL}/set/${sportSlug}/${sId}-${slug(name)}/`
        const setCards = cardsBySet.get(sId) || []
        const cardList = setCards.length
          ? `<h2>Cards in this set (${setCards.length})</h2><div class="grid">${setCards.slice(0, 200).map(c =>
              `<a class="card" href="${BASE_URL}/card/${sportSlug}/${c.id}-${slug(`${c.Name} ${c.Number || ''}`)}/">${esc(c.Name)}${c.Number ? ` <span class="meta">#${esc(c.Number)}</span>` : ''}${money(c.loose_price) ? `<br><span class="meta">${money(c.loose_price)}</span>` : ''}</a>`
            ).join('')}</div>`
          : ''
        const facts = [
          s.Year && `<span class="pill">${esc(s.Year)}</span>`,
          s.Brand && `<span class="pill">${esc(s.Brand)}</span>`,
          s.TotalCards && `${Number(s.TotalCards)} cards`,
          money(s.TotalValue) && `set value ${money(s.TotalValue)}`,
        ].filter(Boolean).join(' · ')
        const bodyHtml = `<div class="crumbs"><a href="${BASE_URL}/catalog/">Catalog</a> › <a href="${BASE_URL}/catalog/${sportSlug}/">${esc(sport.label)}</a> › ${esc(name)}</div>
<h1>${esc(name)}</h1>
<p class="meta">${facts}</p>
<p>${esc(name)} ${sport.label.toLowerCase()} cards — checklist, card values and set details on ${SITE_NAME}.</p>
${s.Link ? `<p class="meta">Reference: <a href="${esc(s.Link)}" rel="nofollow noopener">Beckett set listing</a></p>` : ''}
${cardList}`
        await write(`set/${sportSlug}/${sId}-${slug(name)}/index.html`, layout({
          title: `${name} — Checklist & Values · ${SITE_NAME}`,
          description: `${name} ${sport.label} set: ${s.TotalCards ? `${Number(s.TotalCards)} cards, ` : ''}checklist, card values and details.`,
          canonical,
          cta: { href: `${BASE_URL}/?tab=setexplorer`, label: 'Explore this set in CardSparky →' },
          jsonLd: [{
            '@context': 'https://schema.org', '@type': 'CollectionPage', name,
            url: canonical, about: `${sport.label} trading card set`,
            ...(setCards.length ? { hasPart: setCards.slice(0, 50).map(c => ({ '@type': 'Product', name: `${c.Name}${c.Number ? ` #${c.Number}` : ''}` })) } : {}),
          }],
          bodyHtml,
        }))
        urls.push({ loc: canonical, pr: '0.6' })
        setIndexLinks.push(`<a class="card" href="${canonical}">${esc(name)}${s.Year ? ` <span class="meta">${esc(s.Year)}</span>` : ''}</a>`)
        nSets++
      }

      // Per-sport catalog index (links to this sport's set pages).
      await write(`catalog/${sportSlug}/index.html`, layout({
        title: `${sport.label} Card Sets & Values · ${SITE_NAME}`,
        description: `Browse ${sport.label} trading card sets, checklists and market values on ${SITE_NAME}.`,
        canonical: `${BASE_URL}/catalog/${sportSlug}/`,
        bodyHtml: `<div class="crumbs"><a href="${BASE_URL}/catalog/">Catalog</a> › ${esc(sport.label)}</div>
<h1>${esc(sport.icon)} ${esc(sport.label)} Card Sets</h1>
<p class="meta">${setIndexLinks.length} sets${cards.length ? ` · ${cards.length} cards catalogued` : ''}.</p>
<div class="grid">${setIndexLinks.join('') || '<p class="meta">No sets catalogued yet.</p>'}</div>`,
        jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${sport.label} Card Sets`, url: `${BASE_URL}/catalog/${sportSlug}/` }],
      }))
      urls.push({ loc: `${BASE_URL}/catalog/${sportSlug}/`, pr: '0.6' })

      // Write card pages (#2707)
      for (const c of cards) {
        const setRow = setById.get(c.set_id)
        const setName = c.SetName || setRow?.SetName || ''
        const title = `${c.Name}${c.Number ? ` #${c.Number}` : ''}${setName ? ` ${setName}` : ''}`.trim()
        const canonical = `${BASE_URL}/card/${sportSlug}/${c.id}-${slug(`${c.Name} ${c.Number || ''}`)}/`
        const price = money(c.loose_price)
        const rows = [
          ['Ungraded', money(c.loose_price)],
          ['Grade 9', money(c.grade9_price)],
          ['PSA 10', money(c.psa10_price)],
          ['Retail (sell)', money(c.retail_loose_sell)],
        ].filter(r => r[1])
        const priceTable = rows.length
          ? `<h2>Market values</h2><table><tbody>${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table><p class="meta">Values from ${c.sportscardspro_id ? 'SportsCardsPro' : 'PriceCharting'}${c.sales_volume ? ` · ${c.sales_volume} recent sales` : ''}.</p>`
          : '<p class="meta">Market value not yet available for this card.</p>'
        const setLink = (c.set_id && setRow) ? `${BASE_URL}/set/${sportSlug}/${c.set_id}-${slug(setName)}/` : null
        const playerLink = `${BASE_URL}/player/${sportSlug}/${slug(c.Name)}/`
        const bodyHtml = `<div class="crumbs"><a href="${BASE_URL}/catalog/">Catalog</a> › <a href="${BASE_URL}/catalog/${sportSlug}/">${esc(sport.label)}</a>${setLink ? ` › <a href="${setLink}">${esc(setName)}</a>` : ''}</div>
<h1>${esc(title)}</h1>
<p class="meta">${[c.Year, c.Team, c.CardType, c.Variation].filter(Boolean).map(esc).join(' · ')}</p>
${priceTable}
<p><a href="${playerLink}">More ${esc(c.Name)} cards</a>${setLink ? ` · <a href="${setLink}">Full ${esc(setName)} checklist</a>` : ''}</p>`
        await write(`card/${sportSlug}/${c.id}-${slug(`${c.Name} ${c.Number || ''}`)}/index.html`, layout({
          title: `${title} — Value & Details · ${SITE_NAME}`,
          description: `${title}: current market value${price ? ` (${price} ungraded)` : ''}, grade-tier prices and details on ${SITE_NAME}.`,
          canonical,
          cta: { href: `${BASE_URL}/?tab=search`, label: 'Track this card in CardSparky →' },
          jsonLd: [{
            '@context': 'https://schema.org', '@type': 'Product', name: title,
            category: `${sport.label} trading card`, sku: String(c.id),
            ...(price ? { offers: { '@type': 'Offer', price: Number(c.loose_price), priceCurrency: 'USD', availability: 'https://schema.org/InStock' } } : {}),
          }],
          bodyHtml,
        }))
        urls.push({ loc: canonical, pr: '0.5' })
        nCards++
      }

      // Write player pages (#2709) — aggregate the sport's Cards by player.
      if (cards.length) {
        const byPlayer = new Map()
        for (const c of cards) {
          const key = slug(c.Name)
          if (!byPlayer.has(key)) byPlayer.set(key, { name: c.Name, cards: [] })
          byPlayer.get(key).cards.push(c)
        }
        let pcount = 0
        for (const [key, p] of byPlayer) {
          if (pcount >= MAX_PLAYERS_PER_SPORT) break
          const canonical = `${BASE_URL}/player/${sportSlug}/${key}/`
          const list = p.cards.slice(0, 200).map(c => {
            const sn = c.SetName || setById.get(c.set_id)?.SetName || ''
            return `<a class="card" href="${BASE_URL}/card/${sportSlug}/${c.id}-${slug(`${c.Name} ${c.Number || ''}`)}/">${esc(sn)} ${c.Number ? `#${esc(c.Number)}` : ''}${money(c.loose_price) ? `<br><span class="meta">${money(c.loose_price)}</span>` : ''}</a>`
          }).join('')
          const bodyHtml = `<div class="crumbs"><a href="${BASE_URL}/catalog/">Catalog</a> › <a href="${BASE_URL}/catalog/${sportSlug}/">${esc(sport.label)}</a> › ${esc(p.name)}</div>
<h1>${esc(p.name)} — Cards & Values</h1>
<p class="meta">${p.cards.length} ${sport.label.toLowerCase()} card${p.cards.length === 1 ? '' : 's'} tracked on ${SITE_NAME}.</p>
<div class="grid">${list}</div>`
          await write(`player/${sportSlug}/${key}/index.html`, layout({
            title: `${p.name} ${sport.label} Cards & Values · ${SITE_NAME}`,
            description: `${p.name} ${sport.label} cards: checklist and current market values on ${SITE_NAME}.`,
            canonical,
            cta: { href: `${BASE_URL}/?tab=search`, label: `Find ${p.name} cards in CardSparky →` },
            jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${p.name} ${sport.label} Cards`, url: canonical }],
            bodyHtml,
          }))
          urls.push({ loc: canonical, pr: '0.5' })
          nPlayers++; pcount++
        }
      }
      await conn.end()
    } catch (e) {
      console.warn(`[prerender-catalog] ${sport.label}: ${e.message}`)
      if (conn) try { await conn.end() } catch { /* ignore */ }
    }
  }

  // Catalog hub index
  const hubCards = hubSports.map(s =>
    `<a class="card" href="${BASE_URL}/catalog/${s.key}/"><strong>${esc(s.icon)} ${esc(s.label)}</strong><br><span class="meta">${s.sets} sets${s.cards ? ` · ${s.cards} cards` : ''}</span></a>`
  ).join('')
  await write('catalog/index.html', layout({
    title: `Card Catalog — Sets, Cards & Values · ${SITE_NAME}`,
    description: `Browse trading card sets, cards and market values across every sport on ${SITE_NAME}.`,
    canonical: `${BASE_URL}/catalog/`,
    bodyHtml: `<h1>Card Catalog</h1><p class="meta">Sets, cards and current market values across every sport.</p><div class="grid">${hubCards}</div>`,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${SITE_NAME} Card Catalog`, url: `${BASE_URL}/catalog/` }],
  }))
  urls.push({ loc: `${BASE_URL}/catalog/`, pr: '0.7' })

  // Per-sport catalog index (sets list)
  // (kept lightweight — links are already in each set/card page + sitemap)

  // Sitemaps + index + robots
  await writeFile(join(DIST, 'sitemap-catalog.xml'), sitemapXml(urls), 'utf8')
  const idx = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${BASE_URL}/sitemap-catalog.xml</loc></sitemap>
  <sitemap><loc>${BASE_URL}/sitemap-learn.xml</loc></sitemap>
</sitemapindex>`
  await writeFile(join(DIST, 'sitemap.xml'), idx, 'utf8')
  await writeFile(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE_URL}/sitemap.xml\n`, 'utf8')

  console.log(`[prerender-catalog] wrote ${nSets} set + ${nCards} card + ${nPlayers} player pages + catalog hub; sitemap-catalog.xml, sitemap.xml index, robots.txt`)
}

main().catch((e) => { console.warn(`[prerender-catalog] non-fatal: ${e.message}`); process.exit(0) })
