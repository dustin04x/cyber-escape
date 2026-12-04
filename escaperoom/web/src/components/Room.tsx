import { useEffect, useState } from 'react'
import type { Invention } from '../code'
import { useI18n } from '../i18n/I18n'
import { useServices } from '../services/Services'
import type { RoomItem } from '../services/shared'
import { SEED_INVENTIONS, seedId } from '../content/seed'
import type { Lang } from '../content/types'
import type { Key } from '../i18n/dict'
import { inventionName } from '../machines/atelier'
import { Badge } from './Badge'

export const seedItems = (lang: Lang): RoomItem[] =>
  SEED_INVENTIONS.map((s) => ({ id: seedId(s.n, lang), ...s[lang], origin: 'seed' }))

const ORIGIN: Record<RoomItem['origin'], Key> = { seed: 'originSeed', assembly: 'originAssembly', agents: 'originAgents' }

// The visitors' room. Only text signed by the server can be published.
export function Room({ invention }: { invention: Invention | null }) {
  const { lang, t } = useI18n()
  const { api, shared, status, memoryOn, signed } = useServices()
  const [live, setLive] = useState<RoomItem[] | null>(null)
  const [message, setMessage] = useState<Key | null>(null)
  const [reported, setReported] = useState<ReadonlySet<string>>(new Set())
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    void shared.room(lang).then((items) => current && setLive(items))
    return () => {
      current = false
    }
  }, [shared, lang, version])

  const publish = async () => {
    if (!invention) return
    // The dispute result when it matches what is in the notebook, otherwise the plain assembly.
    const fromDispute = signed && signed.parts.join() === invention.join() ? signed.signed : null
    let payload = fromDispute
    if (!payload) {
      const r = await api.sign(invention, lang)
      if (!r.ok) return setMessage('roomReadOnly')
      payload = r.value.signed
    }
    const r = await api.publish(payload)
    setMessage(r.ok ? 'published' : r.error === 'gallery_full' ? 'roomFull' : r.error === 'rate_limited' ? 'rateLimited' : 'roomReadOnly')
    if (r.ok) setVersion((v) => v + 1)
  }

  const report = async (id: string) => {
    const r = await api.report(id)
    if (r.ok) setReported((s) => new Set(s).add(id))
    else setMessage('rateLimited')
  }

  const items = live ?? seedItems(lang)
  const reason: Key | null = !invention ? 'needInvention' : status.data !== 'live' ? 'roomReadOnly' : !memoryOn ? 'needSwitch' : null

  return (
    <section className="room" aria-label={t('roomTitle')}>
      <strong>{t('roomTitle')}</strong>
      <p className="src">
        {t('roomIntro')} {t('roomPrivacy')}
      </p>
      <button type="button" className="btn" disabled={reason !== null} onClick={publish}>
        {t('publish')}
      </button>
      {reason ? <p className="src">{t(reason)}</p> : null}
      <p role="status">{message ? t(message) : ''}</p>
      {invention ? (
        <p>
          {t('yourInvention')} {inventionName(lang, invention)} <Badge kind="fiction" />
        </p>
      ) : null}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.name}</strong> <Badge kind="fiction" short />
            <br />
            {item.plaque} <em>{item.limit}</em>
            <p className="src">{t(ORIGIN[item.origin])}</p>
            {live && item.origin !== 'seed' ? (
              <button type="button" className="btn alt" disabled={reported.has(item.id)} onClick={() => report(item.id)}>
                {reported.has(item.id) ? t('reported') : t('report')}
                <span className="sr-only"> : {item.name}</span>
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
