/**
 * Learn Hub > Grading > Counterfeit Detection (project #132, task #2600).
 *
 * Moved out of Account > Tools. The three areas (Visual Inspection, Documentation
 * Check, Buyer Protection) used to be static cards with no interaction ("nothing
 * happens on click"); here they are real, expandable guidance with actionable
 * detail, cross-linked to Certificate Verification.
 */
import { useState } from 'react';

const SECTIONS = [
  {
    icon: '🔍', title: 'Visual Inspection',
    lead: 'Most fakes fail a careful look before any tool is needed.',
    points: [
      'Print quality: real cards have crisp, continuous dots; fakes often show fuzzy text, visible lines, or a dotted "printer" pattern under magnification.',
      'Card stock & texture: compare thickness and finish to a known-genuine copy of the same set; counterfeits are frequently too thin, too glossy, or too matte.',
      'Color accuracy: fakes drift toward over-saturated or washed-out colors; check foil/refractor patterns against reference images.',
      'Edges & corners: look for layering/peeling on the edge (a sign of a re-skinned or scanned-and-printed fake).',
      'Centering & cut: off-register fronts/backs and rough cuts are red flags.',
    ],
  },
  {
    icon: '📋', title: 'Documentation Check',
    lead: 'For graded/slabbed cards, verify the slab independently of the seller.',
    points: [
      'Verify the certificate number on the grader\'s official database — not a screenshot the seller provides.',
      'Confirm the cert details (player, year, set, grade) match the card in the slab.',
      'Check the label font, hologram, and slab seams against the grader\'s current design.',
      'Confirm serial numbers on numbered cards match the expected print run.',
    ],
    linkLabel: 'Open Certificate Verification →',
    linkSection: 'cert-verification',
  },
  {
    icon: '🛡', title: 'Buyer Protection',
    lead: 'Structure the purchase so you can recover if it is fake.',
    points: [
      'Buy from verified/established sellers with real feedback history.',
      'Use payment methods with buyer protection (avoid irreversible friends-and-family transfers).',
      'Request detailed, well-lit photos of the exact card (front, back, corners) before paying.',
      'Keep records; if a card fails verification, open a dispute promptly within the platform window.',
    ],
  },
];

function Expandable({ s, onNavigate, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="opp-section" style={{ marginBottom: '0.75rem' }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', padding: '0.85rem 1rem', font: 'inherit', fontWeight: 700, color: 'var(--text)' }}
      >
        <span>{s.icon} {s.title}</span>
        <span style={{ color: 'var(--text-muted)' }}>{open ? '▼' : '▶'}</span>
      </button>
      {open && (
        <div style={{ padding: '0 1rem 1rem' }}>
          <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>{s.lead}</p>
          <ul style={{ lineHeight: 1.6 }}>
            {s.points.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
          {s.linkSection && onNavigate && (
            <button className="btn-primary" onClick={() => onNavigate(s.linkSection)}>{s.linkLabel}</button>
          )}
        </div>
      )}
    </div>
  );
}

export default function CounterfeitGuide({ onNavigate }) {
  return (
    <div>
      <p>Use these checks to spot likely fakes before you buy. Expand each area for the details.</p>
      {SECTIONS.map((s, i) => <Expandable key={s.title} s={s} onNavigate={onNavigate} defaultOpen={i === 0} />)}
    </div>
  );
}
