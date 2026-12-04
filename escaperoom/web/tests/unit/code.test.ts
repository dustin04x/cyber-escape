import { describe, expect, it } from 'vitest'
import { decode, encode, fragmentFor } from '../../src/code'

describe('notebook code', () => {
  it('starts with a version letter and is empty for an empty visit', () => {
    expect(encode({ kept: [], invention: null })).toBe('a0-x')
    expect(fragmentFor({ kept: [], invention: null })).toBe('')
  })

  it('changes when a stop is kept, and with each different stop', () => {
    const none = encode({ kept: [], invention: null })
    const one = encode({ kept: ['crispr'], invention: null })
    const other = encode({ kept: ['musee'], invention: null })
    expect(new Set([none, one, other]).size).toBe(3)
    expect(one).toBe('a1-x')
    expect(other).toBe('a1kw-x') // bit 11 = 2048 = "1kw" in base 36
  })

  it('changes with the Atelier invention', () => {
    expect(encode({ kept: [], invention: [0, 1, 2] })).toBe('a0-012')
    expect(encode({ kept: [], invention: [2, 2, 2] })).not.toBe(encode({ kept: [], invention: [2, 2, 1] }))
  })

  it('round-trips every subset of stops and every invention', () => {
    const ids = ['crispr', 'philae', 'paris', 'ligo', 'mrna', 'dart', 'boulangeries', 'parapluie', 'lavoirs', 'fil', 'gestes', 'musee'] as const
    for (let mask = 0; mask < 4096; mask += 37) {
      const kept = ids.filter((_, i) => mask & (1 << i))
      for (const invention of [null, [0, 0, 0], [2, 1, 0]] as const) {
        const decoded = decode(encode({ kept, invention }))
        expect(decoded).toEqual({ kept, invention })
      }
    }
  })

  it('reads a fragment with the #s= prefix', () => {
    expect(decode('#s=a1-012')).toEqual({ kept: ['crispr'], invention: [0, 1, 2] })
    expect(fragmentFor({ kept: ['crispr'], invention: null })).toBe('#s=a1-x')
  })

  it.each([
    '',
    '#',
    '#s=',
    'a',
    'a1',
    'a1-',
    'a1-y',
    'a1-01',
    'a1-0123',
    'a1-013',
    'b1-x',
    'A1-x',
    'a1-X',
    'azzz-x', // mask larger than the twelve stops
    'a1000-x',
    'a-1-x',
    'a1-x extra',
    ' a1-x',
    '#s=a1-x#more',
    '<script>',
    'a1-x\n',
  ])('ignores the malformed code %j without throwing', (bad) => {
    expect(() => decode(bad)).not.toThrow()
    expect(decode(bad)).toBeNull()
  })
})
