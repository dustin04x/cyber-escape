import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../i18n/I18n'
import { EXHIBIT_BY_ID } from '../content/exhibits'
import { splitPlaque } from '../content/plaque'
import type { ExhibitId } from '../content/types'
import { currentGap, gapCount, isComplete, type Action, type MuseumState } from '../museum'
import { Badge } from './Badge'
import { Emblem } from './Emblem'
import { Lune } from './Lune'
import { useSound } from '../sound/SoundProvider'

interface Props {
  id: ExhibitId
  state: MuseumState
  dispatch: (action: Action) => void
  onClose: () => void
  /** Machine for this exhibit, shown once the gaps are filled. */
  machine?: ReactNode
  /** Opens with the hidden side showing. */
  startFlipped?: boolean
  footer?: ReactNode
  /** Shown under the hidden side. */
  challenge?: ReactNode
  /** Ask Lune and, in the last exhibit, the visitors' room. */
  extra?: ReactNode
}

export function ExhibitDialog({ id, state, dispatch, onClose, machine, startFlipped = false, footer, challenge, extra }: Props) {
  const { lang, t } = useI18n()
  const { play, caption } = useSound()
  const e = EXHIBIT_BY_ID[id]
  const text = e[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const [flipped, setFlipped] = useState(startFlipped)
  const [last, setLast] = useState<{ gap: number; option: number } | null>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLDivElement>(null)
  const askedFocus = useRef(false)

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])

  const gap = currentGap(state, id)
  const complete = isComplete(state, id)
  const isKept = state.kept.includes(id)

  // After an answer, focus goes to the next options or to Keep.
  useEffect(() => {
    if (!askedFocus.current) return
    askedFocus.current = false
    if (complete) keepRef.current?.focus()
    else optionsRef.current?.querySelector('button')?.focus()
  }, [gap, complete])

  const pick = (option: number) => {
    setLast({ gap, option })
    play(e.correct[gap] === option ? 'chime' : 'low')
    askedFocus.current = true
    dispatch({ type: 'pick', id, option })
  }

  const parts = splitPlaque(text.plaque)

  // The message is derived, so it follows the language when the visitor switches.
  const lastRight = last ? e.correct[last.gap] === last.option : false
  const message = last
    ? lastRight
      ? t('gapRight')
      : t('gapWrong', {
          said: text.options[last.gap]?.[last.option] ?? '',
          truth: text.options[last.gap]?.[e.correct[last.gap] ?? 0] ?? '',
        })
    : ''
  const wrong = last !== null && !lastRight

  return (
    <dialog ref={dialog} className={e.kind === 'fiction' ? 'exhibit fic' : 'exhibit'} aria-labelledby="exhibit-title" onClose={onClose}>
      <div className={flipped ? 'card flipped' : 'card'}>
        <div className="hero" data-year={e.year} aria-hidden="true">
          <div className="halo" />
          <Emblem id={id} />
          {isKept ? (
            <div className="sparks">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ rotate: `${i * 20}deg` }} />
              ))}
            </div>
          ) : null}
        </div>
        <Badge kind={e.kind} />
        <h3 id="exhibit-title">
          {e.year} · {text.title}
        </h3>
        <p className="plaque">
          {parts.map((p, i) => {
            if (p.kind === 'text') return <span key={i}>{p.text}</span>
            const answered = p.gap < gap
            if (answered) {
              const word = text.options[p.gap]?.[e.correct[p.gap] ?? 0]
              return (
                <span key={i} className="gap done">
                  {word}
                </span>
              )
            }
            return (
              <span key={i} className="gap">
                <span aria-hidden="true">▒▒▒▒</span>
                <span className="sr-only">[{t('gapMissing', { n: p.gap + 1 })}]</span>
              </span>
            )
          })}
        </p>

        {!complete ? (
          <div className="say">
            <Lune size={52} />
            <div>
              <p>{t('gapPrompt')}</p>
              <div className="opts" role="group" aria-label={t('gapPrompt')} ref={optionsRef}>
                {text.options[gap]?.map((word, i) => (
                  <button key={`${gap}-${i}`} type="button" onClick={() => pick(i)}>
                    {word}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <p className={wrong ? 'fake' : ''} role="status">
          {complete && message ? `${message} ${t('recalled')}` : message}
        </p>

        {complete && e.sources.length > 0 ? (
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

        {complete ? machine : null}

        {flipped ? (
          <div className="back" role="region" aria-label={t('hiddenSideTitle')}>
            <strong>{t('hiddenSideTitle')}</strong>
            <br />
            {text.hidden}
            {challenge}
          </div>
        ) : null}

        <div className="row">
          <button type="button" className="btn alt" aria-expanded={flipped} onClick={() => setFlipped(!flipped)}>
            {flipped ? t('flipBack') : t('flip')}
          </button>
          <button
            type="button"
            className="btn"
            ref={keepRef}
            disabled={!complete || isKept}
            aria-describedby={complete ? undefined : 'keep-hint'}
            onClick={() => {
              dispatch({ type: 'keep', id })
              play('chime')
            }}
          >
            {isKept ? t('kept') : t('keep')}
          </button>
          {footer}
        </div>
        {!complete ? (
          <p id="keep-hint" className="src">
            {t('keepHint')} ({gap}/{gapCount(id)})
          </p>
        ) : null}
        <div className="row">
          <button type="button" className="btn alt" onClick={() => dialog.current?.close()}>
            {t('close')}
          </button>
        </div>
        {extra}
        <p className="cap cap-dialog" role="status" aria-label={t('captionsLabel')}>
          {caption}
        </p>
      </div>
    </dialog>
  )
}
