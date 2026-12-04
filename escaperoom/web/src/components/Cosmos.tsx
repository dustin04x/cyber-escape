import { useEffect, useRef } from 'react'
import { YEAR_MAX, YEAR_MIN } from '../design/era'

// The sky behind the museum: three depths of stars, drifting aurora and a rare shooting star.
// Decorative only. Lire facilement removes it, reduced motion draws a single still frame.
export function Cosmos({ year, easy }: { year: number; easy: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const yearRef = useRef(year)
  const redraw = useRef<() => void>(() => {})
  yearRef.current = year

  useEffect(() => {
    const canvas = ref.current
    if (easy || !canvas || !window.CanvasRenderingContext2D) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let frame = 0
    let px = 0
    let py = 0
    let comet: { x: number; y: number; life: number } | null = null
    const stars = Array.from({ length: 260 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: (i % 3) + 1,
      phase: Math.random() * Math.PI * 2,
    }))

    const draw = (time: number) => {
      const era = (yearRef.current - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      const ribbons = [
        { hue: 255 - 90 * era, y: 0.18, speed: 0.00011 },
        { hue: 215 - 55 * era, y: 0.55, speed: -0.00008 },
        { hue: 290 - 120 * era, y: 0.86, speed: 0.00006 },
      ]
      for (const r of ribbons) {
        const cx = w * (0.5 + 0.38 * Math.sin(time * r.speed + r.y * 9))
        const cy = h * r.y
        const radius = Math.max(w, h) * 0.42
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
        glow.addColorStop(0, `hsla(${r.hue}, 80%, 55%, 0.13)`)
        glow.addColorStop(1, 'transparent')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, w, h)
      }
      for (const s of stars) {
        const x = ((((s.x * w + px * s.depth * 6 - era * s.depth * 140) % w) + w) % w)
        const y = s.y * h + py * s.depth * 6
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 0.0007 * s.depth + s.phase))
        ctx.fillStyle = s.depth === 3 ? `rgba(247,215,116,${alpha})` : `rgba(214,226,255,${alpha})`
        ctx.beginPath()
        ctx.arc(x, y, s.depth * 0.5, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!still) {
        if (!comet && Math.random() < 0.003) comet = { x: Math.random() * w, y: Math.random() * h * 0.4, life: 1 }
        if (comet) {
          const tail = ctx.createLinearGradient(comet.x, comet.y, comet.x - 140, comet.y - 60)
          tail.addColorStop(0, `rgba(255,246,216,${comet.life})`)
          tail.addColorStop(1, 'transparent')
          ctx.strokeStyle = tail
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(comet.x, comet.y)
          ctx.lineTo(comet.x - 140, comet.y - 60)
          ctx.stroke()
          comet.x += 9
          comet.y += 3.8
          comet.life -= 0.012
          if (comet.life <= 0) comet = null
        }
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(performance.now())
    }
    const loop = (time: number) => {
      draw(time)
      frame = requestAnimationFrame(loop)
    }
    const move = (e: PointerEvent) => {
      px = e.clientX / w - 0.5
      py = e.clientY / h - 0.5
    }
    redraw.current = () => {
      if (still) draw(0)
    }
    resize()
    window.addEventListener('resize', resize)
    if (!still) {
      window.addEventListener('pointermove', move)
      frame = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
    }
  }, [easy])

  useEffect(() => {
    redraw.current()
  }, [year])

  return easy ? null : <canvas ref={ref} className="cosmos" aria-hidden="true" />
}
