export type Lang = 'fr' | 'en'
export type Kind = 'real' | 'fiction'
export type Room = 'ciel' | 'vivant' | 'ensemble' | 'lepine' | 'sortie'
export type MachineId = 'dart' | 'atelier' | 'crispr'

export const EXHIBIT_IDS = [
  'crispr',
  'philae',
  'paris',
  'ligo',
  'mrna',
  'dart',
  'boulangeries',
  'parapluie',
  'lavoirs',
  'fil',
  'gestes',
  'musee',
] as const
export type ExhibitId = (typeof EXHIBIT_IDS)[number]

/** Three words for one gap. Wrong words are absurd on purpose, never plausible. */
export type Options = readonly [string, string, string]

export interface ExhibitText {
  title: string
  /** Contains the tokens [[1]] and [[2]], one per gap. */
  plaque: string
  /** The downside or limit ("face cachée"). */
  hidden: string
  /** Options for gap 1 and gap 2, in the same order in French and English. */
  options: readonly [Options, Options]
}

export interface Source {
  label: string
  url: string
}

export interface Exhibit {
  id: ExhibitId
  year: number
  kind: Kind
  room: Room
  machine?: MachineId
  /** Index (0 to 2) of the correct option for gap 1 and gap 2. Shared by both languages. */
  correct: readonly [number, number]
  fr: ExhibitText
  en: ExhibitText
  /** Real exhibits list at least one source. Fiction has none. */
  sources: readonly Source[]
}
