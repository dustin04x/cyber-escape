import { describe, expect, it } from 'vitest'
import { currentGap, initialState, isComplete, reducer } from '../../src/museum'

const pick = (s: typeof initialState, option: number) => reducer(s, { type: 'pick', id: 'philae', option })

describe('museum reducer', () => {
  it('fills the first gap with the right word and records nothing wrong', () => {
    const s = pick(initialState, 1) // comète
    expect(currentGap(s, 'philae')).toBe(1)
    expect(s.falseMemories).toEqual([])
  })

  it('fills the gap with a wrong word and records a false memory with its gap', () => {
    const s = pick(initialState, 0) // pizza
    expect(currentGap(s, 'philae')).toBe(1)
    expect(s.falseMemories).toEqual([{ id: 'philae', gap: 0, picked: 0 }])
  })

  it('is complete after the last gap, and ignores further picks', () => {
    let s = pick(pick(initialState, 1), 0) // comète, vide
    expect(isComplete(s, 'philae')).toBe(true)
    const again = pick(s, 2)
    expect(again).toBe(s)
    s = pick(pick(initialState, 2), 2)
    expect(s.falseMemories.map((f) => f.gap)).toEqual([0, 1])
  })

  it('ignores an option outside 0 to 2 and a non-integer option', () => {
    expect(pick(initialState, 3)).toBe(initialState)
    expect(pick(initialState, -1)).toBe(initialState)
    expect(pick(initialState, 1.5)).toBe(initialState)
  })

  it('keeps only a complete exhibit, once', () => {
    expect(reducer(initialState, { type: 'keep', id: 'philae' })).toBe(initialState)
    const done = pick(pick(initialState, 1), 0)
    const kept = reducer(done, { type: 'keep', id: 'philae' })
    expect(kept.kept).toEqual(['philae'])
    expect(reducer(kept, { type: 'keep', id: 'philae' })).toBe(kept)
  })

  it('does not mutate the previous state', () => {
    const before = JSON.stringify(initialState)
    pick(initialState, 0)
    expect(JSON.stringify(initialState)).toBe(before)
  })
})
