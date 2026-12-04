// The 2046 the visitor built, and the collection that is the museum.
import { useState, type Ref } from 'react'
import type { Lang } from '../i18n/dict'
import { FrontPage } from './Ai'
import { Artwork } from './Artwork'
import { YEAR_END, type Content } from './content'
import { counts, gaugeValues, headline, type Choices, type Gauges } from './state'
import { fill, type Strings } from './strings'
import { Fiction, GaugeStrip, Icon, cardName, chipState } from './ui'

/** Green land follows planet, lit windows health, open gates freedom, linked houses sharing. */
export function Planet({ values }: { values: Gauges }) {
  const land = 0.35 + values.planet / 100
  const lit = Math.round(values.health / 20)
  const open = values.freedom >= 50
  const links = Math.round(values.sharing / 25)
  const houses = [34, 82, 130, 178, 226]
  const top = [82, 68, 62, 68, 82]
  return (
    <svg className="planet" viewBox="0 40 280 170" aria-hidden="true" data-lit={lit} data-gates={open ? 'open' : 'closed'} data-links={links}>
      <ellipse className="sea" cx="140" cy="150" rx="132" ry="56" />
      <ellipse className="land" cx="72" cy="153" rx={42 * land} ry={14 * land} />
      <ellipse className="land" cx="188" cy="168" rx={52 * land} ry={17 * land} />
      <ellipse className="land" cx="140" cy="135" rx={30 * land} ry={9 * land} />
      {houses.slice(0, links).map((x, i) => (
        <path key={x} className="link" d={`M${x + 10} ${top[i]! + 18}L${houses[i + 1]! + 10} ${top[i + 1]! + 18}`} />
      ))}
      {houses.map((x, i) => (
        <g key={x} transform={`translate(${x} ${top[i]})`}>
          <path className="house" d="M0 12L10 0L20 12V34H0Z" />
          <rect className={i < lit ? 'window lit' : 'window'} x="5" y="15" width="10" height="9" />
        </g>
      ))}
      {[112, 156].map((x) => (
        <g key={x} transform={`translate(${x} 100)`}>
          <path className="post" d="M0 0V22M16 0V22" />
          <path className="gate" d={open ? 'M0 4L-9 0M16 4L25 0M0 18L-9 14M16 18L25 14' : 'M0 5H16M0 11H16M0 17H16'} />
        </g>
      ))}
    </svg>
  )
}

export function Ending(props: { content: Content; lang: Lang; s: Strings; choices: Choices; visit: number; headingRef: Ref<HTMLHeadingElement>; onReplay: () => void }) {
  const { content, lang, s, choices, headingRef, onReplay } = props
  const [confirming, setConfirming] = useState(false)
  const tally = counts(content, choices)
  const values = gaugeValues(content, choices, props.visit)
  const result = headline(values, content.innovations.length - tally.left)
  const title =
    result.kind === 'none'
      ? s.none
      : result.kind === 'good'
        ? s.endGood
        : result.kind === 'open'
          ? s.endOpen
          : fill(s.endFragile, { gauge: content.gauges.find((g) => g.id === result.gauge)![lang].toLocaleLowerCase(lang) })

  if (result.kind === 'none')
    return (
      <main>
        <div className="start">
          <p className="year">{YEAR_END}</p>
          <h1 tabIndex={-1} ref={headingRef}>
            {title}
          </h1>
          <a className="button chunky help" href={`#/year/${content.innovations[0]!.year}`}>
            {s.toCards}
          </a>
        </div>
      </main>
    )

  return (
    <main>
      <div className="scroll ending">
        <Fiction s={s} />
        <p className="year">{YEAR_END}</p>
        <h1 tabIndex={-1} ref={headingRef}>
          {title}
        </h1>
        <Planet values={values} />
        <GaugeStrip content={content} lang={lang} s={s} values={values} />
        <ul className="counts">
          {(['helped', 'harmed', 'repaired', 'left'] as const).map((key) => (
            <li key={key}>
              <b>{tally[key]}</b> {s[key]}
            </li>
          ))}
        </ul>
        <FrontPage content={content} lang={lang} choices={choices} />
        <h2>{s.collection}</h2>
        {content.innovations.some((c) => c.kind === 'imagined') ? <p className="legend">{s.stripes}</p> : null}
        <ul className="tiles">
          {content.innovations.map((c) => {
            const choice = choices[c.id]
            return (
              <li key={c.id}>
                <a
                  href={`#/year/${c.year}`}
                  className={`tile ${chipState(choice)} ${c.kind} colour-${c.colour}`}
                  aria-label={cardName(s, lang, c, choice)}
                >
                  <Artwork art={c.artwork} />
                  <span>{c.year}</span>
                  <span className="mark">{choice ? <Icon name={choice.side} /> : '?'}</span>
                </a>
              </li>
            )
          })}
        </ul>
        <p className="panel closing">{s.endLine}</p>
      </div>
      <div className="choices">
        {confirming ? (
          <button type="button" className="chunky harm" onClick={onReplay}>
            {s.confirm}
          </button>
        ) : (
          <button type="button" className="chunky" onClick={() => setConfirming(true)}>
            {s.replay}
          </button>
        )}
      </div>
    </main>
  )
}
