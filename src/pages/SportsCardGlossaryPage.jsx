import { useState, useMemo } from 'react'
import { PageHeader } from '../components/MainLayout'

const GLOSSARY_TERMS = [
  {
    id: 'base-cards',
    term: 'Base Cards',
    icon: '⭐',
    definition: 'The standard cards in any set. These are the most common cards with high print runs and are widely available.',
    details: 'Base cards form the foundation of any set and are typically the most affordable cards to collect. They feature the main design of the set and are great for player collectors.',
    example: '2024 Topps Series 1 base card of Mike Trout',
    category: 'Card Types'
  },
  {
    id: 'parallel',
    term: 'Parallel',
    icon: '🌈',
    definition: 'Alternate versions of base cards with different colors, finishes, or serial numbers. Often rarer and more valuable than base cards.',
    details: 'Parallels are produced in limited quantities and come in various colors (silver, gold, red, etc.). Each parallel color typically has a different print run, making some extremely rare.',
    example: 'Gold Parallel /10 - only 10 copies made',
    category: 'Card Types'
  },
  {
    id: 'insert',
    term: 'Insert',
    icon: '💎',
    definition: 'Special cards included in packs that aren\'t part of the base set. Usually feature unique designs or themes.',
    details: 'Inserts have their own separate checklist and design. They\'re often more visually striking than base cards and can be highly sought after by collectors.',
    example: 'Topps Chrome Black insert card',
    category: 'Card Types'
  },
  {
    id: 'rookie-card',
    term: 'Rookie Card (RC)',
    icon: '🌟',
    definition: 'A player\'s first officially licensed trading card produced during or after their first professional season.',
    details: 'Rookie cards are marked with an official RC logo by major manufacturers. They\'re highly sought after because if the player becomes a star, the value can skyrocket significantly.',
    example: '2023 Topps Update Rookie Card of a new player',
    category: 'Card Types'
  },
  {
    id: 'autograph',
    term: 'Autograph (Auto)',
    icon: '✍️',
    definition: 'Cards signed by the player, either on-card or via a sticker. On-card autos are more desirable.',
    details: 'On-card autographs are signed directly on the card during production. Sticker autos are signed on a sticker that\'s applied to the card. On-card versions command higher prices.',
    example: 'On-card autograph of Patrick Mahomes',
    category: 'Card Types'
  },
  {
    id: 'relic',
    term: 'Relic / Patch',
    icon: '👕',
    definition: 'Cards containing a piece of game-used or player-worn memorabilia embedded in the card.',
    details: 'Relics can include jersey pieces, pants, socks, or other game-worn items. Patches are larger pieces of memorabilia. These add significant value to cards.',
    example: 'Jersey relic card with a piece of game-worn uniform',
    category: 'Card Types'
  },
  {
    id: 'numbered-card',
    term: 'Numbered Card',
    icon: '🔢',
    definition: 'Cards with a printed serial number (e.g., /25 or /10) indicating how many were made. Lower numbers are rarer.',
    details: 'The number indicates the print run. A card numbered /25 means only 25 copies exist. /10 is rarer than /25, and /1 is a one-of-a-kind.',
    example: 'Card numbered /25 (25 copies made)',
    category: 'Card Types'
  },
  {
    id: 'superfractor',
    term: '1-of-1 / Superfractor',
    icon: '1️⃣',
    definition: 'The rarest cards — only one exists in the world. The holy grail for many collectors.',
    details: 'Superfractors are the ultimate chase card. Only one copy is produced, making them extremely valuable. Finding one is a collector\'s dream.',
    example: 'A single 1-of-1 Superfractor card',
    category: 'Card Types'
  },
  {
    id: 'short-print',
    term: 'Short Print (SP)',
    icon: '📉',
    definition: 'Cards produced in smaller quantities than regular base cards, making them harder to find.',
    details: 'Short prints are intentionally produced in lower quantities to create scarcity. They\'re more valuable than regular base cards but not as rare as parallels.',
    example: 'SP rookie variation with alternate photo',
    category: 'Rarity'
  },
  {
    id: 'super-short-print',
    term: 'Super Short Print (SSP)',
    icon: '📉📉',
    definition: 'Cards produced in extremely limited quantities, even rarer than regular short prints.',
    details: 'SSPs are the rarest of the regular production cards. They\'re highly sought after and can be worth significantly more than base cards.',
    example: 'SSP variation with unique design element',
    category: 'Rarity'
  },
  {
    id: 'vintage',
    term: 'Vintage Card',
    icon: '📼',
    definition: 'Trading cards from older sets, typically pre-1980s. Highly collectible and often valuable.',
    details: 'Vintage cards are prized for their age, rarity, and historical significance. Condition is critical for vintage cards as they\'re fragile.',
    example: '1952 Topps Mickey Mantle card',
    category: 'Era'
  },
  {
    id: 'modern',
    term: 'Modern Card',
    icon: '📱',
    definition: 'Trading cards from recent sets, typically 2000s to present. More affordable and easier to find.',
    details: 'Modern cards benefit from better production quality and higher print runs. They\'re more accessible to new collectors.',
    example: '2024 Topps Series 1 card',
    category: 'Era'
  },
  {
    id: 'licensed',
    term: 'Licensed Product',
    icon: '✅',
    definition: 'Official trading cards produced by licensed manufacturers with official league approval.',
    details: 'Licensed products have official logos, player likenesses, and league approval. They\'re the standard for collecting and have better resale value.',
    example: 'Official Topps MLB cards with MLB logo',
    category: 'Licensing'
  },
  {
    id: 'unlicensed',
    term: 'Unlicensed Product',
    icon: '❌',
    definition: 'Cards produced without official league or player approval. Often have limited value.',
    details: 'Unlicensed products may lack official logos or have generic designs. They\'re typically worth less and harder to resell.',
    example: 'Generic sports cards without official branding',
    category: 'Licensing'
  },
  {
    id: 'print-run',
    term: 'Print Run',
    icon: '🖨️',
    definition: 'The total number of copies produced for a specific card or set.',
    details: 'Higher print runs mean more cards in circulation and lower individual card value. Lower print runs create scarcity and higher value.',
    example: 'A set with 1 million print run vs. 100,000 print run',
    category: 'Production'
  },
  {
    id: 'graded',
    term: 'Graded Card',
    icon: '🏆',
    definition: 'A card that has been professionally evaluated and assigned a condition grade by a third-party grader.',
    details: 'Graded cards are sealed in protective cases with a grade (1-10). Grading authenticates the card and protects it while increasing value.',
    example: 'PSA 9 Mint graded card in a slab',
    category: 'Condition'
  },
  {
    id: 'raw',
    term: 'Raw Card',
    icon: '📄',
    definition: 'An ungraded card that has not been professionally evaluated or slabbed.',
    details: 'Raw cards are typically less valuable than graded versions of the same card. They\'re more affordable but lack authentication.',
    example: 'A card still in its original condition without grading',
    category: 'Condition'
  },
  {
    id: 'slab',
    term: 'Slab',
    icon: '🔒',
    definition: 'The protective case that holds a graded card. Also refers to the graded card itself.',
    details: 'Slabs are tamper-evident cases that protect the card and display the grade. They\'re made of hard plastic and designed to preserve the card.',
    example: 'PSA slab with a 9 grade visible on the label',
    category: 'Condition'
  },
  {
    id: 'centering',
    term: 'Centering',
    icon: '⚖️',
    definition: 'How well the image is centered on the card. Off-center cards are worth less.',
    details: 'Perfect centering means equal white borders on all sides. Off-center cards have uneven borders and are considered lower quality.',
    example: 'Card with perfect centering vs. off-center card',
    category: 'Condition'
  },
  {
    id: 'corners',
    term: 'Corners',
    icon: '📐',
    definition: 'The condition of the four corners of the card. Sharp corners indicate better condition.',
    details: 'Rounded or worn corners reduce card value. Sharp, clean corners are a sign of excellent condition.',
    example: 'Sharp corners vs. rounded/worn corners',
    category: 'Condition'
  },
  {
    id: 'edges',
    term: 'Edges',
    icon: '✂️',
    definition: 'The condition of the card\'s edges. Clean edges indicate better condition.',
    details: 'Worn, chipped, or discolored edges reduce value. Clean, sharp edges are desirable.',
    example: 'Clean edges vs. worn/chipped edges',
    category: 'Condition'
  },
  {
    id: 'surface',
    term: 'Surface',
    icon: '🪞',
    definition: 'The condition of the card\'s front and back surface. Scratches or wear reduce value.',
    details: 'Surface quality includes scratches, print spots, and general wear. A clean surface is highly desirable.',
    example: 'Pristine surface vs. surface with scratches',
    category: 'Condition'
  }
]

