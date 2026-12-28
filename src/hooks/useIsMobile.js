import { useEffect, useState } from 'react'

/**
 * Returns true on small (phone) viewports. Used to swap dense desktop tables
 * for touch-friendly card/list layouts across the Collection (task 2710).
 * Defaults to the common phone breakpoint; SSR/no-matchMedia safe.
 */
export default function useIsMobile(maxWidth = 640) {
  const query = `(max-width: ${maxWidth}px)`
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false)
  const [isMobile, setIsMobile] = useState(get)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mql = window.matchMedia(query)
    const onChange = () => setIsMobile(mql.matches)
    onChange()
    // addEventListener is the modern API; fall back for older Safari.
    if (mql.addEventListener) mql.addEventListener('change', onChange)
    else mql.addListener(onChange)
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange)
      else mql.removeListener(onChange)
    }
  }, [query])
  return isMobile
}
