import { describe, expect, it } from 'vitest'
import { EXHIBITS } from '../../src/content/exhibits'
import { LANES, NODE_WIDTH, STAGE_WIDTH, isLit, layoutStops, xOfYear, yearOfX } from '../../src/content/layout'

describe('corridor layout', () => {
  it('derives the position from the year, in order, and inverts it', () => {
    expect(xOfYear(2006)).toBeLessThan(xOfYear(2026))
    expect(xOfYear(2026)).toBeLessThan(xOfYear(2046))
    for (const y of [2006, 2015, 2033, 2046]) expect(yearOfX(xOfYear(y))).toBeCloseTo(y, 6)
  })

  it('clamps pointer positions outside the corridor', () => {
    expect(yearOfX(-500)).toBe(2006)
    expect(yearOfX(STAGE_WIDTH + 500)).toBe(2046)
  })

  it('places all twelve stops with no overlap inside a lane', () => {
    const places = layoutStops(EXHIBITS)
    expect(places).toHaveLength(12)
    for (let lane = 0; lane < LANES; lane++) {
      const xs = places.filter((p) => p.lane === lane).map((p) => p.x).sort((a, b) => a - b)
      for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(NODE_WIDTH)
    }
  })

  it('does not hard-code positions: a narrower corridor moves the stops', () => {
    const wide = layoutStops(EXHIBITS, 1800)[3]!.x
    const narrow = layoutStops(EXHIBITS, 900)[3]!.x
    expect(narrow).toBeLessThan(wide)
  })

  it('lights a stop only when the lamp is near its year', () => {
    expect(isLit(2014, 2014)).toBe(true)
    expect(isLit(2014, 2017)).toBe(true)
    expect(isLit(2014, 2018)).toBe(false)
  })
})
