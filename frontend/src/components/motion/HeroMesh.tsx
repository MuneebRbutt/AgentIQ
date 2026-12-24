import { useEffect, useRef } from 'react'

type Hub = { rx: number; ry: number; color: string; r: number }

const HUBS: Hub[] = [
  { rx: 0.14, ry: 0.24, color: '#3ac8b2', r: 3.5 },
  { rx: 0.42, ry: 0.18, color: '#4b9bf2', r: 3.2 },
  { rx: 0.68, ry: 0.34, color: '#3ac8b2', r: 4.5 },
  { rx: 0.86, ry: 0.16, color: '#f4864b', r: 3.2 },
  { rx: 0.9, ry: 0.58, color: '#1dc4a1', r: 3.2 },
  { rx: 0.56, ry: 0.72, color: '#ebb233', r: 3.0 },
  { rx: 0.22, ry: 0.76, color: '#4b9bf2', r: 3.0 },
]

const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [2, 5],
  [0, 6],
  [6, 5],
  [1, 3],
  [4, 5],
]

/** Subtle ambient Canvas routing mesh representing live multi-agent message flow.
 *  Decorative only; renders a static frame under prefers-reduced-motion. */
export function HeroMesh() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || typeof window.matchMedia !== 'function' || typeof canvas.getContext !== 'function') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const packets = EDGES.map((edge, index) => ({
      edge,
      t: (index * 0.17) % 1,
      speed: 0.002 + (index % 3) * 0.0007,
    }))

    let raf = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, rect.width * dpr)
      canvas.height = Math.max(1, rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = () => {
      const w = canvas.clientWidth || 800
      const h = canvas.clientHeight || 500
      ctx.clearRect(0, 0, w, h)

      for (const [aIdx, bIdx] of EDGES) {
        const a = HUBS[aIdx]
        const b = HUBS[bIdx]
        ctx.beginPath()
        ctx.moveTo(a.rx * w, a.ry * h)
        ctx.quadraticCurveTo(((a.rx + b.rx) / 2) * w, ((a.ry + b.ry) / 2 - 0.05) * h, b.rx * w, b.ry * h)
        ctx.strokeStyle = 'rgb(58 200 178 / 0.11)'
        ctx.lineWidth = 1
        ctx.stroke()
      }

      for (const packet of packets) {
        if (!reduced) packet.t = (packet.t + packet.speed) % 1
        const a = HUBS[packet.edge[0]]
        const b = HUBS[packet.edge[1]]
        const t = packet.t
        const inv = 1 - t
        const cx = ((a.rx + b.rx) / 2) * w
        const cy = ((a.ry + b.ry) / 2 - 0.05) * h
        const x = inv * inv * (a.rx * w) + 2 * inv * t * cx + t * t * (b.rx * w)
        const y = inv * inv * (a.ry * h) + 2 * inv * t * cy + t * t * (b.ry * h)
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 11)
        grad.addColorStop(0, a.color)
        grad.addColorStop(1, 'transparent')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(x, y, 11, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#eafcf9'
        ctx.beginPath()
        ctx.arc(x, y, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }

      for (const hub of HUBS) {
        ctx.fillStyle = hub.color
        ctx.globalAlpha = 0.2
        ctx.beginPath()
        ctx.arc(hub.rx * w, hub.ry * h, hub.r * 3.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.arc(hub.rx * w, hub.ry * h, hub.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      if (!reduced) raf = window.requestAnimationFrame(draw)
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-75" />
}
