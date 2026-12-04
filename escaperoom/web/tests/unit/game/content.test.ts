import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { parseContent } from '../../../src/game/content'
import { CONTENT } from '../../../src/game/data'
import shipped from '../../../src/content/innovations.json'
import { rawFixture } from './fixture'

const errorsOf = (raw: unknown) => {
  const parsed = parseContent(raw)
  return parsed.ok ? [] : parsed.errors
}

describe('content validator', () => {
  it('accepts the shipped file', () => {
    expect(errorsOf(shipped)).toEqual([])
    expect(CONTENT.innovations.length).toBeGreaterThan(0)
  })

  it('sorts by year, drops unknown short-visit ids and falls back for unknown colour', () => {
    const parsed = parseContent(rawFixture())
    if (!parsed.ok) throw new Error('fixture invalid')
    expect(parsed.content.innovations.map((c) => c.year)).toEqual([2010, 2020, 2030])
    expect(parsed.content.shortVisit).toEqual(['card-b'])
    expect(parsed.content.innovations[2]!.colour).not.toBe('nope')
    expect(parsed.warnings).toEqual(['card "card-b": source to verify: To check'])
  })

  type Raw = ReturnType<typeof rawFixture>
  it('knows real from imagined, with a horizon ten years on for fiction', () => {
    const parsed = parseContent(rawFixture())
    if (!parsed.ok) throw new Error('fixture invalid')
    expect(parsed.content.innovations.map((c) => [c.kind, c.horizonYear])).toEqual([['real', 2040], ['real', 2040], ['imagined', 2040]])
  })

  // Guards our placeholder set only, so the owner's file is free to differ.
  it.runIf(shipped.placeholder)('the placeholder set has every year from 2006 to 2046, imagined after 2026', () => {
    expect(CONTENT.innovations.map((c) => c.year)).toEqual(Array.from({ length: 41 }, (_, i) => 2006 + i))
    for (const card of CONTENT.innovations) {
      expect(card.kind, card.id).toBe(card.year > 2026 ? 'imagined' : 'real')
      if (card.kind === 'imagined') expect(card.horizonYear, card.id).toBe(card.year + 10)
    }
  })

  const cases: [string, (r: Raw) => void, RegExp][] = [
    ['a repeated id', (r) => { r.innovations[1]!.id = r.innovations[0]!.id }, /id: repeated/],
    ['a repeated year', (r) => { r.innovations[1]!.year = r.innovations[0]!.year }, /already has a card/],
    ['a year out of range', (r) => { r.innovations[0]!.year = 2005 }, /year: 2006 to 2046/],
    ['a missing language field', (r) => { r.innovations[0]!.en.dilemma = '' }, /card "card-c"\.en\.dilemma: missing/],
    ['a text over its length', (r) => { r.innovations[0]!.fr.title = 'x'.repeat(61) }, /card "card-c"\.fr\.title: 61 characters/],
    ['an effect out of range', (r) => { r.innovations[0]!.effects.helpful.sharing = 4 }, /from -3 to 3/],
    ['no source', (r) => { r.innovations[1]!.sources = [] }, /at least one entry/],
    ['a checked source without https', (r) => { r.innovations[1]!.sources[0]!.url = 'http://example.org' }, /https/],
    ['a script link', (r) => { Object.assign(r.innovations[1]!.sources[0]!, { url: 'javascript:alert(1)', status: 'a-verifier' }) }, /https/],
    ['an imagined card with a source', (r) => { r.innovations[0]!.sources = r.innovations[1]!.sources }, /imagined card has none/],
    ['an unknown kind', (r) => { Object.assign(r.innovations[0]!, { kind: 'dream' }) }, /kind: "real" or "imagined"/],
    ['a horizon before the card', (r) => { Object.assign(r.innovations[0]!, { horizonYear: 2010 }) }, /horizonYear: a whole number after 2030/],
    ['no cards', (r) => { r.innovations = [] }, /at least one card/],
    ['a missing gauge', (r) => { r.gauges.pop() }, /exactly one "sharing"/],
    ['a wrong version', (r) => { r.schemaVersion = 2 }, /schemaVersion/],
  ]
  it.each(cases)('refuses %s', (_name, change, expected) => {
    const raw = rawFixture()
    change(raw)
    expect(errorsOf(raw).join('\n')).toMatch(expected)
  })

  it('refuses things that are not a content file', () => {
    for (const bad of [null, 3, [], {}]) expect(errorsOf(bad).length).toBeGreaterThan(0)
  })

  it('the build script passes the shipped file and fails an unreadable one', () => {
    const run = (...args: string[]) => execFileSync('node', ['scripts/validate-content.mjs', ...args], { stdio: 'pipe' }).toString()
    expect(run()).toContain('content ok')
    expect(() => run('package.json')).toThrow()
  })
})
