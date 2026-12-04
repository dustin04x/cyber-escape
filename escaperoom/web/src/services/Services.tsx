import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Invention } from '../code'
import { createApi, FRONT_ONLY, type Api, type Signed, type Status } from './api'
import { createShared, type SharedMemory } from './shared'

export interface Published {
  parts: Invention
  signed: Signed
}

interface Services {
  status: Status
  aiOn: boolean
  setAiOn: (on: boolean) => void
  memoryOn: boolean
  setMemoryOn: (on: boolean) => void
  api: Api
  shared: SharedMemory
  counts: Readonly<Record<string, number>> | null
  /** Counts a Keep, only with the switch on, once per exhibit per browser. */
  countKeep: (id: string) => void
  /** The last signed dispute result, so it can be shown in the visitors' room. */
  signed: Published | null
  setSigned: (p: Published | null) => void
}

const apiConfigured = process.env.NEXT_PUBLIC_HAS_API === '1'
const defaultApi = createApi(apiConfigured)
const defaultShared = createShared(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

const nothing = () => {}
const Context = createContext<Services>({
  status: FRONT_ONLY,
  aiOn: false,
  setAiOn: nothing,
  memoryOn: false,
  setMemoryOn: nothing,
  api: createApi(false),
  shared: createShared(undefined, undefined),
  counts: null,
  countKeep: nothing,
  signed: null,
  setSigned: nothing,
})

const countedKey = (id: string) => `musee-counted-${id}`

export function ServicesProvider({ api = defaultApi, shared = defaultShared, children }: { api?: Api; shared?: SharedMemory; children: ReactNode }) {
  const [status, setStatus] = useState<Status>(FRONT_ONLY)
  const [aiOn, setAiOn] = useState(false)
  const [memoryOn, setMemoryOn] = useState(false)
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [signed, setSigned] = useState<Published | null>(null)

  useEffect(() => {
    let live = true
    void api.status().then((s) => live && setStatus(s))
    void shared.counts().then((c) => live && setCounts(c))
    return () => {
      live = false
    }
  }, [api, shared])

  const countKeep = useCallback(
    (id: string) => {
      if (!memoryOn || status.data !== 'live') return
      // A courtesy flag only: it is not an identifier and is never sent.
      try {
        if (localStorage.getItem(countedKey(id))) return
        localStorage.setItem(countedKey(id), '1')
      } catch {
        // Private mode: count anyway.
      }
      void api.keep(id).then((r) => {
        if (r.ok) setCounts((c) => (c ? { ...c, [id]: r.value.count } : c))
      })
    },
    [api, memoryOn, status.data],
  )

  const value = useMemo(
    () => ({
      status,
      // A switch only counts while its service is up.
      aiOn: aiOn && status.ai === 'live',
      setAiOn,
      memoryOn: memoryOn && status.data === 'live',
      setMemoryOn,
      api,
      shared,
      counts,
      countKeep,
      signed,
      setSigned,
    }),
    [status, aiOn, memoryOn, api, shared, counts, countKeep, signed],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export const useServices = () => useContext(Context)
