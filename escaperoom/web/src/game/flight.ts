// The card is never cut off: it is kept inside the window while dragged, and a copy of it
// glides away and dissolves once chosen, while the result is already there underneath.
import type { ChoiceSide } from './state'

export interface Box {
  left: number
  top: number
  width: number
  height: number
}
export interface View {
  width: number
  height: number
}
export interface Pose {
  x: number
  y: number
  tilt: number
  scale: number
}

const MARGIN = 8
/** Room under the card for its hard shadow. */
const SHADOW = 8
const clamp = (v: number, min: number, max: number) => (min > max ? (min + max) / 2 : Math.max(min, Math.min(max, v)))

/** Where a card pulled by `dx` is drawn so that all of it stays in the window. Narrow screens shrink it a little. */
export function fitPose(dx: number, card: Box, view: View): Pose {
  const limit = view.width < 600 ? 6 : 10
  const tilt = clamp(dx / 20, -limit, limit)
  if (dx === 0 || !card.width || !view.width) return { x: dx, y: 0, tilt, scale: 1 }
  const a = (Math.abs(tilt) * Math.PI) / 180
  const tall = card.height + SHADOW * 2
  const boxWidth = card.width * Math.cos(a) + tall * Math.sin(a)
  const boxHeight = tall * Math.cos(a) + card.width * Math.sin(a)
  const room = Math.min(Math.abs(dx), 40)
  const scale = Math.min(1, (view.width - 2 * MARGIN - 2 * room) / boxWidth, (view.height - 2 * MARGIN) / boxHeight)
  const halfWidth = (boxWidth * scale) / 2
  const halfHeight = (boxHeight * scale) / 2
  const cx = card.left + card.width / 2
  const cy = card.top + card.height / 2
  return {
    x: clamp(dx, MARGIN + halfWidth - cx, view.width - MARGIN - halfWidth - cx),
    y: clamp(0, MARGIN + halfHeight - cy, view.height - MARGIN - halfHeight - cy),
    tilt,
    scale,
  }
}

const n = (v: number) => Math.round(v * 1000) / 1000
export const toTransform = (p: Pose) => `translate(${n(p.x)}px, ${n(p.y)}px) rotate(${n(p.tilt)}deg) scale(${n(p.scale)})`
export const viewport = (): View => ({ width: document.documentElement.clientWidth, height: window.innerHeight })

/** The box the card has at rest, whatever it is drawn as right now. */
export function restBox(card: HTMLElement): Box {
  const { transform, transition } = card.style
  card.style.transition = 'none'
  card.style.transform = 'none'
  const { left, top, width, height } = card.getBoundingClientRect()
  card.style.transform = transform
  card.style.transition = transition
  return { left, top, width, height }
}

export function clearFlights() {
  document.querySelectorAll('.flight').forEach((e) => e.remove())
}

/** Leaves a decorative copy of the card that fades away. It takes no input and is hidden from assistive tools. */
export function launch(card: HTMLElement, side: ChoiceSide, still: boolean) {
  clearFlights()
  const from = card.style.transform || 'none'
  const rest = restBox(card)
  const ghost = card.cloneNode(true) as HTMLElement
  ghost.classList.remove('play', 'dragging')
  ghost.classList.add('flight')
  if (still) ghost.classList.add('still')
  ghost.removeAttribute('data-card')
  ghost.querySelectorAll('[tabindex]').forEach((e) => e.removeAttribute('tabindex'))
  ghost.setAttribute('aria-hidden', 'true')
  ghost.setAttribute('inert', '')
  Object.assign(ghost.style, { left: `${rest.left}px`, top: `${rest.top}px`, width: `${rest.width}px`, height: `${rest.height}px`, transform: from })
  ghost.style.setProperty(`--lean-${side}`, '1')
  const end = fitPose((side === 'help' ? 1 : -1) * rest.width * 0.6, rest, viewport())
  ghost.style.setProperty('--from', from)
  // Shrinking leaves the slack that lets it rise a little and still be whole.
  ghost.style.setProperty('--to', toTransform({ ...end, y: end.y - Math.min(24, rest.height * 0.04), scale: end.scale * 0.9 }))
  ;(card.closest('.game') ?? document.body).appendChild(ghost)
  ghost.scrollTop = card.scrollTop
  const done = () => ghost.remove()
  ghost.addEventListener('animationend', (e) => e.target === ghost && done())
  window.setTimeout(done, still ? 400 : 1500)
}
