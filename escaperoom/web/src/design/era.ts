export const YEAR_MIN = 2006
export const YEAR_MAX = 2046

export interface EraSky {
  sky1: string
  sky2: string
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function clampYear(year: number): number {
  return clamp(Math.round(year), YEAR_MIN, YEAR_MAX)
}

// The sky follows the year. 2006 is a greyer, flatter navy, 2026 the saturated
// navy, 2046 turns blue-green. Lightness stays low so cream text keeps its contrast.
export function eraSky(year: number): EraSky {
  const t = (clamp(year, YEAR_MIN, YEAR_MAX) - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)
  const hue = Math.round(232 - 38 * t)
  const sat = Math.round(t < 0.5 ? 30 + 84 * t : 72 - 20 * (t - 0.5))
  const light1 = Math.round(t < 0.5 ? 21 - 6 * t : 18)
  const light2 = Math.round(26 + 4 * (1 - Math.abs(2 * t - 1)))
  return {
    sky1: `hsl(${hue} ${sat}% ${light1}%)`,
    sky2: `hsl(${hue - 4} ${Math.max(20, sat - 4)}% ${light2}%)`,
  }
}
