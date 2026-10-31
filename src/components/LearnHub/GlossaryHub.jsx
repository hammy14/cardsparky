import { useState, useMemo } from 'react'
import { PageHeader } from '../MainLayout'

// Unified glossary — merges sports-card and buy/sell terminology into one
// searchable, categorized reference. Each term has an id for deep-linking.
const TERMS = [
  { term: 'Base Card', cat: 'General', def: 'A standard card from a set, without parallels, inserts, or autographs.' },
  { term: 'Parallel', cat: 'General', def: 'A variant of a base card with a different color, foil, or finish, usually rarer.' },
  { term: 'Insert', cat: 'General', def: 'A special card inserted into packs at a set ratio, separate from the base set.' },
  { term: 'Rookie Card (RC)', cat: 'General', def: "A player's first officially licensed card, typically the most sought-after." },
  { term: 'Serial Numbered', cat: 'General', def: 'A card stamped with its number out of a limited print run (e.g., 12/99).' },
  { term: 'Refractor', cat: 'General', def: 'A Chrome card with a reflective, rainbow-like finish.' },
  { term: 'Short Print (SP)', cat: 'General', def: 'A card printed in lower quantities than the rest of the set.' },
  { term: 'Patch / Relic', cat: 'General', def: 'A card containing a piece of game-worn memorabilia such as jersey or bat.' },
  { term: 'Autograph (Auto)', cat: 'General', def: 'A card signed by the player, either on-card or via a sticker.' },
  { term: 'Wax / Sealed', cat: 'General', def: 'Unopened product (packs, boxes, cases) still in factory packaging.' },
  { term: 'Hobby Box', cat: 'General', def: 'A box sold through hobby shops, usually with better hit odds than retail.' },
  { term: 'Centering', cat: 'Condition', def: 'How evenly the image sits within the borders; a key grading factor.' },
  { term: 'Surface', cat: 'Condition', def: 'The condition of the card face — scratches, print lines, and gloss.' },
  { term: 'Corners', cat: 'Condition', def: 'The sharpness of the four corners; rounding or fraying lowers the grade.' },
  { term: 'Edges', cat: 'Condition', def: 'The condition of the card edges; chipping or whitening lowers the grade.' },
  { term: 'Crease', cat: 'Condition', def: 'A bend or fold line in the card that significantly reduces value.' },
  { term: 'Print Line', cat: 'Condition', def: 'A manufacturing defect appearing as a line on the card surface.' },
  { term: 'Gem Mint', cat: 'Grading', def: 'The top condition tier (grade 10) — virtually flawless.' },
  { term: 'PSA', cat: 'Grading', def: 'Professional Sports Authenticator — the most recognized grading company.' },
  { term: 'BGS', cat: 'Grading', def: 'Beckett Grading Services — known for subgrades and strong vintage grading.' },
  { term: 'SGC', cat: 'Grading', def: 'Sportscard Guaranty — popular for vintage, black-core holders.' },
  { term: 'CGC', cat: 'Grading', def: 'Certified Guaranty Company (CGC Cards) — grader that absorbed CSG.' },
  { term: 'Subgrade', cat: 'Grading', def: 'An individual grade for centering, corners, edges, or surface (BGS).' },
  { term: 'Population (Pop) Report', cat: 'Grading', def: 'Data on how many copies of a card exist at each grade.' },
  { term: 'Slab', cat: 'Grading', def: 'The sealed, tamper-evident holder a graded card is encased in.' },
  { term: 'Crossover', cat: 'Grading', def: 'Submitting a card graded by one company to be reholdered by another.' },
  { term: 'Comp', cat: 'Buying', def: 'A comparable recent sale used to estimate a card\'s market value.' },
  { term: 'Sold Listings', cat: 'Buying', def: 'Completed sales (e.g., on eBay) used as the truest price signal.' },
  { term: 'FMV', cat: 'Buying', def: 'Fair Market Value — the price a card would reasonably sell for.' },
  { term: 'Group Break', cat: 'Buying', def: 'A shared box/case opening where buyers purchase teams or spots.' },
  { term: 'Bid Shilling', cat: 'Buying', def: 'Illegitimately inflating auction bids; a practice to avoid.' },
  { term: 'PWE', cat: 'Selling', def: 'Plain White Envelope — a cheap shipping method for low-value cards.' },
  { term: 'BMWT', cat: 'Selling', def: 'Bubble Mailer With Tracking — safer shipping for mid/high-value cards.' },
  { term: 'Consignment', cat: 'Selling', def: 'Letting a third party sell your cards for a fee/percentage.' },
  { term: 'Vault', cat: 'Selling', def: 'A service that stores your cards and enables instant digital sales.' },
  { term: 'Final Value Fee', cat: 'Selling', def: 'The commission a marketplace charges on a completed sale.' },
  { term: 'ROI', cat: 'Selling', def: 'Return on Investment — profit relative to what you paid.' },
  { term: 'Flip', cat: 'Selling', def: 'Buying a card and reselling it quickly for profit.' },
  { term: 'Ripping', cat: 'General', def: 'Opening packs/boxes of cards.' },
  { term: 'Chasing', cat: 'General', def: 'Actively trying to acquire a specific card or set.' },
]

const CATS = ['All', 'General', 'Condition', 'Grading', 'Buying', 'Selling']

function slug(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, '-') }

export default function GlossaryHub() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return TERMS
      .filter(t => cat === 'All' || t.cat === cat)
      .filter(t => !query || t.term.toLowerCase().includes(query) || t.def.toLowerCase().includes(query))
      .sort((a, b) => a.term.localeCompare(b.term))
  }, [q, cat])

  return (
    <div>
      <PageHeader title="📖 Card Glossary" subtitle="Sports-card and buy/sell terminology in one place." />
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search terms..."
          value={q}
          onChange={e => setQ(e.target.value)}
          aria-label="Search glossary"
          style={{ padding: '0.5rem 0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--card)', color: 'var(--text)', minWidth: 220 }}
        />
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {CATS.map(c => (
            <button
              key={c}
              onClick={() => setCat(c)}
              style={{ padding: '0.35rem 0.7rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, background: cat === c ? 'var(--blue)' : 'var(--card)', color: cat === c ? 'white' : 'var(--text-muted)' }}
            >
              {c}
            </button>
          ))}
        </div>
        <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{filtered.length} term{filtered.length === 1 ? '' : 's'}</span>
      </div>

      <div className="opp-section">
        {filtered.length === 0 ? (
          <div className="opp-empty" style={{ padding: '1.5rem' }}>No terms match "{q}".</div>
        ) : (
          <dl style={{ margin: 0, padding: '1rem 1.5rem' }}>
            {filtered.map(t => (
              <div key={t.term} id={`term-${slug(t.term)}`} style={{ padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
                <dt style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {t.term}
                  <span className="badge" style={{ fontSize: '0.65rem', background: 'var(--gray-100)', color: 'var(--text-muted)' }}>{t.cat}</span>
                </dt>
                <dd style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{t.def}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  )
}
