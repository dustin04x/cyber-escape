// Pure game rules: choices, gauges, the ending and the saved game.
import { GAUGE_IDS, type Card, type Content, type GaugeId } from './content'

export type ChoiceSide = 'help' | 'harm'
export type Choice = { side: 'help' } | { side: 'harm'; repair?: string }
export type Choices = Readonly<Record<string, Choice>>
export type Mode = 'all' | 'short'
export interface Game {
  mode: Mode
  choices: Choices
}
export type Gauges = Record<GaugeId, number>

export const EMPTY_GAME: Game = { mode: 'all', choices: {} }

export function play(game: Game, id: string, side: ChoiceSide): Game {
  return { ...game, choices: { ...game.choices, [id]: { side } } }
}

export function unplay(game: Game, id: string): Game {
  const choices = { ...game.choices }
  delete choices[id]
  return { ...game, choices }
}

export function repair(game: Game, id: string, safeguard: string): Game {
  if (game.choices[id]?.side !== 'harm') return game
  return { ...game, choices: { ...game.choices, [id]: { side: 'harm', repair: safeguard } } }
}

/** What one card's choice adds to each gauge before scaling. */
function cardSum(content: Content, card: Card, choice: Choice): Gauges {
  const effects = choice.side === 'help' ? card.effects.helpful : card.effects.harmful
  const sum: Gauges = { health: 0, planet: 0, freedom: 0, sharing: 0 }
  for (const g of GAUGE_IDS) sum[g] = effects[g] ?? 0
  if (choice.side === 'harm' && choice.repair) {
    const safeguard = content.safeguards.find((s) => s.id === choice.repair)
    // Gives back half of the harm, rounded up: never better than neutral by more than that half step.
    if (safeguard) sum[safeguard.gauge] += Math.ceil(Math.abs(Math.min(0, effects[safeguard.gauge] ?? 0)) / 2)
  }
  return sum
}

/** `visit` is the number of cards in the visit, so a short visit moves the world as much as a full one. */
export function gaugeValues(content: Content, choices: Choices, visit = content.innovations.length): Gauges {
  const total: Gauges = { health: 0, planet: 0, freedom: 0, sharing: 0 }
  for (const card of content.innovations) {
    const choice = choices[card.id]
    if (!choice) continue
    const sum = cardSum(content, card, choice)
    for (const g of GAUGE_IDS) total[g] += sum[g]
  }
  const scale = 42 / visit
  const values: Gauges = { health: 0, planet: 0, freedom: 0, sharing: 0 }
  for (const g of GAUGE_IDS) values[g] = Math.round(Math.min(100, Math.max(0, 50 + scale * total[g])))
  return values
}

export type Aim = 'good' | 'elsewhere' | 'missed'

export function aim(card: Card, gauge: GaugeId): Aim {
  const harm = card.effects.harmful
  const here = harm[gauge] ?? 0
  if (here >= 0) return 'missed'
  return here === Math.min(...GAUGE_IDS.map((g) => harm[g] ?? 0)) ? 'good' : 'elsewhere'
}

export type Headline = { kind: 'none' } | { kind: 'fragile'; gauge: GaugeId } | { kind: 'good' } | { kind: 'open' }

export function headline(values: Gauges, played: number): Headline {
  if (played === 0) return { kind: 'none' }
  const lowest = GAUGE_IDS.reduce((a, b) => (values[b] < values[a] ? b : a))
  if (values[lowest] < 35) return { kind: 'fragile', gauge: lowest }
  if (GAUGE_IDS.every((g) => values[g] >= 60)) return { kind: 'good' }
  return { kind: 'open' }
}

export function counts(content: Content, choices: Choices) {
  const made = content.innovations.flatMap((c) => choices[c.id] ?? [])
  return {
    helped: made.filter((c) => c.side === 'help').length,
    harmed: made.filter((c) => c.side === 'harm').length,
    repaired: made.filter((c) => c.side === 'harm' && c.repair).length,
    left: content.innovations.length - made.length,
  }
}

/** The cards of the current visit, in play order. */
export function sequence(content: Content, mode: Mode): Card[] {
  if (mode === 'all' || content.shortVisit.length === 0) return content.innovations
  return content.innovations.filter((c) => content.shortVisit.includes(c.id))
}

/** The next card without a choice after `fromId` (wrapping), or null when the visit is complete. */
export function nextCard(content: Content, game: Game, fromId?: string): Card | null {
  const cards = sequence(content, game.mode)
  const from = content.innovations.find((c) => c.id === fromId)
  const open = cards.filter((c) => !game.choices[c.id] && c.id !== fromId)
  return open.find((c) => from !== undefined && c.year > from.year) ?? open[0] ?? null
}

export const SAVE_KEY = 'lmm.choices.v1'

export function serialize(game: Game): string {
  return JSON.stringify({ v: 1, mode: game.mode, choices: game.choices })
}

/** Anything corrupt, old or unknown is dropped without a message. */
export function restore(content: Content, saved: string | null): Game {
  if (!saved) return EMPTY_GAME
  let data: unknown
  try {
    data = JSON.parse(saved)
  } catch {
    return EMPTY_GAME
  }
  if (typeof data !== 'object' || data === null || !('v' in data) || data.v !== 1) return EMPTY_GAME
  const stored = 'choices' in data && typeof data.choices === 'object' && data.choices !== null ? data.choices : {}
  const choices: Record<string, Choice> = {}
  for (const [id, value] of Object.entries(stored)) {
    if (!content.innovations.some((c) => c.id === id) || typeof value !== 'object' || value === null) continue
    const side: unknown = 'side' in value ? value.side : undefined
    const fix: unknown = 'repair' in value ? value.repair : undefined
    if (side === 'help') choices[id] = { side }
    else if (side === 'harm') choices[id] = content.safeguards.some((s) => s.id === fix) ? { side, repair: String(fix) } : { side }
  }
  return { mode: 'mode' in data && data.mode === 'short' ? 'short' : 'all', choices }
}
