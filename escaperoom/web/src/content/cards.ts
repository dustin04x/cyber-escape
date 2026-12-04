import type { ExhibitId } from './types'

// "why", "who" and the pre-written Ombre question of each card (docs/content.md, revision 2).
// This file has no value imports: the card export script loads it with plain Node.

export interface CardExtra {
  why: string
  who: string
  question: string
}

const c = (why: string, who: string, question: string): CardExtra => ({ why, who, question })

export const CARD_EXTRAS: Readonly<Record<ExhibitId, { fr: CardExtra; en: CardExtra }>> = {
  crispr: {
    fr: c("Elle permet de modifier l'ADN avec précision, en quelques semaines, selon le comité Nobel.", 'Emmanuelle Charpentier et Jennifer Doudna, prix Nobel de chimie 2020.', "Qui devrait décider de qui reçoit le crédit d'une invention née de plusieurs équipes ?"),
    en: c('It lets researchers change DNA with high precision, within weeks, according to the Nobel committee.', 'Emmanuelle Charpentier and Jennifer Doudna, 2020 Nobel laureates in Chemistry.', 'Who should decide who gets the credit for an invention that came from several teams?'),
  },
  philae: {
    fr: c("C'est le premier atterrisseur posé sur une comète, malgré des harpons en panne.", "La mission Rosetta de l'ESA.", 'Un échec partiel compte-t-il comme une réussite ?'),
    en: c('It is the first lander to touch down on a comet, despite failed harpoons.', "ESA's Rosetta mission.", 'Does a partial failure count as a success?'),
  },
  paris: {
    fr: c("Il donne un cadre commun : bien en dessous de 2 °C, et l'effort vers 1,5 °C.", 'Les Parties réunies à la COP21, à Paris.', 'Un cap sans résultat garanti sert-il à quelque chose ?'),
    en: c('It gives a shared frame: well below 2 °C, with efforts towards 1.5 °C.', 'The Parties gathered at COP21, in Paris.', 'Is a course without a guaranteed result worth anything?'),
  },
  ligo: {
    fr: c("Ce sont les premières ondes gravitationnelles détectées, nées de la fusion de deux trous noirs à environ 1,3 milliard d'années-lumière.", 'Les détecteurs LIGO. Le Nobel de physique 2017 est allé à Rainer Weiss, Barry Barish et Kip Thorne.', "Que perd-on quand un créateur disparaît avant la reconnaissance ?"),
    en: c('They are the first gravitational waves detected, from two black holes merging about 1.3 billion light years away.', 'The LIGO detectors. The 2017 Nobel Prize in Physics went to Rainer Weiss, Barry Barish and Kip Thorne.', 'What is lost when a founder dies before the recognition?'),
  },
  mrna: {
    fr: c('Avec des modifications de bases, la réaction inflammatoire était presque supprimée, selon le comité Nobel.', 'Katalin Karikó et Drew Weissman, prix Nobel de médecine 2023.', 'Combien d\'idées attendent encore quinze ans dans un tiroir ?'),
    en: c('With base modifications, the inflammatory reaction was almost removed, according to the Nobel committee.', 'Katalin Karikó and Drew Weissman, 2023 Nobel laureates in Medicine.', 'How many ideas are still waiting fifteen years in a drawer?'),
  },
  dart: {
    fr: c("Un test volontaire : l'orbite de Dimorphos a raccourci d'environ 33 minutes.", 'La NASA, avec la sonde DART.', 'Un test réussi sur une cible inoffensive prouve-t-il que nous sommes prêts ?'),
    en: c("A deliberate test: Dimorphos's orbit got shorter by about 33 minutes.", 'NASA, with the DART probe.', 'Does a successful test on a harmless target prove we are ready?'),
  },
  boulangeries: {
    fr: c("Parce que la chaleur perdue d'un four peut chauffer un escalier.", 'Un collectif de boulangers imaginaire.', 'Que se passe-t-il le jour où la boulangerie ferme ?'),
    en: c('Because the lost heat of an oven can warm a stairwell.', 'An imaginary collective of bakers.', 'What happens the day the bakery closes?'),
  },
  parapluie: {
    fr: c("Parce qu'une idée absurde de concours a fini par servir à tout un quartier.", 'Un inventeur imaginaire de 2032.', 'Qui porte l\'objet quand il pèse trois kilos ?'),
    en: c('Because an absurd contest idea ended up serving a whole neighbourhood.', 'An imaginary inventor of 2032.', 'Who carries the object when it weighs three kilos?'),
  },
  lavoirs: {
    fr: c("Parce qu'un vieux lavoir peut redevenir un lieu commun.", 'Trente villages imaginaires.', "Qui décide qui a droit à l'eau ?"),
    en: c('Because an old wash-house can become a common place again.', 'Thirty imaginary villages.', 'Who decides who has a right to the water?'),
  },
  fil: {
    fr: c("Parce que certaines découvertes naissent d'un oubli.", 'Un technicien imaginaire.', "Peut-on se fier à ce qu'on ne comprend pas ?"),
    en: c('Because some discoveries start with something forgotten.', 'An imaginary technician.', 'Can we trust what we do not understand?'),
  },
  gestes: {
    fr: c("Parce que réparer s'apprend en regardant des mains.", 'Des artisans et des grands-parents imaginaires.', "Un geste enregistré remplace-t-il la main qui l'enseigne ?"),
    en: c('Because repair is learned by watching hands.', 'Imaginary craftspeople and grandparents.', 'Does a recorded gesture replace the hand that teaches it?'),
  },
  musee: {
    fr: c("Parce qu'un musée du futur sert à donner envie d'agir.", 'Des gens réunis la nuit du 3 au 4 décembre 2026, dans la fiction.', 'Et vous, que ferez-vous demain matin ?'),
    en: c('Because a museum of the future is there to make you want to act.', 'People gathered on the night of 3 to 4 December 2026, in the fiction.', 'And you, what will you do tomorrow morning?'),
  },
}

/** Fallback inspiration of the dispute, by need (watering, lighting, mending). A playful link, not a claim. */
export const FALLBACK_INSPIRATION: readonly [ExhibitId, ExhibitId, ExhibitId] = ['paris', 'philae', 'crispr']
