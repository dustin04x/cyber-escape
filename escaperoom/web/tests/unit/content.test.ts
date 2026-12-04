import { describe, expect, it } from 'vitest'
import { EXHIBITS, EXHIBIT_BY_ID, FICTION_RANGE, REAL_RANGE } from '../../src/content/exhibits'
import { gapTokens, splitPlaque } from '../../src/content/plaque'
import { EXHIBIT_IDS, type ExhibitId, type Lang } from '../../src/content/types'

const LANGS: Lang[] = ['fr', 'en']

// Independent answer key, written from docs/content.md. It catches a wrong `correct` index.
const KEY: Record<ExhibitId, { fr: [string, string]; en: [string, string] }> = {
  crispr: { fr: ['ciseaux', '2020'], en: ['scissors', '2020'] },
  philae: { fr: ['comète', 'vide'], en: ['comet', 'ran down'] },
  paris: { fr: ['2', '1,5'], en: ['2', '1.5'] },
  ligo: { fr: ['trous noirs', '2017'], en: ['black holes', '2017'] },
  mrna: { fr: ['ARN', '2023'], en: ['RNA', '2023'] },
  dart: { fr: ['33', 'change'], en: ['33', 'changed'] },
  boulangeries: { fr: ['boulangers', 'chaleur'], en: ['bakers', 'heat'] },
  parapluie: { fr: ['stocke', 'arrose'], en: ['stores', 'waters'] },
  lavoirs: { fr: ['rencontre', 'filtre'], en: ['meet', 'filter'] },
  fil: { fr: ['retrouver', 'souvenait'], en: ['recover', 'remembered'] },
  gestes: { fr: ['réparer', 'toutes et tous'], en: ['fixing', 'everyone'] },
  musee: { fr: ['réunis', 'construire'], en: ['gathered', 'build'] },
}

describe('the twelve exhibits', () => {
  it('are twelve, with unique ids that match the id list', () => {
    expect(EXHIBITS).toHaveLength(12)
    expect(new Set(EXHIBITS.map((e) => e.id)).size).toBe(12)
    expect(EXHIBITS.map((e) => e.id).sort()).toEqual([...EXHIBIT_IDS].sort())
    for (const id of EXHIBIT_IDS) expect(EXHIBIT_BY_ID[id].id).toBe(id)
  })

  it('have a title, a plaque and a hidden side in French and in English', () => {
    for (const e of EXHIBITS) {
      for (const lang of LANGS) {
        for (const field of ['title', 'plaque', 'hidden'] as const) {
          expect(e[lang][field].trim(), `${e.id}.${lang}.${field}`).not.toBe('')
        }
      }
      expect(e.fr.title, e.id).not.toBe(e.en.title)
    }
  })

  it('have exactly as many tokens as gaps, numbered from 1', () => {
    for (const e of EXHIBITS) {
      for (const lang of LANGS) {
        const tokens = gapTokens(e[lang].plaque)
        expect(tokens, `${e.id}.${lang}`).toEqual([1, 2])
        expect(e[lang].options, `${e.id}.${lang}`).toHaveLength(tokens.length)
      }
      expect(e.correct).toHaveLength(2)
    }
  })

  it('give every gap three distinct options and a valid correct index', () => {
    for (const e of EXHIBITS) {
      for (const lang of LANGS) {
        e[lang].options.forEach((opts, gap) => {
          expect(opts, `${e.id}.${lang}.${gap}`).toHaveLength(3)
          expect(new Set(opts).size, `${e.id}.${lang}.${gap}`).toBe(3)
          for (const o of opts) expect(o.trim()).not.toBe('')
        })
      }
      e.correct.forEach((c, gap) => {
        expect(Number.isInteger(c) && c >= 0 && c <= 2, `${e.id}.${gap}`).toBe(true)
      })
    }
  })

  it('point to the right words, according to the independent answer key', () => {
    for (const e of EXHIBITS) {
      for (const lang of LANGS) {
        const words = e.correct.map((c, gap) => e[lang].options[gap]![c])
        expect(words, `${e.id}.${lang}`).toEqual(KEY[e.id][lang])
      }
    }
  })

  it('keep numeric options identical in both languages (same position, same number)', () => {
    const num = (s: string) => s.replace(',', '.')
    for (const e of EXHIBITS) {
      e.fr.options.forEach((opts, gap) => {
        opts.forEach((o, i) => {
          if (/^[\d.,]+$/.test(o)) expect(num(e.en.options[gap]![i]!), `${e.id}.${gap}.${i}`).toBe(num(o))
        })
      })
    }
  })

  it('make the correct words fill the plaque into a sentence with no token left', () => {
    for (const e of EXHIBITS) {
      for (const lang of LANGS) {
        const filled = splitPlaque(e[lang].plaque)
          .map((p) => (p.kind === 'text' ? p.text : e[lang].options[p.gap]![e.correct[p.gap]!]))
          .join('')
        expect(filled).not.toContain('[[')
        for (const w of KEY[e.id][lang]) expect(filled).toContain(w)
      }
    }
  })
})

