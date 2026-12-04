import { describe, expect, it } from 'vitest'
import { EMPTY_GAME, aim, counts, gaugeValues, headline, nextCard, play, repair, restore, serialize, unplay } from '../../../src/game/state'
import { fixture } from './fixture'

const content = fixture() // 3 cards, so one effect point is worth 14
const card = (id: string) => content.innovations.find((c) => c.id === id)!

describe('gauges', () => {
  it('start at 50 and move by 42 / N per effect point', () => {
    expect(gaugeValues(content, {})).toEqual({ health: 50, planet: 50, freedom: 50, sharing: 50 })
    expect(gaugeValues(content, play(EMPTY_GAME, 'card-a', 'help').choices)).toMatchObject({ health: 92, planet: 64 })
  })
  it('stay within 0 and 100', () => {
    let game = play(EMPTY_GAME, 'card-a', 'help')
    game = play(game, 'card-b', 'help')
    expect(gaugeValues(content, game.choices).planet).toBe(92)
    expect(gaugeValues({ ...content, innovations: [card('card-a')] }, game.choices).health).toBe(100)
  })
  it('replace a choice instead of adding to it', () => {
    const game = play(play(EMPTY_GAME, 'card-a', 'help'), 'card-a', 'harm')
    expect(gaugeValues(content, game.choices).health).toBe(8)
    expect(gaugeValues(content, unplay(game, 'card-a').choices).health).toBe(50)
  })
  it('a repair gives back half the harm, rounded up, and nothing where there was none', () => {
    const harmed = play(EMPTY_GAME, 'card-a', 'harm') // health -3, sharing -1
    expect(gaugeValues(content, repair(harmed, 'card-a', 'care').choices).health).toBe(36)
    expect(gaugeValues(content, repair(harmed, 'card-a', 'limits').choices).planet).toBe(50)
    expect(gaugeValues(content, repair(harmed, 'card-a', 'access').choices).sharing).toBe(50)
  })
  it('only a harmful choice can be repaired', () => {
    const helped = play(EMPTY_GAME, 'card-a', 'help')
    expect(repair(helped, 'card-a', 'care')).toBe(helped)
  })
})

describe('aim, headline, counts, order', () => {
  it('names how well a safeguard fits', () => {
    expect(aim(card('card-a'), 'health')).toBe('good')
    expect(aim(card('card-a'), 'sharing')).toBe('elsewhere')
    expect(aim(card('card-a'), 'planet')).toBe('missed')
  })
  it('takes the first matching headline', () => {
    const v = { health: 60, planet: 60, freedom: 60, sharing: 60 }
    expect(headline(v, 0)).toEqual({ kind: 'none' })
    expect(headline(v, 1)).toEqual({ kind: 'good' })
    expect(headline({ ...v, sharing: 59 }, 1)).toEqual({ kind: 'open' })
    expect(headline({ ...v, sharing: 35 }, 1)).toEqual({ kind: 'open' })
    expect(headline({ ...v, planet: 34, freedom: 20 }, 1)).toEqual({ kind: 'fragile', gauge: 'freedom' })
  })
  it('counts choices', () => {
    const game = repair(play(play(EMPTY_GAME, 'card-a', 'help'), 'card-b', 'harm'), 'card-b', 'care')
    expect(counts(content, game.choices)).toEqual({ helped: 1, harmed: 1, repaired: 1, left: 1 })
  })
  it('goes to the next unplayed card, wraps, then ends', () => {
    expect(nextCard(content, EMPTY_GAME)?.id).toBe('card-a')
    const b = play(EMPTY_GAME, 'card-b', 'help')
    expect(nextCard(content, b, 'card-b')?.id).toBe('card-c')
    const bc = play(b, 'card-c', 'help')
    expect(nextCard(content, bc, 'card-c')?.id).toBe('card-a')
    expect(nextCard(content, play(bc, 'card-a', 'harm'), 'card-a')).toBeNull()
    expect(nextCard(content, { ...b, mode: 'short' }, 'card-b')).toBeNull()
  })
})

describe('saved game', () => {
  it('round-trips', () => {
    const game = repair(play({ mode: 'short', choices: {} }, 'card-a', 'harm'), 'card-a', 'care')
    expect(restore(content, serialize(game))).toEqual(game)
  })
  it.each([null, '', 'not json', '3', 'null', '{"v":0,"choices":{"card-a":{"side":"help"}}}', '{"v":1,"choices":null}'])('ignores %s', (saved) => {
    expect(restore(content, saved)).toEqual(EMPTY_GAME)
  })
  it('drops unknown cards, sides and safeguards', () => {
    const saved = JSON.stringify({ v: 1, choices: { gone: { side: 'help' }, 'card-a': { side: 'up' }, 'card-b': { side: 'harm', repair: 'magic' }, 'card-c': 4 } })
    expect(restore(content, saved).choices).toEqual({ 'card-b': { side: 'harm' } })
  })
})

it('a short visit moves the gauges as far as a full one', () => {
  const one = play(EMPTY_GAME, 'card-a', 'help').choices
  expect(gaugeValues(content, one, 1).health).toBeGreaterThanOrEqual(gaugeValues(content, one).health)
  expect(gaugeValues(content, one, content.innovations.length)).toEqual(gaugeValues(content, one))
})