const CATEGORIES = ['All', 'Card Types', 'Rarity', 'Era', 'Licensing', 'Production', 'Condition']

export default function SportsCardGlossaryPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [expandedTerm, setExpandedTerm] = useState(null)

  const filteredTerms = useMemo(() => {
    return GLOSSARY_TERMS.filter(term => {
      const matchesSearch = term.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           term.definition.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'All' || term.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [searchTerm, selectedCategory])

  return (
    <div>
      <PageHeader 
        title="📚 Sports Card Basics Glossary" 
        subtitle="Learn the terminology every collector needs to know"
      />

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Search Bar */}
        <div style={{ marginBottom: '2rem' }}>
          <input
            type="text"
            placeholder="Search glossary terms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              fontSize: 'var(--text-base)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--card)',
              color: 'var(--text)',
              marginBottom: '1rem'
            }}
          />
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
            Found {filteredTerms.length} of {GLOSSARY_TERMS.length} terms
          </p>
        </div>

        {/* Category Filter */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--text)' }}>Filter by Category</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: 'var(--radius)',
                  border: selectedCategory === cat ? 'none' : '1px solid var(--border)',
                  background: selectedCategory === cat ? 'var(--brand)' : 'var(--card)',
                  color: selectedCategory === cat ? 'white' : 'var(--text)',
                  cursor: 'pointer',
                  fontSize: 'var(--text-sm)',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Glossary Terms */}
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filteredTerms.length > 0 ? (
            filteredTerms.map(term => (
              <div
                key={term.id}
                onClick={() => setExpandedTerm(expandedTerm === term.id ? null : term.id)}
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '1.25rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  borderLeft: `4px solid var(--brand)`
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.boxShadow = 'var(--shadow)'
                  e.currentTarget.style.transform = 'translateX(4px)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
                  e.currentTarget.style.transform = 'translateX(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>{term.icon}</span>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, color: 'var(--text)', fontSize: 'var(--text-md)' }}>
                      {term.term}
                    </h3>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {term.category}
                    </span>
                  </div>
                  <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>
                    {expandedTerm === term.id ? '▼' : '▶'}
                  </span>
                </div>

                <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text)', lineHeight: '1.6' }}>
                  {term.definition}
                </p>

                {expandedTerm === term.id && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                    <div style={{ marginBottom: '0.75rem' }}>
                      <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                        More Details
                      </h4>
                      <p style={{ margin: 0, color: 'var(--text)', fontSize: 'var(--text-sm)', lineHeight: '1.6' }}>
                        {term.details}
                      </p>
                    </div>
                    <div>
                      <h4 style={{ margin: '0.75rem 0 0.25rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                        Example
                      </h4>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)', fontStyle: 'italic' }}>
                        {term.example}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              <p>No terms found matching your search.</p>
            </div>
          )}
        </div>

        {/* Print Guide */}
        <div style={{ background: 'rgba(27,42,107,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--text)' }}>💡 Pro Tips</h3>
          <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8', margin: 0 }}>
            <li>Start by learning the basic card types (base, parallel, insert, rookie)</li>
            <li>Understand condition terms (centering, corners, edges, surface) before buying</li>
            <li>Know the difference between licensed and unlicensed products</li>
            <li>Learn about print runs and rarity to understand card value</li>
            <li>Use this glossary as a reference when shopping or trading</li>
          </ul>
        </div>

        {/* Print Button */}
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button
            onClick={() => window.print()}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--brand)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: 'var(--text-base)',
              fontWeight: '600'
            }}
          >
            🖨️ Print Glossary
          </button>
        </div>
      </div>
    </div>
  )
}
