import { useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { EXHIBITS, EXHIBIT_BY_ID } from '../content/exhibits'
import { encode } from '../code'
import type { MuseumState } from '../museum'
import { formatClock } from '../useStopwatch'
import { inventionCaption, inventionName } from '../machines/atelier'
import { Badge } from './Badge'
import { InventionPlaque } from './InventionPlaque'
import { Letter } from './Letter'

interface Props {
  state: MuseumState
  seconds: number
  replayed: boolean
}

export function Notebook({ state, seconds, replayed }: Props) {
  const { lang, t } = useI18n()
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null)
  const kept = EXHIBITS.filter((e) => state.kept.includes(e.id))
  const code = encode({ kept: state.kept, invention: state.invention })

  const copy = async () => {
    const link = `${location.origin}${location.pathname}${location.search}#s=${code}`
    try {
      await navigator.clipboard.writeText(link)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section id="carnet" className="carnet" aria-labelledby="carnet-title">
      <h2 id="carnet-title" tabIndex={-1}>
        {t('notebookTitle')}
      </h2>
      <div className="sheet">
        {replayed ? <p className="src">{t('replayed')}</p> : null}
        {kept.length === 0 ? (
          <p>{t('notebookEmpty')}</p>
        ) : (
          <>
            <p>{t('notebookKept', { n: kept.length, total: EXHIBITS.length })}</p>
            <ul>
              {kept.map((e) => (
                <li key={e.id}>
                  {e.year} · {e[lang].title} <Badge kind={e.kind} />
                </li>
              ))}
            </ul>
          </>
        )}
        {state.invention ? (
          <>
            <h3>{t('inventionTitle')}</h3>
            <figure className="invention">
              <InventionPlaque invention={state.invention} size={96} />
              <figcaption>
                <strong>{inventionName(lang, state.invention)}</strong> <Badge kind="fiction" />
                <br />
                {inventionCaption(lang, state.invention)}
              </figcaption>
            </figure>
          </>
        ) : null}
        <Letter kept={state.kept} invention={state.invention} />
        <h3>{t('falseMemoriesTitle')}</h3>
        {state.falseMemories.length === 0 ? (
          <p>{t('falseMemoriesNone')}</p>
        ) : (
          <ul>
            {state.falseMemories.map((f, i) => {
              const e = EXHIBIT_BY_ID[f.id]
              const opts = e[lang].options[f.gap]
              return (
                <li key={i}>
                  {t('falseMemoryLine', {
                    year: e.year,
                    title: e[lang].title,
                    said: opts?.[f.picked] ?? '',
                    truth: opts?.[e.correct[f.gap] ?? 0] ?? '',
                  })}
                </li>
              )
            })}
          </ul>
        )}
        <p>
          {t('timeLabel')} {formatClock(seconds)} · {t('codeLabel')} <code>{code}</code>
        </p>
        <p className="src">{t('privacy')}</p>
      </div>
      <div className="row noprint">
        <button type="button" className="btn alt" onClick={copy}>
          {t('copyLink')}
        </button>
        <button type="button" className="btn alt" onClick={() => window.print()}>
          {t('print')}
        </button>
      </div>
      <p role="status" className="src noprint">
        {status === 'copied' ? t('copied') : status === 'failed' ? t('copyFailed') : ''}
      </p>
    </section>
  )
}
