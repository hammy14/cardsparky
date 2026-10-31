import ComparisonTable from './ComparisonTable'

// Pricing/turnaround verified July 2026 from public sources (PSA, SGC, CGC, TAG,
// Degree sites and grading-cost trackers). The grading market is volatile — PSA's
// Value-tier pause (started June 2026) is still in effect with a growing backlog
// (10M+ cards), and TAG closed lower tiers (May 2026). ALWAYS verify current
// pricing and open tiers on each grader's site before submitting.
const COMPANIES = [
  { name: 'PSA', founded: '1991', cheapest: 'Regular $79.99/card (Value tiers still paused since June 2026)', range: '$79.99–$599+', turnaround: '~40–60 business days (Regular)', scale: '1–10', best: 'Highest resale premium for most modern & vintage cards', notes: 'Industry leader; backlog 10M+ cards as of mid-2026.' },
  { name: 'SGC', founded: '1998', cheapest: '~$9/card (TCG) value tier', range: '$9–$150+', turnaround: 'Fast (days–weeks)', scale: '1–10', best: 'Best value + speed; popular for vintage', notes: 'Black-core holder; acquired by PSA parent (Collectors) in 2024, operates independently.' },
  { name: 'CGC Cards', founded: '2020', cheapest: 'Bulk tiers (low $)', range: '$15–$150+', turnaround: '~65–120 working days', scale: '1–10 (subgrades avail.)', best: 'Strongest independent option for TCG', notes: 'Absorbed CSG; growing share.' },
  { name: 'BGS', founded: '1999', cheapest: 'Base tiers', range: '$20–$300+', turnaround: 'Weeks–months', scale: '1–10 + subgrades', best: 'Subgrades & coveted Black Label', notes: 'Beckett; favored for modern w/ subgrades.' },
  { name: 'TAG', founded: '2022', cheapest: 'Priority/Walkthrough only (lower tiers closed May 2026)', range: '~$19 (when open)–$5,000 (walkthrough)', turnaround: '~30–45 business days', scale: '1–10 (AI/optical)', best: 'AI/computer-vision grading with detailed reports', notes: 'Capacity-limited in 2026.' },
  { name: 'Degree', founded: '2023', cheapest: '$10/card (first submission, 5 cards for $50)', range: '$10–$50+/card', turnaround: '~27 business days (Standard); rush options to ~3 days', scale: '1–11 (incl. subgrades)', best: 'Budget-to-mid grading with a transparent, stricter top-end scale', notes: 'AI-assisted analysis on every card; unique 11-point scale with selective 10/11 grades.' },
  { name: 'Arena Club', founded: '2022', cheapest: 'Per-card tiers', range: 'Varies', turnaround: 'Varies', scale: '1–10 + subgrades', best: 'Digital showroom + vault model', notes: 'Co-founded by Derek Jeter; vault/retrieval fees apply.' },
  { name: 'HGA', founded: '2020', cheapest: 'Per-card tiers', range: 'Varies', turnaround: 'Varies', scale: '1–10', best: 'Custom slabs', notes: 'Smaller market/resale presence.' },
  { name: 'ISA', founded: '2020', cheapest: 'Low per-card', range: 'Varies', turnaround: 'Varies', scale: '1–10', best: 'Budget option', notes: 'Smaller resale market.' },
]

const COLUMNS = [
  { key: 'name', label: 'Company', sortable: true },
  { key: 'cheapest', label: 'Cheapest open tier' },
  { key: 'range', label: 'Price range' },
  { key: 'turnaround', label: 'Turnaround' },
  { key: 'best', label: 'Best for', minWidth: 200 },
]

export default function GradingCompaniesCompare() {
  return (
    <div>
      <div style={{ padding: '0.25rem 0 1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        ⏱ Verified July 2026. The grading market is volatile (PSA's Value-tier pause remains in effect; TAG closed lower tiers). <strong>Verify current pricing and open tiers on each grader's site before submitting.</strong>
      </div>

      <ComparisonTable columns={COLUMNS} rows={COMPANIES} titleKey="name" />

      <div style={{ marginTop: '1.25rem', padding: '1rem 1.25rem', background: 'rgba(2,113,235,0.06)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem' }}>
        <strong>When to use which:</strong> <em>PSA</em> for max resale on key cards; <em>SGC</em> for value/speed and vintage; <em>CGC</em> for TCG; <em>BGS</em> when you want subgrades/Black Label; <em>TAG</em> for AI-graded reports; <em>Degree</em> for budget-to-mid cards with AI analysis and a stricter, more selective top-end scale. Only grade when the graded value clearly beats the raw value plus grading + shipping cost.
      </div>
    </div>
  )
}
