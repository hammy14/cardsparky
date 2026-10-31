import { useState } from 'react'
import { PageHeader } from '../components/MainLayout'

const SPORTS_PRODUCTS = {
  baseball: {
    name: 'Baseball',
    icon: '⚾',
    description: 'MLB trading cards - the most established and collectible sport',
    products: [
      {
        name: 'Topps Series 1 & 2',
        manufacturer: 'Topps',
        type: 'Flagship',
        description: 'The most iconic baseball set. Released annually in two series. Great for beginners.',
        why: 'Most recognizable, highest print run, affordable, good rookie cards',
        price: '$3-5 per pack',
        rookie: 'Yes - includes rookie cards'
      },
      {
        name: 'Topps Chrome',
        manufacturer: 'Topps',
        type: 'Premium',
        description: 'Chrome finish cards with parallels. More expensive but highly collectible.',
        why: 'Beautiful design, valuable parallels, strong secondary market',
        price: '$5-8 per pack',
        rookie: 'Yes - Chrome rookies are highly sought'
      },
      {
        name: 'Bowman',
        manufacturer: 'Topps',
        type: 'Prospect',
        description: 'Focuses on prospects and young players. Great for finding future stars.',
        why: 'Prospect cards, potential for big returns, exciting young talent',
        price: '$4-6 per pack',
        rookie: 'Yes - prospect rookies'
      },
      {
        name: 'Stadium Club',
        manufacturer: 'Topps',
        type: 'Premium',
        description: 'Premium photography and design. Beautiful cards.',
        why: 'Stunning photography, premium feel, collectible parallels',
        price: '$5-7 per pack',
        rookie: 'Yes'
      }
    ]
  },
  basketball: {
    name: 'Basketball',
    icon: '🏀',
    description: 'NBA trading cards - explosive growth in recent years',
    products: [
      {
        name: 'Panini Prizm',
        manufacturer: 'Panini',
        type: 'Flagship',
        description: 'The most popular modern basketball set. Prismatic parallels are highly sought.',
        why: 'Most popular, beautiful design, valuable parallels, strong market',
        price: '$4-6 per pack',
        rookie: 'Yes - Prizm rookies are premium'
      },
      {
        name: 'Panini Select',
        manufacturer: 'Panini',
        type: 'Premium',
        description: 'Premium set with unique designs and parallels.',
        why: 'Premium quality, unique designs, valuable parallels',
        price: '$5-8 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Panini Mosaic',
        manufacturer: 'Panini',
        type: 'Premium',
        description: 'Mosaic design with unique parallels. Very collectible.',
        why: 'Unique design, valuable parallels, strong collector base',
        price: '$4-6 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Panini National Treasures',
        manufacturer: 'Panini',
        type: 'High-End',
        description: 'Premium set with autos and relics. Very expensive.',
        why: 'Autographs, relics, premium quality, investment potential',
        price: '$200+ per box',
        rookie: 'Yes - premium rookies'
      }
    ]
  },
  football: {
    name: 'Football',
    icon: '🏈',
    description: 'NFL trading cards - strong collector base',
    products: [
      {
        name: 'Panini Prizm',
        manufacturer: 'Panini',
        type: 'Flagship',
        description: 'The most popular football set. Prismatic parallels are highly sought.',
        why: 'Most popular, beautiful design, valuable parallels, strong market',
        price: '$4-6 per pack',
        rookie: 'Yes - Prizm rookies are premium'
      },
      {
        name: 'Panini Donruss',
        manufacturer: 'Panini',
        type: 'Standard',
        description: 'Classic football set. More affordable than Prizm.',
        why: 'Affordable, good rookies, strong secondary market',
        price: '$2-4 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Panini Select',
        manufacturer: 'Panini',
        type: 'Premium',
        description: 'Premium set with unique designs.',
        why: 'Premium quality, unique designs, valuable parallels',
        price: '$5-8 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Panini National Treasures',
        manufacturer: 'Panini',
        type: 'High-End',
        description: 'Premium set with autos and relics.',
        why: 'Autographs, relics, premium quality, investment potential',
        price: '$200+ per box',
        rookie: 'Yes - premium rookies'
      }
    ]
  },
  hockey: {
    name: 'Hockey',
    icon: '🏒',
    description: 'NHL trading cards - strong collector base',
    products: [
      {
        name: 'Upper Deck Series 1 & 2',
        manufacturer: 'Upper Deck',
        type: 'Flagship',
        description: 'The official NHL set. Great for beginners.',
        why: 'Official license, good rookies, affordable, strong market',
        price: '$3-5 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Upper Deck Young Guns',
        manufacturer: 'Upper Deck',
        type: 'Rookie',
        description: 'Focuses on rookie cards. Highly collectible.',
        why: 'Rookie-focused, valuable cards, strong collector base',
        price: '$4-6 per pack',
        rookie: 'Yes - Young Guns rookies are iconic'
      },
      {
        name: 'Upper Deck SP Authentic',
        manufacturer: 'Upper Deck',
        type: 'Premium',
        description: 'Premium set with autographs and relics.',
        why: 'Premium quality, autos and relics, valuable parallels',
        price: '$5-8 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Upper Deck The Cup',
        manufacturer: 'Upper Deck',
        type: 'High-End',
        description: 'Premium set with autos and relics. Very expensive.',
        why: 'Autographs, relics, premium quality, investment potential',
        price: '$200+ per box',
        rookie: 'Yes - premium rookies'
      }
    ]
  },
  soccer: {
    name: 'Soccer',
    icon: '⚽',
    description: 'International soccer cards - growing market',
    products: [
      {
        name: 'Topps UEFA Champions League',
        manufacturer: 'Topps',
        type: 'Flagship',
        description: 'Official UEFA Champions League set. Most popular soccer cards.',
        why: 'Official license, international appeal, growing market',
        price: '$3-5 per pack',
        rookie: 'Yes - young player cards'
      },
      {
        name: 'Topps Chrome',
        manufacturer: 'Topps',
        type: 'Premium',
        description: 'Chrome finish soccer cards with parallels.',
        why: 'Beautiful design, valuable parallels, premium feel',
        price: '$5-8 per pack',
        rookie: 'Yes'
      },
      {
        name: 'Panini Adrenalyn XL',
        manufacturer: 'Panini',
        type: 'Standard',
        description: 'Popular soccer card set with game mechanics.',
        why: 'Affordable, fun gameplay, good for collectors',
        price: '$2-4 per pack',
        rookie: 'Yes'
      }
    ]
  }
}

