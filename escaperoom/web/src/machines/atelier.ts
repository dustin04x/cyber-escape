import type { Invention } from '../code'
import type { Lang } from '../content/types'

// Atelier Lépine, the machine of exhibit 8 (fiction). Word lists come from docs/content.md.
export interface Word {
  fr: string
  en: string
}

export const MATERIALS: readonly [Word, Word, Word] = [
  { fr: 'algue', en: 'Seaweed' },
  { fr: 'papier', en: 'Paper' },
  { fr: 'cuivre', en: 'Copper' },
]
export const GESTURES: readonly [Word, Word, Word] = [
  { fr: 'plier', en: 'folding' },
  { fr: 'secouer', en: 'shaking' },
  { fr: 'chanter', en: 'singing' },
]
export const NEEDS: readonly [Word, Word, Word] = [
  { fr: 'arroser', en: 'watering' },
  { fr: 'éclairer', en: 'lighting' },
  { fr: 'réparer', en: 'mending' },
]

/** One fiction line per need. */
export const NEED_CAPTIONS: readonly [Word, Word, Word] = [
  { fr: 'Elle arrose les jardins partagés du quartier.', en: "It waters the neighbourhood's shared gardens." },
  { fr: "Elle éclaire l'escalier avant le lever du soleil.", en: 'It lights the stairwell before sunrise.' },
  { fr: 'Elle remet en état ce que le quartier allait jeter.', en: 'It restores what the neighbourhood was about to throw away.' },
]

export function isInvention(value: readonly number[]): value is Invention {
  return value.length === 3 && value.every((n) => Number.isInteger(n) && n >= 0 && n <= 2)
}

/** FR: "Machine à {geste} en {matière} pour {besoin}". EN: "{Material} {gesture} machine for {need}". */
export function inventionName(lang: Lang, [m, g, n]: Invention): string {
  const mat = MATERIALS[m]![lang]
  const ges = GESTURES[g]![lang]
  const need = NEEDS[n]![lang]
  return lang === 'fr' ? `Machine à ${ges} en ${mat} pour ${need}` : `${mat} ${ges} machine for ${need}`
}

export function inventionCaption(lang: Lang, [, , n]: Invention): string {
  return NEED_CAPTIONS[n]![lang]
}

export const ALL_INVENTIONS: readonly Invention[] = MATERIALS.flatMap((_, m) =>
  GESTURES.flatMap((_, g) => NEEDS.map((_, n): Invention => [m, g, n])),
)
