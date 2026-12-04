import type { Ref } from 'react'
import type { Lang } from '../i18n/dict'
import { Picture } from './Picture'
import type { Card } from './content'
import type { ChoiceSide } from './state'
import type { Strings } from './strings'
import { useDrag } from './useDrag'

export function Sources({ card, s }: { card: Card; s: Strings }) {
  if (card.sources.length === 0) return null
  return (
    <details className="sources">
      <summary>{s.sources}</summary>
      <ul>
        {card.sources.map((src) => (
          <li key={src.label}>
            {src.url ? (
              <a href={src.url} target="_blank" rel="noreferrer">
                {src.label}
              </a>
            ) : (
              src.label
            )}
            {src.status === 'a-verifier' ? <em> ({s.unverified})</em> : null}
          </li>
        ))}
      </ul>
    </details>
  )
}

export function PlayCard(props: {
  card: Card
  lang: Lang
  s: Strings
  easy: boolean
  calm: boolean
  headingRef: Ref<HTMLHeadingElement>
  onLean: (side: ChoiceSide | null) => void
  onChoose: (side: ChoiceSide) => void
}) {
  const { card, lang, s, easy, calm, headingRef, onLean, onChoose } = props
  const drag = useDrag({ calm: calm || easy, onLean, onCommit: onChoose })
  const text = card[lang]
  return (
    <article className={`play card-face colour-${card.colour}`} data-card={card.id} {...drag}>
      <span className="stamp help" aria-hidden="true">
        {s.help}
      </span>
      <span className="stamp harm" aria-hidden="true">
        {s.harm}
      </span>
      <Picture card={card} lang={lang} s={s} />
      <div className="headline">
        <p className="year">{card.year}</p>
        <h1 tabIndex={-1} ref={headingRef}>
          {text.title}
        </h1>
      </div>
      {card.kind === 'imagined' ? <p className="ribbon">{s.fiction}</p> : null}
      <h2 className="small">{card.kind === 'imagined' ? s.weImagine : s.happened}</h2>
      <p>{easy ? (text.easy ?? text.happened) : text.happened}</p>
      <p className="dilemma">{text.dilemma}</p>
      <p className="hint">{s.dragHint}</p>
      <Sources card={card} s={s} />
    </article>
  )
}
