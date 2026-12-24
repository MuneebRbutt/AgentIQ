import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import { useReducedMotion } from '../../lib/useReducedMotion'

const COLUMNS = 46
const ROWS = 30

/** The dark half of the login pages: a field of dots that rises under the cursor, with
 *  cards floating above it at different depths. Decoration, so hidden from screen readers. */
export function WaveField({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const box = stage.current
    const paper = canvas.current
    const pen = paper?.getContext?.('2d')
    if (!box || !paper || !pen) return
    const mouse = { x: -999, y: -999, across: 0, down: 0 }

    function draw(time: number) {
      const width = paper!.clientWidth
      const height = paper!.clientHeight
      if (!width) return
      const density = Math.min(window.devicePixelRatio || 1, 2)
      if (paper!.width !== Math.round(width * density) || paper!.height !== Math.round(height * density)) {
        paper!.width = Math.round(width * density)
        paper!.height = Math.round(height * density)
      }
      pen!.setTransform(density, 0, 0, density, 0, 0)
      pen!.clearRect(0, 0, width, height)
      for (let row = 0; row < ROWS; row++) {
        const near = row / (ROWS - 1)
        const scale = 0.35 + near * 0.9
        for (let column = 0; column < COLUMNS; column++) {
          const x = width / 2 + (column / (COLUMNS - 1) - 0.5) * width * 1.25 * scale + mouse.across * 60 * near
          const lift = Math.sin(column * 0.35 + time * 1.6) * Math.cos(row * 0.4 + time) * 22
          let y = height * 0.42 + near * near * height * 0.56 - lift * scale + mouse.down * 30 * near
          const push = Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 150)
          y -= push * 60
          pen!.globalAlpha = Math.min(1, 0.25 + near * 0.65 + push * 0.3)
          pen!.fillStyle = push > 0.15 ? '#ffffff' : (column + row) % 7 === 0 ? '#b692f6' : '#5b8cff'
          pen!.beginPath()
          pen!.arc(x, y, 1 + scale * 1.4 + push * 3, 0, Math.PI * 2)
          pen!.fill()
        }
      }
      pen!.globalAlpha = 1
    }

    let frame = 0
    function loop(ms: number) {
      draw(still ? 0 : ms / 1000)
      if (!still) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    function onMove(event: PointerEvent) {
      const area = box!.getBoundingClientRect()
      mouse.x = event.clientX - area.left
      mouse.y = event.clientY - area.top
      mouse.across = mouse.x / area.width - 0.5
      mouse.down = mouse.y / area.height - 0.5
      box!.querySelectorAll<HTMLElement>('[data-depth]').forEach((card) => {
        const depth = Number(card.dataset.depth)
        card.style.transform = `translate(${mouse.across * depth}px, ${mouse.down * depth}px) rotateY(${mouse.across * 10}deg) rotateX(${-mouse.down * 10}deg)`
      })
    }
    if (!still) box.addEventListener('pointermove', onMove)
    return () => {
      cancelAnimationFrame(frame)
      box.removeEventListener('pointermove', onMove)
    }
  }, [still])

  return (
    <div ref={stage} aria-hidden className="relative hidden min-h-[560px] overflow-hidden bg-[#0b1020] text-white [perspective:900px] lg:block">
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      {children}
    </div>
  )
}

/** A card floating over the field; a larger depth moves more with the cursor. */
export function Glass({ depth, className, children }: { depth: number; className: string; children: ReactNode }) {
  return (
    <div data-depth={depth} className={`absolute transition-transform duration-200 ease-out ${className}`}>
      <div className="max-w-[300px] rounded-[20px] border border-white/20 bg-white/10 px-5 py-[18px] backdrop-blur-[10px]">{children}</div>
    </div>
  )
}
