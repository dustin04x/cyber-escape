import { useState, type Ref } from 'react'
import { Artwork } from './Artwork'
import { YEAR_END, type Content } from './content'
import type { Choices, Mode } from './state'
import { fill, type Strings } from './strings'
import type { Lang } from '../i18n/dict'
import { Icon, cardName, chipState } from './ui'

export function Start(props: { content: Content; lang: Lang; s: Strings; choices: Choices; headingRef: Ref<HTMLHeadingElement>; onStart: (mode: Mode) => void; onResume: () => void }) {
  const { content, lang, s, choices, headingRef, onStart, onResume } = props
  const saved = Object.keys(choices).length > 0
  // Starting again erases the saved game, so it takes a second press.
  const [confirming, setConfirming] = useState<Mode | null>(null)
  const button = (mode: Mode, label: string, className: string) => (
    <button
      type="button"
      className={`chunky ${className}`}
      onClick={() => (saved && confirming !== mode ? setConfirming(mode) : onStart(mode))}
    >
      {confirming === mode ? s.confirm : label}
    </button>
  )
  const first = content.innovations[0]!
  const last = content.innovations.findLast((c) => c.kind === 'real') ?? first
  return (
    <main>
      <div className="start">
        <div className="stack" aria-hidden="true">
          <div className={`colour-${first.colour}`}>
            <Artwork art={first.artwork} />
            <b>{first.year}</b>
          </div>
          <div className={`colour-${last.colour}`}>
            <Artwork art={last.artwork} />
            <b>{last.year}</b>
          </div>
          <div className="faces">
            <span className="face harm">
              <Icon name="harm" />
            </span>
            <span className="face help">
              <Icon name="help" />
            </span>
            <b>{YEAR_END}</b>
          </div>
        </div>
        <h1 tabIndex={-1} ref={headingRef}>
          {s.tagline}
        </h1>
        <p>{s.intro}</p>
        {saved ? (
          <button type="button" className="chunky help" onClick={onResume}>
            {s.resume}
          </button>
        ) : null}
        {button('all', fill(s.playAll, { n: content.innovations.length }), saved ? '' : 'help')}
        {content.shortVisit.length > 0 ? button('short', fill(s.playShort, { n: content.shortVisit.length }), '') : null}
        <details className="years">
          <summary className="button">{s.pickYear}</summary>
          {content.innovations.some((c) => c.kind === 'imagined') ? <p className="legend">{s.stripes}</p> : null}
          <ul>
            {content.innovations.map((c) => (
              <li key={c.id}>
                <a className={`chip ${chipState(choices[c.id])} ${c.kind}`} href={`#/year/${c.year}`} aria-label={cardName(s, lang, c, choices[c.id])}>
                  {c.year}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </main>
  )
}
