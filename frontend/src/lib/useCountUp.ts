// Counts a figure up from zero the first time it appears, and from the old value when it
// changes, so a refreshed number visibly moves. Reduced-motion users get the value at once.
import { useEffect, useRef, useState } from 'react'

export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    const instant = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = from.current
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const t = instant ? 1 : Math.min((now - began) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = start + (target - start) * eased
      setValue(t === 1 ? target : next)
      if (t < 1) frame = requestAnimationFrame(tick)
      else from.current = target
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      from.current = target
    }
  }, [target, duration])

  return value
}