describe('real and fiction', () => {
  it('lists years in order, real in 2006 to 2026 and fiction in 2027 to 2046', () => {
    const years = EXHIBITS.map((e) => e.year)
    expect(years).toEqual([...years].sort((a, b) => a - b))
    for (const e of EXHIBITS) {
      const [lo, hi] = e.kind === 'real' ? REAL_RANGE : FICTION_RANGE
      expect(e.year, e.id).toBeGreaterThanOrEqual(lo)
      expect(e.year, e.id).toBeLessThanOrEqual(hi)
    }
    expect(EXHIBITS.filter((e) => e.kind === 'real')).toHaveLength(6)
    expect(EXHIBITS.filter((e) => e.kind === 'fiction')).toHaveLength(6)
  })

  it('gives every real exhibit at least one https source', () => {
    for (const e of EXHIBITS.filter((x) => x.kind === 'real')) {
      expect(e.sources.length, e.id).toBeGreaterThanOrEqual(1)
      for (const s of e.sources) {
        expect(s.label.trim()).not.toBe('')
        expect(s.url, e.id).toMatch(/^https:\/\//)
      }
    }
  })

  it('flags every fiction exhibit and gives it no source', () => {
    for (const e of EXHIBITS.filter((x) => x.kind === 'fiction')) {
      expect(e.sources, e.id).toEqual([])
      expect(e.year, e.id).toBeGreaterThan(2026)
    }
  })

  it('never names a real company or product in a fiction exhibit', () => {
    const real = /\b(NASA|ESA|Google|Apple|Pfizer|BioNTech|Moderna|Tesla|Amazon|Microsoft|SpaceX|Nobel|LIGO|CRISPR)\b/i
    for (const e of EXHIBITS.filter((x) => x.kind === 'fiction')) {
      for (const lang of LANGS) {
        const text = `${e[lang].title} ${e[lang].plaque} ${e[lang].hidden} ${e[lang].options.flat().join(' ')}`
        expect(text, `${e.id}.${lang}`).not.toMatch(real)
      }
    }
  })

  it('ties machines to the right exhibits', () => {
    expect(EXHIBIT_BY_ID.dart.machine).toBe('dart')
    expect(EXHIBIT_BY_ID.parapluie.machine).toBe('atelier')
    expect(EXHIBITS.filter((e) => e.machine).map((e) => e.id).sort()).toEqual(['crispr', 'dart', 'parapluie'])
  })
})

describe('plaque helpers', () => {
  it('splits text and gaps in order, with zero-based gap numbers', () => {
    expect(splitPlaque('a [[1]] b [[2]]')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'gap', gap: 0 },
      { kind: 'text', text: ' b ' },
      { kind: 'gap', gap: 1 },
    ])
  })

  it('handles a plaque without gaps and an empty plaque', () => {
    expect(splitPlaque('plain')).toEqual([{ kind: 'text', text: 'plain' }])
    expect(splitPlaque('')).toEqual([])
    expect(gapTokens('none')).toEqual([])
  })
})
