import { useEffect, useRef } from 'react'

import { t } from '../../i18n'
import { useReducedMotion } from '../../lib/useReducedMotion'
import type { SceneState } from './scene3d'

const AGENTS = ['booking', 'answers', 'mood', 'followUp'] as const

/** The 3D call. Without WebGL the names of the four specialists still show below. */
export function CallScene({ speaking, working }: SceneState) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<(HTMLSpanElement | null)[]>([])
  const state = useRef<SceneState>({ speaking, working })
  const still = useReducedMotion()

  useEffect(() => {
    state.current = { speaking, working }
  }, [speaking, working])

  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    void import('./scene3d')
      .then(({ startCallScene }) => {
        if (gone || !canvas.current) return
        const names = labels.current.filter((label) => label !== null)
        stop = startCallScene(canvas.current, names, () => state.current, still)
      })
      .catch(() => undefined) // No WebGL here: the page reads fine without the picture.
    return () => {
      gone = true
      stop?.()
    }
  }, [still])

  return (
    // Drawn from the left in every language, so the names are placed from the left too.
    <div dir="ltr" role="img" aria-label={t('landing.sceneLabel')} className="relative h-[300px] w-full overflow-hidden sm:h-[420px]">
      <canvas ref={canvas} className="block size-full" />
      {AGENTS.map((agent, index) => (
        <span
          key={agent}
          ref={(node) => {
            labels.current[index] = node
          }}
          className="pointer-events-none absolute inset-s-0 top-0 text-[13px] font-semibold text-white"
        >
          {t(`landing.agents.${agent}`)}
        </span>
      ))}
    </div>
  )
}
