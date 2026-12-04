export type PlaquePart = { kind: 'text'; text: string } | { kind: 'gap'; gap: number }

const TOKEN = /\[\[(\d+)\]\]/g

/** Number of gaps in a plaque, from its tokens. */
export function gapTokens(plaque: string): number[] {
  return [...plaque.matchAll(TOKEN)].map((m) => Number(m[1]))
}

/** Splits a plaque into text and gap parts. Gap numbers are zero-based. */
export function splitPlaque(plaque: string): PlaquePart[] {
  const parts: PlaquePart[] = []
  let last = 0
  for (const m of plaque.matchAll(TOKEN)) {
    const at = m.index ?? 0
    if (at > last) parts.push({ kind: 'text', text: plaque.slice(last, at) })
    parts.push({ kind: 'gap', gap: Number(m[1]) - 1 })
    last = at + m[0].length
  }
  if (last < plaque.length) parts.push({ kind: 'text', text: plaque.slice(last) })
  return parts
}
