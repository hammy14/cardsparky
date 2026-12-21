import { useState } from 'react'
import { PageHeader } from '../components/MainLayout'

export default function BeginnerRoadmapPage() {
  const paths = [
    {
      id: 'collector',
      title: '🏆 Personal Collector',
      subtitle: 'Build a meaningful collection',
      description: 'You love the hobby and want to collect cards of your favorite players, teams, or eras. Your goal is to enjoy the cards and build a collection you\'re proud of.',
      color: '#1b2a6b',
      benefits: [
        'Focus on players/teams you love',
        'Collect at your own pace',
        'Build long-term value',
        'Enjoy the hobby without pressure',
        'Connect with other collectors'
      ],
      steps: [
        {
          num: 1,
          title: 'Pick Your Focus',
          desc: 'Choose a sport, player, team, or era that excites you. This keeps collecting fun and focused.'
        },
        {
          num: 2,
          title: 'Set a Monthly Budget',
          desc: 'Decide how much you can spend per month. Start small ($20-50) and adjust as you go.'
        },
        {
          num: 3,
          title: 'Learn the Basics',
          desc: 'Understand card types, parallels, grading, and where to buy. Knowledge prevents costly mistakes.'
        },
        {
          num: 4,
          title: 'Buy Smart',
          desc: 'Focus on singles instead of packs. Check comps before buying. Build your collection strategically.'
        },
        {
          num: 5,
          title: 'Store Properly',
          desc: 'Protect your cards with penny sleeves and top loaders. Good storage preserves value.'
        },
        {
          num: 6,
          title: 'Enjoy & Connect',
          desc: 'Share your collection, join communities, and enjoy the hobby with other collectors.'
        }
      ],
      resources: [
        'Card Collecting 101',
        'Storage & Protection Guide',
        'Glossary of Terms',
        'Where to Buy Guide'
      ]
    },
    {
      id: 'investor',
      title: '💰 Investment Flipper',
      subtitle: 'Buy low, sell high for profit',
      description: 'You want to make money by identifying undervalued cards, buying at the right price, and selling into demand. This requires research, timing, and discipline.',
      color: '#10b981',
      benefits: [
        'Potential for significant returns',
        'Develop valuable market skills',
        'Turn hobby into income',
        'Learn business fundamentals',
        'Build financial literacy'
      ],
      steps: [
        {
          num: 1,
          title: 'Learn the Market',
          desc: 'Understand pricing, comps, and market trends. Know what cards are undervalued.'
        },
        {
          num: 2,
          title: 'Identify Opportunities',
          desc: 'Find cards with upside potential. Look for player hype, rookie classes, and market gaps.'
        },
        {
          num: 3,
          title: 'Buy at the Right Price',
          desc: 'Never overpay. Always check recent comps. Account for all fees before buying.'
        },
        {
          num: 4,
          title: 'Account for All Costs',
          desc: 'Factor in grading costs, platform fees, shipping, and taxes. Know your true profit margin.'
        },
        {
          num: 5,
          title: 'Sell into Demand',
          desc: 'Time your sales around player performance, awards, and market peaks. Use auctions or fixed-price listings strategically.'
        },
        {
          num: 6,
          title: 'Track & Optimize',
          desc: 'Keep detailed records. Track wins and losses. Refine your strategy based on results.'
        }
      ],
      resources: [
        'How to Flip Cards Hub',
        'ROI Calculator Tool',
        'Timing Guide for Flipping',
        'Profit Examples & Case Studies',
        'Taxes & Recordkeeping Guide'
      ]
    },
    {
      id: 'hybrid',
      title: '⚖️ Hybrid Collector-Investor',
      subtitle: 'Collect what you love + flip for profit',
      description: 'You want the best of both worlds: collect cards you love while also making strategic investments. This balanced approach lets you enjoy the hobby and build wealth.',
      color: '#f59e0b',
      benefits: [
        'Enjoy collecting + make money',
        'Reduce risk through diversification',
        'Build a valuable collection',
        'Generate income from hobby',
        'Stay engaged and motivated'
      ],
      steps: [
        {
          num: 1,
          title: 'Split Your Budget',
          desc: '70% for cards you love, 30% for investment flips. Adjust the ratio to your preference.'
        },
        {
          num: 2,
          title: 'Collect Your Passion',
          desc: 'Build your core collection of favorite players/teams. This is your "keeper" portfolio.'
        },
        {
          num: 3,
          title: 'Identify Flip Opportunities',
          desc: 'Look for undervalued cards with upside potential. These are your "trading" cards.'
        },
        {
          num: 4,
          title: 'Buy Smart on Both Sides',
          desc: 'Check comps for everything. Never overpay, whether collecting or flipping.'
        },
        {
          num: 5,
          title: 'Sell Flips, Keep Keepers',
          desc: 'Sell your flip cards when they hit your target price. Hold your keeper collection long-term.'
        },
        {
          num: 6,
          title: 'Reinvest Profits',
          desc: 'Use flip profits to buy more keeper cards or fund new flips. Grow both sides of your portfolio.'
        }
      ],
      resources: [
        'How to Flip Cards Hub',
        'Card Collecting 101',
        'ROI Calculator Tool',
        'Pricing & Comps Tutorial',
        'Profit Examples & Case Studies'
      ]
    }
  ]

  const [active, setActive] = useState(paths[0].id)
  const selectedPathData = paths.find(p => p.id === active) || paths[0]

  return (
    <div>
      <PageHeader 
        title="🚀 Beginner Roadmap" 
        subtitle="Choose your path and start your trading card journey"
      />

      <div style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginBottom: '0.5rem' }}>What's Your Goal?</h2>
        <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
          Trading card collecting means different things to different people. Pick the path that matches your goals — switch tabs anytime.
        </p>
      </div>

      {/* Goals as sub-tabs */}
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }} aria-label="Roadmap goals">
        {paths.map(p => (
          <button key={p.id} className={`sub-tab ${active === p.id ? 'sub-tab-active' : ''}`}
            onClick={() => setActive(p.id)} aria-current={active === p.id ? 'page' : undefined}>
            {p.title}
          </button>
        ))}
      </nav>

      <div>
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: selectedPathData.color, marginBottom: '0.5rem' }}>
              {selectedPathData.title}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-base)' }}>
              {selectedPathData.description}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>✨ Key Benefits</h3>
              <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8' }}>
                {selectedPathData.benefits.map((benefit, i) => (
                  <li key={i}>{benefit}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>📚 Recommended Resources</h3>
              <ul style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8' }}>
                {selectedPathData.resources.map((resource, i) => (
                  <li key={i} style={{ color: 'var(--brand)', fontWeight: '500' }}>
                    {resource}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>🎯 Your Roadmap: 6 Steps to Success</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
              {selectedPathData.steps.map((step, i) => (
                <div
                  key={i}
                  style={{
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '1.25rem',
                    display: 'grid',
                    gridTemplateColumns: '60px 1fr',
                    gap: '1rem',
                    alignItems: 'start'
                  }}
                >
                  <div
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '50%',
                      background: selectedPathData.color,
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.25rem',
                      fontWeight: '700',
                      flexShrink: 0
                    }}
                  >
                    {step.num}
                  </div>
                  <div>
                    <h4 style={{ marginBottom: '0.25rem', color: 'var(--text)' }}>
                      {step.title}
                    </h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', lineHeight: '1.6' }}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: 'rgba(27,42,107,0.08)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '0.75rem' }}>🚀 Ready to Get Started?</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.6', marginBottom: '1rem' }}>
              Now that you've chosen your path, here's what to do next:
            </p>
            <ol style={{ paddingLeft: '1.25rem', color: 'var(--text)', lineHeight: '1.8' }}>
              <li>Read the recommended resources above</li>
              <li>Check out the <strong>Glossary of Terms</strong> to learn the lingo</li>
              <li>Review the <strong>Where to Buy Guide</strong> to find the best marketplaces</li>
              <li>Set your monthly budget and pick your focus</li>
              <li>Make your first purchase using what you've learned</li>
              <li>Join our community to share your journey and learn from others</li>
            </ol>
          </div>

          <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid #22c55e', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', color: '#22c55e' }}>💡 Pro Tip</h3>
            <p style={{ color: 'var(--text)', lineHeight: '1.6' }}>
              The most successful collectors start with a clear focus (one sport, one player, or one era) and learn deeply before expanding. Avoid the temptation to collect everything at once. Focus beats breadth every time.
            </p>
          </div>
      </div>
    </div>
  )
}
