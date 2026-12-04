// Server only. The key never reaches the browser; visitor text is never logged or stored.
const URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'

const str = { type: 'string' }
const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties) })
const array = (items: unknown) => ({ type: 'array', items })

const sideSchema = object({
  moments: array(str),
  prediction: str,
  effects: object({ health: { type: 'integer' }, planet: { type: 'integer' }, freedom: { type: 'integer' }, sharing: { type: 'integer' } }),
})
export const FORGE_SCHEMA = object({ refused: { type: 'boolean' }, emoji: str, title: str, pitch: str, dilemma: str, helpful: sideSchema, harmful: sideSchema })
export const JOURNAL_SCHEMA = object({ headline: str, subhead: str, articles: array(object({ title: str, body: str })), quote: str })

export const model = () => process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'

// The free tier is often busy: one more try, on a second model.
export async function ask(system: string, input: string, schema: unknown): Promise<unknown> {
  try {
    return await once(model(), system, input, schema)
  } catch (e) {
    if (e instanceof Error && e.message === 'no key') throw e
    return once('gemini-3.1-flash-lite', system, input, schema)
  }
}

async function once(name: string, system: string, input: string, schema: unknown): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('no key')
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json', 'Api-Revision': '2026-05-20' },
    body: JSON.stringify({ model: name, store: false, system_instruction: system, input, response_format: { type: 'text', mime_type: 'application/json', schema } }),
    signal: AbortSignal.timeout(25_000),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`gemini ${res.status}`)
  const data = (await res.json()) as { steps?: { type: string; content?: { type: string; text?: string }[] }[] }
  const text = data.steps?.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).map((c) => c.text ?? '').join('')
  if (!text) throw new Error('empty answer')
  return JSON.parse(text)
}
