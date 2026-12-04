// The shape of content/innovations.json and its validator. See design/v2/data-schema.md.
// No imports and erasable syntax only: scripts/validate-content.mjs runs this file with plain Node.

export const GAUGE_IDS = ['health', 'planet', 'freedom', 'sharing'] as const
export type GaugeId = (typeof GAUGE_IDS)[number]

export const COLOURS = ['sun', 'coral', 'sky', 'mint', 'grape', 'pink', 'lime', 'tangerine'] as const
export type Colour = (typeof COLOURS)[number]

export const YEAR_FIRST = 2006
export const YEAR_END = 2046

export type Effects = Partial<Record<GaugeId, number>>

export interface Side {
  moments: string[]
  prediction: string
}

export interface CardText {
  title: string
  happened: string
  easy?: string
  dilemma: string
  helpful: Side
  harmful: Side & { repair: string }
}

export interface Source {
  label: string
  url: string
  status: 'checked' | 'a-verifier'
}

export interface Photo {
  src: string
  fit: 'cover' | 'contain'
  fr: string
  en: string
  credit: string
  url: string
}

export interface Card {
  id: string
  year: number
  /** "imagined" cards are fiction: no sources, and every screen says so. */
  kind: 'real' | 'imagined'
  /** The year this card's two predictions speak about. */
  horizonYear: number
  colour: Colour
  artwork: string
  fr: CardText
  en: CardText
  effects: { helpful: Effects; harmful: Effects }
  sources: Source[]
  /** A photo of the innovation. Without one, the card shows a drawing. */
  image?: Photo
  /** Three short steps showing how it works. */
  steps?: { fr: string[]; en: string[] }
}

export interface Named {
  id: GaugeId
  fr: string
  en: string
}

export interface Safeguard {
  id: string
  gauge: GaugeId
  fr: string
  en: string
}

export interface Content {
  placeholder: boolean
  horizonYear: number
  gauges: Named[]
  safeguards: Safeguard[]
  shortVisit: string[]
  /** Sorted by year. */
  innovations: Card[]
}

export type Parsed = { ok: true; content: Content; warnings: string[] } | { ok: false; errors: string[]; warnings: string[] }

type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isGaugeId = (v: unknown): v is GaugeId => GAUGE_IDS.some((g) => g === v)
const isColour = (v: unknown): v is Colour => COLOURS.some((c) => c === v)

