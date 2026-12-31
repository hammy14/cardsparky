import { useState, useEffect, useCallback } from 'react'

/**
 * ResearchTour — a lightweight, dependency-free guided walkthrough of the
 * Research sub-tabs. As the user steps Next/Back it switches to the matching
 * tab (via onGoTo) so the real content is visible behind a floating callout.
 *
 * Props:
 *   steps  : [{ key, label, desc }]  — the tabs to walk, in order
 *   onGoTo : (key) => void           — switch the page to this tab
 *   onClose: () => void              — end the tour
 */
export default function ResearchTour({ steps, anchorRef, onGoTo, onClose }) {
  const [i, setI] = useState(0)
  const [pos, setPos] = useState(null) // { top, left } anchored under the tab bar
  const total = steps.length
  const step = steps[i]

  // Drive the active tab whenever the step changes (incl. on mount), and bring
  // the (highlighted) tab bar into view so the walkthrough visibly points at it.
  useEffect(() => {
    if (!step) return
    onGoTo(step.key)
    window.scrollTo({ top: 0 })
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the callout pinned just beneath the tab bar, following scroll/resize.
  useEffect(() => {
    function place() {
      const el = anchorRef?.current
      if (!el) { setPos(null); return }
      const r = el.getBoundingClientRect()
      setPos({ top: r.bottom + 10, left: r.left + r.width / 2 })
    }
    place()
    const id = requestAnimationFrame(place) // after the tab switch reflows
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => { cancelAnimationFrame(id); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place) }
  }, [i, anchorRef])

  const next = useCallback(() => setI(n => Math.min(n + 1, total - 1)), [total])
  const prev = useCallback(() => setI(n => Math.max(n - 1, 0)), [])

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') { if (i < total - 1) next() }
      else if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [i, total, next, prev, onClose])

  if (!step) return null
  const isLast = i === total - 1
  const pct = Math.round(((i + 1) / total) * 100)

  return (
    <>
      {/* Soft backdrop: blocks stray interaction and focuses attention, but the
          tab bar is lifted above it (see SportPage) so the active tab stays lit.
          No click-to-close — that was dismissing the tour by accident. */}
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.12)', zIndex: 4000 }} />
      <div role="dialog" aria-modal="true" aria-label="Research tour"
        style={{
          position: 'fixed',
          top: pos ? pos.top : 96,
          left: pos ? pos.left : '50%',
          transform: 'translateX(-50%)',
          width: 'min(520px, calc(100vw - 32px))', background: 'var(--card)', color: 'var(--text)',
          border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
          zIndex: 4003, padding: '1rem 1.15rem',
        }}>
        <div style={{ height: 4, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden', marginBottom: '0.75rem' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--blue)', transition: 'width 0.3s ease' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>🧭 {step.label}</h3>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Step {i + 1} of {total}</span>
        </div>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.86rem', lineHeight: 1.5, color: 'var(--text-muted)' }}>{step.desc}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={onClose}>Skip tour</button>
          <div style={{ flex: 1 }} />
          <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={prev} disabled={i === 0}>← Back</button>
          {isLast
            ? <button className="btn-save" style={{ fontSize: '0.8rem' }} onClick={onClose}>Finish ✓</button>
            : <button className="btn-save" style={{ fontSize: '0.8rem' }} onClick={next}>Next →</button>}
        </div>
      </div>
    </>
  )
}
