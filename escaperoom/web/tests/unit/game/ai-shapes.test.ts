import { describe, expect, it } from 'vitest'
import { parseForged, parseJournal } from '../../../src/ai/shapes'

const side = { moments: ['a', 'b', 'c'], prediction: 'p', effects: { health: 9, planet: -9, other: 2 } }
const card = { refused: false, emoji: '🐝', title: 't'.repeat(200), pitch: 'x', dilemma: 'd', helpful: side, harmful: side }

describe('model output is treated as untrusted', () => {
  it('cuts texts and moments to size and clamps the gauges', () => {
    const parsed = parseForged(card)
    expect(parsed.title).toHaveLength(70)
    expect(parsed.helpful.moments).toEqual(['a', 'b'])
    expect(parsed.helpful.effects).toEqual({ health: 3, planet: -3 })
  })
  it('rejects a card or a front page with missing parts', () => {
    expect(() => parseForged({ ...card, helpful: {} })).toThrow()
    expect(() => parseJournal({ headline: 'h', subhead: 's', articles: [], quote: 'q' })).toThrow()
  })
  it('keeps a refusal empty', () => {
    expect(parseForged({ refused: true, title: 'ignored' }).title).toBe('')
  })
})
