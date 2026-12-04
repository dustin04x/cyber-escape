// DART, "Dévier Dimorphos". A toy built on one real number: the orbit got shorter by about 33 minutes.
export const AIM_MIN = 0
export const AIM_MAX = 100
export const TARGET = 50
/** Half-width of the green zone, in aim points. */
export const ZONE = 6
export const MAX_WIND = 15
/** The real mission, in minutes (Nature 2023: 33.0 plus or minus 1.0). */
export const REAL_MINUTES = 33

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Minutes of orbit shortened in the game. 33 inside the zone, fewer the farther away. */
export function dartMinutes(aim: number): number {
  const off = Math.max(0, Math.abs(clamp(aim, AIM_MIN, AIM_MAX) - TARGET) - ZONE)
  return Math.round(REAL_MINUTES * Math.max(0, 1 - off / 30))
}

/** The starting aim: the target pushed by a random wind of up to 15 points. */
export function startAim(rng: () => number = Math.random): number {
  return clamp(TARGET + Math.round(rng() * 2 * MAX_WIND - MAX_WIND), AIM_MIN, AIM_MAX)
}

export type AimSide = 'left' | 'zone' | 'right'

export function aimSide(aim: number): AimSide {
  if (aim < TARGET - ZONE) return 'left'
  if (aim > TARGET + ZONE) return 'right'
  return 'zone'
}
