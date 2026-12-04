import { useState } from 'react'
import type { Invention } from '../code'
import { useI18n } from '../i18n/I18n'
import { useServices } from '../services/Services'
import type { Dispute } from '../services/api'
import { LineView } from './LineView'
import { Badge } from './Badge'
import { EXHIBIT_BY_ID } from '../content/exhibits'
import type { ExhibitId } from '../content/types'

// The Atelier dispute: Bricole, the Ombre, Bricole again, checked by the Keeper (server code).
export function Troupe({ parts, onBuild }: { parts: Invention; onBuild: (i: Invention) => void }) {
  const { lang, t } = useI18n()
  const { api, aiOn, setSigned } = useServices()
  const [word, setWord] = useState('')
  const [dispute, setDispute] = useState<Dispute | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')

  const run = async () => {
    setState('busy')
    setDispute(null)
    onBuild(parts)
    const r = await api.atelier(parts, lang, word)
    if (!r.ok) return setState('failed')
    setDispute(r.value)
    setSigned(r.value.signed ? { parts, signed: r.value.signed } : null)
    setState('idle')
  }

  return (
    <div className="troupe">
      <label htmlFor="at-word">{t('atelierWord')}</label>{' '}
      <input id="at-word" value={word} maxLength={24} disabled={!aiOn} onChange={(e) => setWord(e.target.value)} />{' '}
      <button type="button" className="btn alt" disabled={!aiOn || state === 'busy'} onClick={run}>
        {t('dispute')}
      </button>
      {aiOn ? null : <p className="src">{t('disputeLocked')}</p>}
      <div aria-live="polite">
        {state === 'busy' ? <p>{t('waiting')}</p> : null}
        {state === 'failed' ? <p>{t('resting')}</p> : null}
        {dispute ? (
          <>
            <ol className="turns">
              {dispute.turns.map((turn, i) => (
                <li key={i} style={{ animationDelay: `${i * 0.7}s` }}>
                  <LineView line={turn} who={turn.who === 'ombre' ? t('ombreSays') : 'Bricole :'} />
                </li>
              ))}
            </ol>
            <div className="back">
              <strong>{dispute.plaque.name}</strong> <Badge kind="fiction" />
              <p>{dispute.plaque.plaque}</p>
              <p>
                {t('hiddenSideTitle')} : {dispute.plaque.limit}
              </p>
              <p className="src">{t('keeper', { title: EXHIBIT_BY_ID[dispute.plaque.inspirationId as ExhibitId]?.[lang].title ?? '' })}</p>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
