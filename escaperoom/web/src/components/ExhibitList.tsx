import { useI18n } from '../i18n/I18n'
import { EXHIBITS } from '../content/exhibits'
import { splitPlaque } from '../content/plaque'
import type { ExhibitId } from '../content/types'
import { Badge } from './Badge'
import { Emblem } from './Emblem'

// The same twelve exhibits as the corridor, in order of year, as plain text.
// The full plaque is written out with the right words so it can be read without playing.
interface Props {
  onOpen: (id: ExhibitId) => void
  kept: ReadonlySet<ExhibitId>
  tourStops?: readonly ExhibitId[]
}

export function ExhibitList({ onOpen, kept, tourStops = [] }: Props) {
  const { lang, t } = useI18n()
  return (
    <section className="list" aria-labelledby="list-title">
      <h2 id="list-title" tabIndex={-1}>{t('listTitle')}</h2>
      <p className="note">{t('listHelp')}</p>
      <ol>
        {EXHIBITS.map((e) => {
          const text = e[lang]
          const plaque = splitPlaque(text.plaque)
            .map((p) => (p.kind === 'text' ? p.text : (text.options[p.gap]?.[e.correct[p.gap] ?? 0] ?? '')))
            .join('')
          return (
            <li key={e.id} data-id={e.id} className={e.kind === 'fiction' ? 'fic' : undefined}>
              <article aria-labelledby={`l-${e.id}`}>
                <Emblem id={e.id} />
                <h3 id={`l-${e.id}`}>
                  {e.year} · {text.title}
                </h3>
                <p>
                  <Badge kind={e.kind} />
                  {kept.has(e.id) ? <span className="badge kept"> {t('keptWord')}</span> : null}
                </p>
                {tourStops.includes(e.id) ? <p className="src">{t('tourListStep', { n: tourStops.indexOf(e.id) + 1, total: tourStops.length })}</p> : null}
                <p>{plaque}</p>
                <p>
                  <strong>{t('hiddenSideTitle')}.</strong> {text.hidden}
                </p>
                {e.sources.length > 0 ? (
                  <p className="src">
                    {t('sourcesLabel')} :{' '}
                    {e.sources.map((s, i) => (
                      <span key={s.url}>
                        {i > 0 ? ' ; ' : ''}
                        <a href={s.url} target="_blank" rel="noreferrer noopener">
                          {s.label}
                        </a>
                      </span>
                    ))}
                  </p>
                ) : null}
                <button type="button" className="btn alt" onClick={() => onOpen(e.id)}>
                  {t('openExhibit')}
                  <span className="sr-only"> : {text.title}</span>
                </button>
              </article>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
