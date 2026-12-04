// Small parts shared by the screens.
import { useEffect, useRef } from 'react'
import { GAUGE_IDS, type Card, type Content, type Effects, type GaugeId } from './content'
import type { Lang } from '../i18n/dict'
import type { Choice, Choices, Gauges } from './state'
import type { Strings } from './strings'

export function Icon({ name }: { name: GaugeId | 'help' | 'harm' | 'gear' }) {
  const paths = {
    health: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
    planet: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18" />
      </>
    ),
    freedom: <path d="M3 14c5 1 7-2 9-6 2 4 4 7 9 6-2 5-6 6-9 3-3 3-7 2-9-3z" />,
    sharing: (
      <>
        <circle cx="8" cy="12" r="5.5" />
        <circle cx="16" cy="12" r="5.5" />
      </>
    ),
    help: <path d="M12 21v-9M12 12C12 6 8 4 3 4c0 6 4 8 9 8zM12 14c0-5 4-7 9-7 0 5-4 7-9 7z" />,
    harm: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M13 3l-3 7 4 3-3 8" />
      </>
    ),
    gear: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
        <circle cx="9" cy="7" r="2.5" />
        <circle cx="15" cy="12" r="2.5" />
        <circle cx="8" cy="17" r="2.5" />
      </>
    ),
  }
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

export function describeEffects(content: Content, lang: Lang, s: Strings, effects: Effects): string {
  const parts = content.gauges.flatMap((g) => {
    const v = effects[g.id] ?? 0
    return v === 0 ? [] : [`${g[lang]} ${v > 0 ? s.up : s.down}`]
  })
  return parts.length > 0 ? parts.join(', ') : s.noChange
}

export function GaugeStrip(props: { content: Content; lang: Lang; s: Strings; values: Gauges; ghost?: Gauges | null; deltas?: Gauges | null }) {
  const { content, lang, s, values, ghost, deltas } = props
  return (
    <ul className="gauges" aria-label={s.gauges}>
      {GAUGE_IDS.map((id) => {
        const name = content.gauges.find((g) => g.id === id)![lang]
        const value = values[id]
        const next = ghost?.[id]
        const delta = deltas?.[id] ?? 0
        return (
          <li key={id} className="gauge">
            <span className="gname">
              <Icon name={id} />
              {name}
            </span>
            <span className="bar" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
              {next !== undefined && next !== value ? <i className="ghost" style={{ width: `${next}%` }} /> : null}
              <i style={{ width: `${value}%` }} />
            </span>
            <span className="gvalue" aria-hidden="true">
              {next !== undefined && next !== value ? next : value}
              {delta !== 0 ? <b className={delta > 0 ? 'delta up' : 'delta down'}>{delta > 0 ? `+${delta}` : delta}</b> : null}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function chipState(choice: Choice | undefined): 'new' | 'helped' | 'harmed' | 'repaired' {
  if (!choice) return 'new'
  if (choice.side === 'help') return 'helped'
  return choice.repair ? 'repaired' : 'harmed'
}

export function chipLabel(s: Strings, choice: Choice | undefined): string {
  return { new: s.chipNew, helped: s.chipHelped, harmed: s.chipHarmed, repaired: s.chipRepaired }[chipState(choice)]
}

/** "2030, title, not played yet", plus "imagined" for fiction. */
export function cardName(s: Strings, lang: Lang, card: Card, choice: Choice | undefined): string {
  return [card.year, card[lang].title, card.kind === 'imagined' ? s.imaginedTag : null, chipLabel(s, choice)].filter(Boolean).join(', ')
}

export function Rail(props: { content: Content; lang: Lang; s: Strings; choices: Choices; current?: Card }) {
  const { content, lang, s, choices, current } = props
  const active = useRef<HTMLAnchorElement>(null)
  // Centre the current year when the card changes, not on every render, so scrolling by hand holds.
  useEffect(() => {
    active.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [current?.id])
  return (
    <nav className="rail" aria-label={s.years}>
      <ul>
        {content.innovations.map((c) => (
          <li key={c.id}>
            <a
              href={`#/year/${c.year}`}
              className={`chip ${chipState(choices[c.id])} ${c.kind}`}
              aria-current={current?.id === c.id ? 'page' : undefined}
              aria-label={cardName(s, lang, c, choices[c.id])}
              ref={current?.id === c.id ? active : undefined}
            >
              {c.year}
              {choices[c.id] ? <Icon name={choices[c.id]!.side} /> : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function Fiction({ s }: { s: Strings }) {
  return <p className="ribbon">{s.imagined}</p>
}
