import { describe, expect, it } from 'vitest'
import { AIM_MAX, AIM_MIN, MAX_WIND, TARGET, ZONE, aimSide, dartMinutes, startAim } from '../../src/machines/dart'

describe('dart machine', () => {
  it('gives the real 33 minutes on the target and across the green zone', () => {
    expect(dartMinutes(TARGET)).toBe(33)
    expect(dartMinutes(TARGET - ZONE)).toBe(33)
    expect(dartMinutes(TARGET + ZONE)).toBe(33)
  })

  it('gives fewer minutes the farther the aim is from the zone', () => {
    expect(dartMinutes(TARGET + ZONE + 10)).toBeLessThan(33)
    expect(dartMinutes(TARGET + ZONE + 20)).toBeLessThan(dartMinutes(TARGET + ZONE + 10))
    expect(dartMinutes(AIM_MIN)).toBeLessThan(dartMinutes(25))
  })

  it('never goes below 0 or above 33, even for an aim out of range', () => {
    for (let a = -50; a <= 150; a++) {
      const m = dartMinutes(a)
      expect(m).toBeGreaterThanOrEqual(0)
      expect(m).toBeLessThanOrEqual(33)
    }
  })

  it('is symmetric around the target', () => {
    for (let d = 0; d <= 50; d++) expect(dartMinutes(TARGET - d)).toBe(dartMinutes(TARGET + d))
  })

  it('starts the aim off by a wind of at most 15 points, inside the slider range', () => {
    expect(startAim(() => 0)).toBe(TARGET - MAX_WIND)
    expect(startAim(() => 1)).toBe(TARGET + MAX_WIND)
    expect(startAim(() => 0.5)).toBe(TARGET)
    for (let i = 0; i <= 100; i++) {
      const a = startAim(() => i / 100)
      expect(a).toBeGreaterThanOrEqual(AIM_MIN)
      expect(a).toBeLessThanOrEqual(AIM_MAX)
      expect(Math.abs(a - TARGET)).toBeLessThanOrEqual(MAX_WIND)
    }
  })

  it('tells which side of the zone the aim is on', () => {
    expect(aimSide(10)).toBe('left')
    expect(aimSide(TARGET)).toBe('zone')
    expect(aimSide(90)).toBe('right')
  })
})
