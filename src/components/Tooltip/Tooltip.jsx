import { useState, useRef, useEffect } from 'react'

/**
 * Tooltip Component
 * Displays helpful information on hover
 * Uses manual positioning (no external dependencies)
 */
export default function Tooltip({ children, content, side = 'top', delay = 200 }) {
  const [isVisible, setIsVisible] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const triggerRef = useRef(null)
  const tooltipRef = useRef(null)
  const timeoutRef = useRef(null)

  // Calculate tooltip position
  useEffect(() => {
    if (!isVisible || !triggerRef.current || !tooltipRef.current) return

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const tooltipRect = tooltipRef.current.getBoundingClientRect()
    const gap = 8

    let top = 0
    let left = 0

    switch (side) {
      case 'top':
        top = triggerRect.top - tooltipRect.height - gap
        left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2
        break
      case 'bottom':
        top = triggerRect.bottom + gap
        left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2
        break
      case 'left':
        top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
        left = triggerRect.left - tooltipRect.width - gap
        break
      case 'right':
        top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
        left = triggerRect.right + gap
        break
    }

    // Clamp to viewport
    const maxLeft = window.innerWidth - tooltipRect.width - 10
    const maxTop = window.innerHeight - tooltipRect.height - 10
    left = Math.max(10, Math.min(left, maxLeft))
    top = Math.max(10, Math.min(top, maxTop))

    setPosition({ top, left })
  }, [isVisible, side])

  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true)
    }, delay)
  }

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsVisible(false)
  }

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ position: 'relative', display: 'inline-block' }}
    >
      {children}

      {isVisible && (
        <div
          ref={tooltipRef}
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`,
            background: 'rgba(0, 0, 0, 0.95)',
            color: 'white',
            padding: '0.5rem 0.75rem',
            borderRadius: '4px',
            fontSize: '0.75rem',
            fontWeight: 500,
            maxWidth: '200px',
            zIndex: 10000,
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            lineHeight: '1.4',
            whiteSpace: 'normal',
          }}
        >
          {content}
          {/* Arrow */}
          <div
            style={{
              position: 'absolute',
              width: '0',
              height: '0',
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              ...(side === 'top' && {
                borderTop: '5px solid rgba(0, 0, 0, 0.95)',
                bottom: '-5px',
                left: '50%',
                transform: 'translateX(-50%)',
              }),
              ...(side === 'bottom' && {
                borderBottom: '5px solid rgba(0, 0, 0, 0.95)',
                top: '-5px',
                left: '50%',
                transform: 'translateX(-50%)',
              }),
              ...(side === 'left' && {
                borderLeft: '5px solid rgba(0, 0, 0, 0.95)',
                right: '-5px',
                top: '50%',
                transform: 'translateY(-50%)',
                borderTop: '5px solid transparent',
                borderBottom: '5px solid transparent',
                borderRight: 'none',
              }),
              ...(side === 'right' && {
                borderRight: '5px solid rgba(0, 0, 0, 0.95)',
                left: '-5px',
                top: '50%',
                transform: 'translateY(-50%)',
                borderTop: '5px solid transparent',
                borderBottom: '5px solid transparent',
                borderLeft: 'none',
              }),
            }}
          />
        </div>
      )}
    </div>
  )
}
