import { describe, expect, it } from 'vitest'
import { dictionaries, format } from '../../src/i18n/dict'

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

describe('dictionary', () => {
  it('has the same keys in French and English', () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(dictionaries.fr).sort())
  })

  it('has no empty string and the same placeholders in both languages', () => {
    for (const key of Object.keys(dictionaries.fr) as (keyof typeof dictionaries.fr)[]) {
      expect(dictionaries.fr[key].trim(), `fr.${key}`).not.toBe('')
      expect(dictionaries.en[key].trim(), `en.${key}`).not.toBe('')
      expect(placeholders(dictionaries.en[key]), key).toBe(placeholders(dictionaries.fr[key]))
    }
  })

  it('does not leave English text in the French name and vice versa', () => {
    expect(dictionaries.fr.name).toBe('Musée de la Dernière Minute')
    expect(dictionaries.en.name).toBe('The Last Minute Museum')
  })
})

describe('format', () => {
  it('fills placeholders and leaves unknown ones visible', () => {
    expect(format('a {x} b {y}', { x: 1 })).toBe('a 1 b {y}')
  })
})
