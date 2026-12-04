import { EXHIBIT_IDS, type ExhibitId } from './content/types'

// The notebook code. Format: <version letter><kept stops as base 36 bitmask>-<three Atelier indexes or x>.
// Example: a1f-012. The leading letter is the version, so the format can change later.
export const CODE_VERSION = 'a'

/** Indexes of the Atelier choices: material, gesture, need. Each 0 to 2. */
export type Invention = readonly [number, number, number]

export interface Visit {
  kept: readonly ExhibitId[]
  invention: Invention | null
}

const PATTERN = /^a([0-9a-z]{1,3})-(x|[0-2]{3})$/
const MAX_MASK = 2 ** EXHIBIT_IDS.length - 1

export function encode(visit: Visit): string {
  let mask = 0
  for (const id of visit.kept) mask |= 1 << EXHIBIT_IDS.indexOf(id)
  const inv = visit.invention ? visit.invention.join('') : 'x'
  return `${CODE_VERSION}${mask.toString(36)}-${inv}`
}

/** Reads a code or a "#s=code" fragment. Anything malformed gives null, never an error. */
export function decode(input: string): Visit | null {
  const raw = input.startsWith('#s=') ? input.slice(3) : input
  const m = PATTERN.exec(raw)
  if (!m) return null
  const mask = parseInt(m[1]!, 36)
  if (mask > MAX_MASK) return null
  const kept = EXHIBIT_IDS.filter((_, i) => (mask & (1 << i)) !== 0)
  const inv = m[2]!
  const invention = inv === 'x' ? null : ([Number(inv[0]), Number(inv[1]), Number(inv[2])] as const)
  return { kept, invention }
}

export function fragmentFor(visit: Visit): string {
  return visit.kept.length === 0 && visit.invention === null ? '' : `#s=${encode(visit)}`
}
