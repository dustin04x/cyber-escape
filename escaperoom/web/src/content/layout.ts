import { YEAR_MAX, YEAR_MIN } from '../design/era'
import type { Exhibit, ExhibitId } from './types'

export const STAGE_WIDTH = 2200
export const STAGE_PAD = 80
export const NODE_WIDTH = 150
export const LANES = 3
export const LANE_HEIGHT = 168
export const LANE_TOP = 20
export const STAGE_HEIGHT = LANE_TOP + LANES * LANE_HEIGHT + 50
export const LAMP_Y = STAGE_HEIGHT - 16
export const LIT_YEARS = 3

export interface StopPlace {
  id: ExhibitId
  x: number
  lane: number
}

/** Horizontal position of a year on the floor, in pixels. */
export function xOfYear(year: number, width = STAGE_WIDTH): number {
  return STAGE_PAD + ((year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * (width - 2 * STAGE_PAD)
}

/** The year under a horizontal position. Inverse of xOfYear, clamped to the corridor. */
export function yearOfX(x: number, width = STAGE_WIDTH): number {
  const y = YEAR_MIN + ((x - STAGE_PAD) / (width - 2 * STAGE_PAD)) * (YEAR_MAX - YEAR_MIN)
  return Math.min(YEAR_MAX, Math.max(YEAR_MIN, y))
}

/**
 * Positions come from the year. A stop moves to the next lane when it would
 * overlap the previous stop of its lane.
 */
export function layoutStops(exhibits: readonly Exhibit[], width = STAGE_WIDTH): StopPlace[] {
  const lastX: number[] = Array.from({ length: LANES }, () => -Infinity)
  return [...exhibits]
    .sort((a, b) => a.year - b.year)
    .map((e) => {
      const x = xOfYear(e.year, width)
      let lane = lastX.findIndex((last) => x - last >= NODE_WIDTH)
      if (lane === -1) lane = lastX.indexOf(Math.min(...lastX))
      lastX[lane] = x
      return { id: e.id, x, lane }
    })
}

/** A stop is lit when the lamp is within a few years of it. */
export function isLit(stopYear: number, lampYear: number): boolean {
  return Math.abs(stopYear - lampYear) <= LIT_YEARS
}
