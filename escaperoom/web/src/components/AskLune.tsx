import { useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { useServices } from '../services/Services'
import { EXHIBIT_BY_ID } from '../content/exhibits'
import { CARD_EXTRAS } from '../content/cards'
import type { ExhibitId } from '../content/types'
import type { Line } from '../services/api'
import { LineView } from './LineView'

// Two canned questions that always work, and a free question when the AI switch is on.
export function AskLune({ id }: { id: ExhibitId }) {
  const { lang, t } = useI18n()
  const { api, aiOn } = useServices()
  const [question, setQuestion] = useState('')
  const [line, setLine] = useState<Line | null>(null)
  const [busy, setBusy] = useState(false)
  const e = EXHIBIT_BY_ID[id]

  const canned = (field: 'why' | 'who') =>
    setLine({
      text: CARD_EXTRAS[id][lang][field],
      source: 'prewritten',
      mark: e.kind === 'real' ? 'clear' : 'imagined',
      sourceLabel: e.sources[0]?.label,
    })

  const ask = async () => {
    setBusy(true)
    const r = await api.ask(id, lang, question)
    setBusy(false)
    setLine(r.ok ? r.value : { text: CARD_EXTRAS[id][lang].why, source: 'prewritten', mark: e.kind === 'real' ? 'clear' : 'imagined', sourceLabel: e.sources[0]?.label, reason: 'resting' })
  }

  return (
    <section className="ask" aria-label={t('askTitle')}>
      <strong>{t('askTitle')}</strong>
      <div className="row">
        <button type="button" className="btn alt" onClick={() => canned('why')}>
          {t('askWhy')}
        </button>
        <button type="button" className="btn alt" onClick={() => canned('who')}>
          {t('askWho')}
        </button>
      </div>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault()
          if (aiOn && question.trim() && !busy) void ask()
        }}
      >
        <label htmlFor="ask-box">{t('askBox')}</label>
        <input id="ask-box" value={question} maxLength={160} disabled={!aiOn} placeholder={aiOn ? '' : t('askLocked')} onChange={(ev) => setQuestion(ev.target.value)} />
        <button type="submit" className="btn" disabled={!aiOn || busy || !question.trim()}>
          {t('askSend')}
        </button>
      </form>
      {aiOn ? null : <p className="src">{t('askLocked')}</p>}
      <div role="status">{busy ? <p>{t('waiting')}</p> : line ? <LineView line={line} who="Lune" /> : null}</div>
    </section>
  )
}

/** "Défier l'Ombre": offered on the hidden side when the AI switch is on. */
export function Challenge({ id }: { id: ExhibitId }) {
  const { lang, t } = useI18n()
  const { api, aiOn } = useServices()
  const [line, setLine] = useState<Line | null>(null)
  const [busy, setBusy] = useState(false)
  if (!aiOn) return null
  const challenge = async () => {
    setBusy(true)
    const r = await api.challenge(id, lang)
    setBusy(false)
    setLine(r.ok ? r.value : { text: CARD_EXTRAS[id][lang].question, source: 'prewritten', mark: 'imagined', reason: 'resting' })
  }
  return (
    <div>
      <button type="button" className="btn alt" disabled={busy} onClick={challenge}>
        {t('challenge')}
      </button>
      <div role="status">{busy ? <p>{t('waiting')}</p> : line ? <LineView line={line} who={t('ombreSays')} /> : null}</div>
    </div>
  )
}
