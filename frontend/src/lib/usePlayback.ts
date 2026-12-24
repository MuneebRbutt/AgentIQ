import { useCallback, useEffect, useState } from 'react'

import { useReducedMotion } from './useReducedMotion'

const SHORTEST_MS = 1800
const LONGEST_MS = 4500
const SLOWER = 3

/** Plays something that took `total` ms again, slowly enough to follow. `now` runs from 0
 *  to `total`; people who asked for less motion see the end at once. */
export function usePlayback(total: number): { now: number; playing: boolean; play: () => void } {
  const still = useReducedMotion()
  const [now, setNow] = useState(0)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (still || total <= 0) return
    const lasts = Math.min(LONGEST_MS, Math.max(SHORTEST_MS, total * SLOWER))
    const started = performance.now()
    let frame = requestAnimationFrame(function step(time) {
      const share = Math.min(1, Math.max(0, time - started) / lasts)
      setNow(share * total)
      if (share < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [still, total, run])

  const play = useCallback(() => {
    setNow(0)
    setRun((count) => count + 1)
  }, [])
  const at = still ? total : now
  return { now: at, playing: at < total, play }
}