export function parseContent(raw: unknown): Parsed {
  const errors: string[] = []
  const warnings: string[] = []

  const obj = (v: unknown, where: string): Obj => {
    if (isObj(v)) return v
    errors.push(`${where}: expected an object`)
    return {}
  }
  const list = (v: unknown, where: string): unknown[] => {
    if (Array.isArray(v)) return v
    errors.push(`${where}: expected a list`)
    return []
  }
  const text = (v: unknown, where: string, max = 120): string => {
    if (typeof v !== 'string' || v.trim() === '') {
      errors.push(`${where}: missing text`)
      return ''
    }
    const length = [...v].length
    if (length > max) errors.push(`${where}: ${length} characters, the limit is ${max}`)
    return v
  }

  const root = obj(raw, 'file')
  if (root.schemaVersion !== 1) errors.push('schemaVersion: must be 1')
  if (typeof root.placeholder !== 'boolean') errors.push('placeholder: must be true or false')
  const horizonYear = root.horizonYear
  if (typeof horizonYear !== 'number' || !Number.isInteger(horizonYear)) errors.push('horizonYear: must be a whole number')

  const gauges: Named[] = []
  for (const [i, v] of list(root.gauges, 'gauges').entries()) {
    const g = obj(v, `gauges[${i}]`)
    if (isGaugeId(g.id)) gauges.push({ id: g.id, fr: text(g.fr, `gauges.${g.id}.fr`, 20), en: text(g.en, `gauges.${g.id}.en`, 20) })
    else errors.push(`gauges[${i}].id: unknown gauge`)
  }
  for (const id of GAUGE_IDS) if (gauges.filter((g) => g.id === id).length !== 1) errors.push(`gauges: exactly one "${id}" is required`)

  const safeguards: Safeguard[] = []
  for (const [i, v] of list(root.safeguards, 'safeguards').entries()) {
    const s = obj(v, `safeguards[${i}]`)
    const id = text(s.id, `safeguards[${i}].id`, 40)
    if (isGaugeId(s.gauge)) safeguards.push({ id, gauge: s.gauge, fr: text(s.fr, `safeguards.${id}.fr`, 60), en: text(s.en, `safeguards.${id}.en`, 60) })
    else errors.push(`safeguards[${i}].gauge: unknown gauge`)
  }
  for (const id of GAUGE_IDS) if (safeguards.filter((s) => s.gauge === id).length !== 1) errors.push(`safeguards: exactly one for "${id}" is required`)
  if (new Set(safeguards.map((s) => s.id)).size !== safeguards.length) errors.push('safeguards: ids repeat')

  const side = (v: unknown, where: string): Side => {
    const s = obj(v, where)
    const moments = list(s.moments, `${where}.moments`)
    if (moments.length < 1 || moments.length > 3) errors.push(`${where}.moments: 1 to 3 required`)
    return { moments: moments.map((m, i) => text(m, `${where}.moments[${i}]`, 120)), prediction: text(s.prediction, `${where}.prediction`, 180) }
  }
  const block = (v: unknown, where: string): CardText => {
    const b = obj(v, where)
    const harmful = obj(b.harmful, `${where}.harmful`)
    return {
      title: text(b.title, `${where}.title`, 60),
      happened: text(b.happened, `${where}.happened`, 220),
      easy: b.easy === undefined ? undefined : text(b.easy, `${where}.easy`, 100),
      dilemma: text(b.dilemma, `${where}.dilemma`, 80),
      helpful: side(b.helpful, `${where}.helpful`),
      harmful: { ...side(harmful, `${where}.harmful`), repair: text(harmful.repair, `${where}.harmful.repair`, 140) },
    }
  }
  const effects = (v: unknown, where: string): Effects => {
    const out: Effects = {}
    for (const [key, n] of Object.entries(obj(v, where))) {
      if (!isGaugeId(key)) errors.push(`${where}.${key}: unknown gauge`)
      else if (typeof n !== 'number' || !Number.isInteger(n) || n < -3 || n > 3) errors.push(`${where}.${key}: whole number from -3 to 3`)
      else out[key] = n
    }
    return out
  }

  const rawCards = list(root.innovations, 'innovations')
  if (rawCards.length === 0) errors.push('innovations: at least one card is required')
  const ids = new Set<string>()
  const years = new Set<number>()
  const innovations = rawCards.map((v, i): Card => {
    const c = obj(v, `innovations[${i}]`)
    const id = typeof c.id === 'string' ? c.id : ''
    const where = id ? `card "${id}"` : `innovations[${i}]`
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) errors.push(`${where}.id: must be kebab-case`)
    if (ids.has(id)) errors.push(`${where}.id: repeated`)
    ids.add(id)

    const year = typeof c.year === 'number' ? c.year : 0
    if (!Number.isInteger(year) || year < YEAR_FIRST || year > YEAR_END) errors.push(`${where}.year: ${YEAR_FIRST} to ${YEAR_END}`)
    else if (years.has(year)) errors.push(`${where}.year: ${year} already has a card`)
    years.add(year)

    if (c.kind !== undefined && c.kind !== 'real' && c.kind !== 'imagined') errors.push(`${where}.kind: "real" or "imagined"`)
    const kind = c.kind === 'imagined' ? 'imagined' : 'real'
    if (c.horizonYear !== undefined && !(typeof c.horizonYear === 'number' && Number.isInteger(c.horizonYear) && c.horizonYear > year))
      errors.push(`${where}.horizonYear: a whole number after ${year}`)
    // Ten years on for fiction; the file's horizon for what already happened.
    const cardHorizon = typeof c.horizonYear === 'number' ? c.horizonYear : kind === 'imagined' ? year + 10 : Number(horizonYear)

    const sources = (kind === 'imagined' && c.sources === undefined ? [] : list(c.sources, `${where}.sources`)).map((s, j): Source => {
      const at = `${where}.sources[${j}]`
      const src = obj(s, at)
      const url = typeof src.url === 'string' ? src.url : ''
      const status = src.status === 'checked' ? 'checked' : 'a-verifier'
      if (src.status !== 'checked' && src.status !== 'a-verifier') errors.push(`${at}.status: "checked" or "a-verifier"`)
      // Only https becomes a link, whatever the status.
      if (url !== '' && !/^https:\/\/[^\s]+$/.test(url)) errors.push(`${at}.url: must be an https address`)
      if (url === '' && status === 'checked') errors.push(`${at}.url: a checked source needs an https address`)
      const label = text(src.label, `${at}.label`, 160)
      if (status === 'a-verifier') warnings.push(`${where}: source to verify: ${label}`)
      return { label, url, status }
    })
    if (kind === 'real' && sources.length === 0) errors.push(`${where}.sources: at least one entry`)
    if (kind === 'imagined' && sources.length > 0) errors.push(`${where}.sources: an imagined card has none`)

    let image: Photo | undefined
    if (c.image !== undefined) {
      const at = `${where}.image`
      const img = obj(c.image, at)
      const src = text(img.src, `${at}.src`, 160)
      const url = text(img.url, `${at}.url`, 400)
      // The picture is served by the museum itself; the credit link leads to its origin.
      if (src && !/^\/img\/[\w./-]+$/.test(src)) errors.push(`${at}.src: must be a file under /img/`)
      if (url && !/^https:\/\/[^\s]+$/.test(url)) errors.push(`${at}.url: must be an https address`)
      image = { src, url, fit: img.fit === 'contain' ? 'contain' : 'cover', fr: text(img.fr, `${at}.fr`, 160), en: text(img.en, `${at}.en`, 160), credit: text(img.credit, `${at}.credit`, 160) }
    }

    let steps: Card['steps']
    if (c.steps !== undefined) {
      const raw = obj(c.steps, `${where}.steps`)
      const three = (v: unknown, at: string) => {
        const items = list(v, at)
        if (items.length !== 3) errors.push(`${at}: exactly 3 steps`)
        return items.map((x, j) => text(x, `${at}[${j}]`, 48))
      }
      steps = { fr: three(raw.fr, `${where}.steps.fr`), en: three(raw.en, `${where}.steps.en`) }
    }

    const fx = obj(c.effects, `${where}.effects`)
    return {
      id,
      year,
      kind,
      horizonYear: cardHorizon,
      colour: isColour(c.colour) ? c.colour : COLOURS[i % COLOURS.length]!,
      artwork: typeof c.artwork === 'string' ? c.artwork : 'generic',
      fr: block(c.fr, `${where}.fr`),
      en: block(c.en, `${where}.en`),
      effects: { helpful: effects(fx.helpful, `${where}.effects.helpful`), harmful: effects(fx.harmful, `${where}.effects.harmful`) },
      sources,
      ...(image ? { image } : {}),
      ...(steps ? { steps } : {}),
    }
  })

  const shortVisit = root.shortVisit === undefined ? [] : list(root.shortVisit, 'shortVisit')

  if (errors.length > 0) return { ok: false, errors, warnings }
  return {
    ok: true,
    warnings,
    content: {
      placeholder: root.placeholder === true,
      horizonYear: Number(horizonYear),
      gauges: GAUGE_IDS.map((id) => gauges.find((g) => g.id === id)!),
      safeguards,
      shortVisit: [...new Set(shortVisit.filter((v): v is string => typeof v === 'string' && ids.has(v)))],
      innovations: innovations.sort((a, b) => a.year - b.year),
    },
  }
}
