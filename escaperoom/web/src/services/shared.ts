// Public reads of the shared memory with the publishable key. Row Level Security is the
// boundary: this key can only read. Null means "not available", and the museum stays local.
import type { Lang } from '../content/types'

export interface RoomItem {
  id: string
  name: string
  plaque: string
  limit: string
  origin: 'seed' | 'assembly' | 'agents'
}

export interface SharedMemory {
  counts(): Promise<Record<string, number> | null>
  room(lang: Lang): Promise<RoomItem[] | null>
}

export function createShared(url: string | undefined, key: string | undefined, fetcher: typeof fetch = (...a) => fetch(...a)): SharedMemory {
  async function rows(query: string): Promise<Record<string, unknown>[] | null> {
    if (!url || !key) return null
    try {
      const response = await fetcher(`${url.replace(/\/+$/, '')}/rest/v1/${query}`, {
        headers: { apikey: key },
        signal: AbortSignal.timeout(5000),
      })
      const json: unknown = await response.json()
      return response.ok && Array.isArray(json) ? json : null
    } catch {
      return null
    }
  }
  return {
    async counts() {
      const r = await rows('exhibit_stats?select=exhibit_id,kept_count')
      return r && Object.fromEntries(r.map((x) => [String(x.exhibit_id), Number(x.kept_count) || 0]))
    },
    async room(lang) {
      const r = await rows(`gallery_items?select=id,name,plaque,limit_text,origin&lang=eq.${lang}&order=created_at.desc&limit=30`)
      return (
        r &&
        r.map((x) => ({
          id: String(x.id),
          name: String(x.name),
          plaque: String(x.plaque),
          limit: String(x.limit_text),
          origin: x.origin === 'seed' || x.origin === 'agents' ? x.origin : 'assembly',
        }))
      )
    },
  }
}