export default function ProductGuideBySportPage() {
  const [selectedSport, setSelectedSport] = useState('baseball')
  const sports = Object.keys(SPORTS_PRODUCTS)
  const currentSport = SPORTS_PRODUCTS[selectedSport]

  return (
    <div>
      <PageHeader 
        title="🏆 Product Guide by Sport" 
        subtitle="Learn which sets matter most for each sport"
      />

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Sport Selection */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Choose a Sport</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            {sports.map(sport => (
              <button
                key={sport}
                onClick={() => setSelectedSport(sport)}
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius)',
                  border: selectedSport === sport ? 'none' : '1px solid var(--border)',
                  background: selectedSport === sport ? 'var(--brand)' : 'var(--card)',
                  color: selectedSport === sport ? 'white' : 'var(--text)',
                  cursor: 'pointer',
                  fontSize: 'var(--text-base)',
                  fontWeight: '600',
                  transition: 'all 0.2s',
                  textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
                  {SPORTS_PRODUCTS[sport].icon}
                </div>
                {SPORTS_PRODUCTS[sport].name}
              </button>
            ))}
          </div>
        </div>

        {/* Sport Description */}
        <div style={{ background: 'rgba(27,42,107,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ margin: '0 0 0.5rem 0', color: 'var(--text)' }}>
            {currentSport.icon} {currentSport.name} Trading Cards
          </h2>
          <p style={{ margin: 0, color: 'var(--text)', lineHeight: '1.6' }}>
            {currentSport.description}
          </p>
        </div>

        {/* Products */}
        <div>
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>Recommended Products</h3>
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {currentSport.products.map((product, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '1.5rem',
                  borderLeft: `4px solid ${product.type === 'Flagship' ? '#1b2a6b' : product.type === 'Premium' ? '#f59e0b' : product.type === 'Rookie' ? '#10b981' : '#e05c4b'}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text)', fontSize: 'var(--text-md)' }}>
                      {product.name}
                    </h4>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                      {product.manufacturer}
                    </p>
                  </div>
                  <span style={{
                    background: product.type === 'Flagship' ? 'rgba(27,42,107,0.1)' : product.type === 'Premium' ? 'rgba(245,158,11,0.1)' : product.type === 'Rookie' ? 'rgba(16,185,129,0.1)' : 'rgba(224,92,75,0.1)',
                    color: product.type === 'Flagship' ? '#1b2a6b' : product.type === 'Premium' ? '#f59e0b' : product.type === 'Rookie' ? '#10b981' : '#e05c4b',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '12px',
                    fontSize: 'var(--text-xs)',
                    fontWeight: '600',
                    textTransform: 'uppercase'
                  }}>
                    {product.type}
                  </span>
                </div>

                <p style={{ margin: '0 0 1rem 0', color: 'var(--text)', lineHeight: '1.6' }}>
                  {product.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <h5 style={{ margin: '0 0 0.5rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                      Why Collect?
                    </h5>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)', lineHeight: '1.6' }}>
                      {product.why}
                    </p>
                  </div>
                  <div>
                    <h5 style={{ margin: '0 0 0.5rem 0', color: 'var(--text)', fontSize: 'var(--text-sm)' }}>
                      Price Range
                    </h5>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)', lineHeight: '1.6' }}>
                      {product.price}
                    </p>
                  </div>
                </div>

                <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                    <strong>Rookie Cards:</strong> {product.rookie}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tips */}
        <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid #22c55e', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: '#22c55e' }}>💡 Pro Tips</h3>
          <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8', margin: 0 }}>
            <li><strong>Start with Flagship sets</strong> - they have the best rookie cards and strongest secondary market</li>
            <li><strong>Learn one sport first</strong> - master one sport before expanding to others</li>
            <li><strong>Buy singles, not packs</strong> - you'll get better value and specific cards you want</li>
            <li><strong>Check release dates</strong> - new sets release throughout the year</li>
            <li><strong>Understand print runs</strong> - flagship sets have higher print runs, making them more affordable</li>
            <li><strong>Focus on rookies</strong> - rookie cards have the most upside potential</li>
          </ul>
        </div>

        {/* Manufacturer Info */}
        <div style={{ background: 'rgba(27,42,107,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '1.5rem' }}>
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--text)' }}>📌 Major Manufacturers</h3>
          <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8', margin: 0 }}>
            <li><strong>Topps</strong> - MLB exclusive license, also produces soccer cards</li>
            <li><strong>Panini</strong> - NBA, NFL, and college sports</li>
            <li><strong>Upper Deck</strong> - NHL exclusive license</li>
            <li><strong>Fanatics</strong> - Expanding into multiple sports</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
