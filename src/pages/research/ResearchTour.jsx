import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * ResearchTour — dependency-free guided walkthrough engine.
 *
 * Each step: { title, body, tab?, selector?, pad?, dive? }
 *   tab      — switch to this sub-tab before showing the step
 *   selector — CSS selector of the element to spotlight (falls back to the tab
 *              bar / anchorRef when absent or not found)
 *   pad      — extra px around the spotlight ring (default 6)
 *   dive     — tab key: show a "Dive into this tab →" button (high-level tour)
 *
 * Props: steps, anchorRef, onGoTo(tabKey), onClose(), onDive(tabKey)
 */
export default function ResearchTour({ steps, anchorRef, onGoTo, onClose, onDive }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const calloutRef = useRef(null)
  const total = steps.length
  const step = steps[i]

  const targetEl = useCallback(() => {
    const el = step?.selector ? document.querySelector(step.selector) : null
    return el || anchorRef?.current || null
  }, [step, anchorRef])

  // On step change: switch tab, then locate the target (retrying while the tab
  // content mounts), scroll it into view, and capture its rect for the spotlight.
  useEffect(() => {
    if (!step) return
    if (step.tab) onGoTo(step.tab)
    let raf, tries = 0
    const locate = () => {
      const el = targetEl()
      // If a selector was given but hasn't rendered yet, keep retrying briefly.
      if (step.selector && !document.querySelector(step.selector) && tries < 45) {
        tries++; raf = requestAnimationFrame(locate); return
      }
      if (el) {
        try { el.scrollIntoView({ block: 'center', inline: 'nearest' }) } catch { /* ignore */ }
        const r = el.getBoundingClientRect()
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
      } else setRect(null)
    }
    raf = requestAnimationFrame(locate)
    return () => cancelAnimationFrame(raf)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the spotlight glued to the element as the page scrolls / resizes.
  useEffect(() => {
    const reposition = () => {
      const el = targetEl()
      if (el) { const r = el.getBoundingClientRect(); setRect({ top: r.top, left: r.left, width: r.width, height: r.height }) }
    }
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    return () => { window.removeEventListener('scroll', reposition, true); window.removeEventListener('resize', reposition) }
  }, [targetEl])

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
  const pad = step.pad ?? 6

  // Callout placement: beneath the spotlight if it fits, otherwise above.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  let callout
  if (rect) {
    const centerX = Math.min(Math.max(rect.left + rect.width / 2, 275), vw - 275)
    const below = rect.top + rect.height + 12 + 210 < vh
    callout = below
      ? { top: rect.top + rect.height + pad + 10, left: centerX, transform: 'translateX(-50%)' }
      : { top: Math.max(rect.top - pad - 10, 12), left: centerX, transform: 'translate(-50%, -100%)' }
  } else {
    callout = { top: 96, left: '50%', transform: 'translateX(-50%)' }
  }

  return (
    <>
      {/* Click blocker (transparent) so only the tour controls navigate. */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 4000, background: 'transparent' }} />
      {/* Spotlight: a box-shadow "hole" dims everything except the target rect. */}
      {rect ? (
        <div style={{
          position: 'fixed', top: rect.top - pad, left: rect.left - pad,
          width: rect.width + pad * 2, height: rect.height + pad * 2,
          borderRadius: 8, boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)', border: '2px solid var(--blue)',
          zIndex: 4001, pointerEvents: 'none', transition: 'all 0.15s ease',
        }} />
      ) : (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 4001, pointerEvents: 'none' }} />
      )}

      <div ref={calloutRef} role="dialog" aria-modal="true" aria-label="Research tour"
        style={{
          position: 'fixed', top: callout.top, left: callout.left, transform: callout.transform,
          width: 'min(520px, calc(100vw - 32px))', background: 'var(--card)', color: 'var(--text)',
          border: '1px solid var(--border)', borderRadius: 10, boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
          zIndex: 4003, padding: '1rem 1.15rem',
        }}>
        <div style={{ height: 4, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden', marginBottom: '0.75rem' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--blue)', transition: 'width 0.3s ease' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>🧭 {step.title}</h3>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Step {i + 1} of {total}</span>
        </div>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.86rem', lineHeight: 1.5, color: 'var(--text-muted)' }}>{step.body}</p>
        {step.dive && onDive && (
          <button className="btn-cancel" style={{ fontSize: '0.8rem', marginBottom: '0.6rem', borderColor: 'var(--blue)', color: 'var(--blue)' }}
            onClick={() => onDive(step.dive)}>
            Dive into this tab →
          </button>
        )}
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
