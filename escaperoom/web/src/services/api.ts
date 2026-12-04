// The only code that talks to the Rust API. The browser never calls a model and never writes to
// the database. Every failure resolves to an error code, so callers can show pre-written content.
import type { Lang } from '../content/types'

export type AiLevel = 'live' | 'resting' | 'front'
export type DataLevel = 'live' | 'readonly' | 'local'
export interface Status {
  ai: AiLevel
  data: DataLevel
  simulated: boolean
}
export const FRONT_ONLY: Status = { ai: 'front', data: 'local', simulated: false }

export type Source = 'ai' | 'mock' | 'prewritten'
export type Mark = 'clear' | 'imagined' | 'blurry' | 'refusal'
export interface Line {
  text: string
  source: Source
  mark: Mark
  sourceLabel?: string
  reason?: string
}
export interface Plaque {
  name: string
  plaque: string
  limit: string
  inspirationId: string
  parts: [number, number, number]
  lang: Lang
  origin: 'agents' | 'assembly'
}
export interface Signed {
  data: string
  expires: number
  signature: string
}
export interface Dispute {
  turns: (Line & { who: 'bricole' | 'ombre' })[]
  plaque: Plaque
  signed: Signed | null
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export interface Api {
  status(): Promise<Status>
  ask(exhibitId: string, lang: Lang, question: string): Promise<Result<Line>>
  challenge(exhibitId: string, lang: Lang): Promise<Result<Line>>
  atelier(parts: readonly number[], lang: Lang, word: string): Promise<Result<Dispute>>
  letter(lang: Lang, kept: readonly string[], parts: readonly number[] | null): Promise<Result<Line>>
  keep(exhibitId: string): Promise<Result<{ count: number }>>
  sign(parts: readonly number[], lang: Lang): Promise<Result<{ plaque: Plaque; signed: Signed }>>
  publish(signed: Signed): Promise<Result<{ id: string }>>
  report(id: string): Promise<Result<{ status: string | null }>>
}

const TIMEOUT_MS = 17_000

export function createApi(enabled: boolean, fetcher: typeof fetch = (...a) => fetch(...a)): Api {
  async function call<T>(path: string, body?: unknown): Promise<Result<T>> {
    if (!enabled) return { ok: false, error: 'unreachable' }
    try {
      const response = await fetcher(`/api/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      const json: unknown = await response.json()
      if (!response.ok) {
        const error = (json as { error?: unknown } | null)?.error
        return { ok: false, error: typeof error === 'string' ? error : 'unavailable' }
      }
      return { ok: true, value: json as T }
    } catch {
      return { ok: false, error: 'unreachable' }
    }
  }
  return {
    async status() {
      const r = await call<Status>('status')
      return r.ok && ['live', 'resting'].includes(r.value.ai) && ['live', 'readonly', 'local'].includes(r.value.data) ? r.value : FRONT_ONLY
    },
    ask: (exhibitId, lang, question) => call('ask', { exhibitId, lang, question }),
    challenge: (exhibitId, lang) => call('challenge', { exhibitId, lang }),
    atelier: (parts, lang, word) => call('atelier', { parts, lang, word }),
    letter: (lang, kept, parts) => call('letter', { lang, kept, parts }),
    keep: (exhibitId) => call('keep', { exhibitId }),
    sign: (parts, lang) => call('room/sign', { parts, lang }),
    publish: (signed) => call('room/publish', signed),
    report: (id) => call('room/report', { id }),
  }
}
