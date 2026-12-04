import { describe, expect, it } from 'vitest'
import { EXHIBITS } from '../../src/content/exhibits'
import { TOURS, TOUR_IDS, isLastStop, nextStop, stepOf } from '../../src/content/tours'

describe('tours', () => {
  it('lists the stops of each tour in order', () => {
    expect(TOURS.express.stops).toEqual(['crispr', 'dart', 'musee'])
    expect(TOURS.ciel.stops).toEqual(['philae', 'ligo', 'dart'])
    expect(TOURS.cachee.stops).toEqual(EXHIBITS.map((e) => e.id))
    expect(TOURS.cachee.stops).toHaveLength(12)
  })

  it('only uses known exhibits, each once, in year order', () => {
    const year = Object.fromEntries(EXHIBITS.map((e) => [e.id, e.year]))
    for (const id of TOUR_IDS) {
      const stops = TOURS[id].stops
      expect(new Set(stops).size).toBe(stops.length)
      for (const s of stops) expect(year[s]).toBeDefined()
      const years = stops.map((s) => year[s]!)
      expect(years).toEqual([...years].sort((a, b) => a - b))
    }
  })

  it('shows the hidden side first only in the Face cachée tour', () => {
    expect(TOURS.cachee.hiddenFirst).toBe(true)
    expect(TOURS.express.hiddenFirst).toBe(false)
    expect(TOURS.ciel.hiddenFirst).toBe(false)
  })

  it('moves to the next stop, and ends at the last one', () => {
    expect(nextStop(TOURS.express, 'crispr')).toBe('dart')
    expect(nextStop(TOURS.express, 'dart')).toBe('musee')
    expect(nextStop(TOURS.express, 'musee')).toBeNull()
    expect(isLastStop(TOURS.express, 'musee')).toBe(true)
    expect(isLastStop(TOURS.express, 'dart')).toBe(false)
  })

  it('has no next stop and no step for an exhibit outside the tour', () => {
    expect(nextStop(TOURS.ciel, 'musee')).toBeNull()
    expect(stepOf(TOURS.ciel, 'musee')).toBeNull()
    expect(stepOf(TOURS.ciel, 'ligo')).toBe(2)
    expect(isLastStop(TOURS.ciel, 'musee')).toBe(false)
  })
})
