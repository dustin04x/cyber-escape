import { describe, expect, it } from 'vitest'
import { clampYear, eraSky, YEAR_MAX, YEAR_MIN } from '../../src/design/era'

describe('eraSky', () => {
  it('is greyer in 2006 than in 2026', () => {
    const sat = (c: string) => Number(/hsl\(\d+ (\d+)%/.exec(c)![1])
    expect(sat(eraSky(2006).sky1)).toBeLessThan(sat(eraSky(2026).sky1))
  })

  it('turns blue-green by 2046 (lower hue than 2026)', () => {
    const hue = (c: string) => Number(/hsl\((\d+)/.exec(c)![1])
    expect(hue(eraSky(2046).sky1)).toBeLessThan(hue(eraSky(2026).sky1))
  })

  it('gives a different sky for each of the three eras and clamps outside the range', () => {
    const skies = new Set([2006, 2026, 2046].map((y) => eraSky(y).sky1))
    expect(skies.size).toBe(3)
    expect(eraSky(1900)).toEqual(eraSky(YEAR_MIN))
    expect(eraSky(3000)).toEqual(eraSky(YEAR_MAX))
  })
})

describe('clampYear', () => {
  it('rounds and clamps', () => {
    expect(clampYear(2010.6)).toBe(2011)
    expect(clampYear(1)).toBe(2006)
    expect(clampYear(9999)).toBe(2046)
  })
})
