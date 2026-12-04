import type { ExhibitId } from './types'

// The six seed inventions of the visitors' room (docs/content.md, "Seed inventions").
// They are fiction by imaginary visitors. They are mirrored in supabase/seed.sql (generated
// by scripts/gen-seed.mjs, checked by a test) and are the offline fallback list of the room.
// No digits, no names, no links. This file has no value imports on purpose: the server and
// the seed script both load it.

export interface SeedText {
  name: string
  plaque: string
  limit: string
}

export interface SeedInvention {
  /** 1 to 6. Stable, the database id is derived from it. */
  n: number
  /** Indexes of material, gesture and need in the Atelier word lists. */
  parts: readonly [number, number, number]
  inspirationId: ExhibitId
  fr: SeedText
  en: SeedText
}

export const SEED_INVENTIONS: readonly SeedInvention[] = [
  {
    n: 1,
    parts: [0, 0, 0],
    inspirationId: 'paris',
    fr: {
      name: 'Machine à plier en algue pour arroser',
      plaque:
        'Une algue séchée se replie en entonnoir quand il pleut et conduit l\'eau vers les bacs du quartier. Elle se déplie au soleil.',
      limit: 'Elle sèche mal l\'hiver et sent la mer jusqu\'au printemps.',
    },
    en: {
      name: 'Seaweed folding machine for watering',
      plaque:
        'A dried seaweed sheet folds into a funnel when it rains and sends water to the neighbourhood planters. It unfolds in the sun.',
      limit: 'It dries badly in winter and smells of the sea until spring.',
    },
  },
  {
    n: 2,
    parts: [1, 1, 1],
    inspirationId: 'philae',
    fr: {
      name: 'Machine à secouer en papier pour éclairer',
      plaque:
        'Un lampion de papier s\'allume quand on le secoue, une minute par secousse. Les enfants l\'ont adopté pour traverser la cour le soir.',
      limit: 'Il s\'éteint au premier coup de vent.',
    },
    en: {
      name: 'Paper shaking machine for lighting',
      plaque: 'A paper lantern lights up when shaken, one minute per shake. Children adopted it to cross the yard in the evening.',
      limit: 'It goes out at the first gust of wind.',
    },
  },
  {
    n: 3,
    parts: [2, 2, 2],
    inspirationId: 'crispr',
    fr: {
      name: 'Machine à chanter en cuivre pour réparer',
      plaque: 'Un cône de cuivre chante la note juste quand une pièce est bien remontée. On répare à l\'oreille, sans notice.',
      limit: 'Il faut une oreille musicale, et tout le monde n\'en a pas.',
    },
    en: {
      name: 'Copper singing machine for mending',
      plaque: 'A copper cone sings the right note when a part is put back correctly. You repair by ear, without a manual.',
      limit: 'It takes a musical ear, and not everyone has one.',
    },
  },
  {
    n: 4,
    parts: [0, 2, 1],
    inspirationId: 'philae',
    fr: {
      name: 'Machine à chanter en algue pour éclairer',
      plaque:
        'Une algue lumineuse brille plus fort quand on lui chante. Les couloirs de l\'immeuble s\'éclairent à la chorale du soir.',
      limit: 'Elle s\'éteint si le chœur chante faux.',
    },
    en: {
      name: 'Seaweed singing machine for lighting',
      plaque: 'A glowing seaweed shines brighter when sung to. The building\'s corridors light up at the evening choir.',
      limit: 'It dims if the choir sings out of tune.',
    },
  },
  {
    n: 5,
    parts: [1, 0, 2],
    inspirationId: 'crispr',
    fr: {
      name: 'Machine à plier en papier pour réparer',
      plaque:
        'Un patron de papier se plie en pièce de rechange pour les vélos du quartier. Chaque pli est un geste de la Bibliothèque.',
      limit: 'Le papier ne tient pas sous la pluie.',
    },
    en: {
      name: 'Paper folding machine for mending',
      plaque: 'A paper template folds into a spare part for neighbourhood bikes. Each fold is a gesture from the Library.',
      limit: 'Paper does not survive rain.',
    },
  },
  {
    n: 6,
    parts: [2, 1, 0],
    inspirationId: 'paris',
    fr: {
      name: 'Machine à secouer en cuivre pour arroser',
      plaque: 'Une cloche de cuivre libère une dose d\'eau à chaque secousse. Le jardin partagé s\'arrose à la main, sans pompe.',
      limit: 'Un enfant enthousiaste peut noyer les radis.',
    },
    en: {
      name: 'Copper shaking machine for watering',
      plaque: 'A copper bell releases a dose of water at each shake. The shared garden is watered by hand, without a pump.',
      limit: 'An enthusiastic child can drown the radishes.',
    },
  },
]

/** Stable database id of a seed row. The last group holds n and the language. */
export function seedId(n: number, lang: 'fr' | 'en'): string {
  return `00000000-0000-4000-8000-${String(n).padStart(10, '0')}${lang === 'fr' ? '01' : '02'}`
}
