import { useEffect, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react'
import { useI18n } from '../i18n/I18n'
import { EXHIBITS } from '../content/exhibits'
import {
  LAMP_Y,
  LANE_HEIGHT,
  LANE_TOP,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  isLit,
  layoutStops,
  xOfYear,
  yearOfX,
} from '../content/layout'
import type { ExhibitId } from '../content/types'
import { YEAR_MAX, YEAR_MIN } from '../design/era'
import { Badge } from './Badge'
import { Emblem } from './Emblem'
import { useServices } from '../services/Services'

interface Props {
  year: number
  onYear: (year: number) => void
  onOpen: (id: ExhibitId) => void
  kept: ReadonlySet<ExhibitId>
  focusId: ExhibitId | null
  onFocusStop: (id: ExhibitId | null) => void
  tourStops?: readonly ExhibitId[]
}

export function Corridor({ year, onYear, onOpen, kept, focusId, onFocusStop, tourStops = [] }: Props) {
  const { lang, t } = useI18n()
  const places = useMemo(() => layoutStops(EXHIBITS), [])
  const scroller = useRef<HTMLDivElement>(null)
  const lampX = xOfYear(year)
  const { counts } = useServices()
  // Relative to the most kept stop. What nobody keeps is drawn a little blurrier.
  const most = counts ? Math.max(0, ...Object.values(counts)) : 0

  // The slider can push the lamp out of view, so the stage follows it. Focus and
  // pointer moves never scroll the stage: a tap on a stop would lose its target, and
  // the browser already scrolls a focused stop into view.
  const followLamp = useRef(false)
  useEffect(() => {
    const el = scroller.current
    if (!followLamp.current) return
    followLamp.current = false
    if (!el || typeof el.scrollTo !== 'function') return
    const margin = 150
    const left = el.scrollLeft
    const right = left + el.clientWidth
    if (lampX < left + margin || lampX > right - margin) {
      el.scrollTo({ left: Math.max(0, lampX - el.clientWidth / 2) })
    }
  }, [lampX])

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    onYear(yearOfX(e.clientX - rect.left))
  }

  const shownYear = Math.round(year)
  const style = { '--lx': `${lampX}px`, '--ly': `${LAMP_Y}px`, width: STAGE_WIDTH, height: STAGE_HEIGHT } as CSSProperties

  return (
    <section className="corridor" aria-labelledby="corridor-title" data-year={shownYear}>
      <h2 id="corridor-title" className="sr-only">
        {t('corridorLabel')}
      </h2>
      <div className="yearbar">
        <label htmlFor="year">{t('walk')}</label>
        <input
          id="year"
          type="range"
          min={YEAR_MIN}
          max={YEAR_MAX}
          step={1}
          value={shownYear}
          onChange={(e) => {
            followLamp.current = true
            onYear(Number(e.target.value))
          }}
        />
        <output htmlFor="year" className="yout">
          {shownYear}
        </output>
      </div>
      <div className="stage-scroll" ref={scroller}>
        <div className="stage" style={style} onPointerMove={onPointerMove} role="group" aria-label={t('corridorLabel')}>
          <div className="horizon" aria-hidden="true" />
          <svg className="constellation" width={STAGE_WIDTH} height={STAGE_HEIGHT} aria-hidden="true">
            <polyline points={places.map((p) => `${p.x},${LANE_TOP + p.lane * LANE_HEIGHT + 40}`).join(' ')} />
          </svg>
          <div className="floor" />
          {Array.from({ length: 9 }, (_, i) => YEAR_MIN + i * 5).map((y) => (
            <span key={y} className="tick" style={{ left: xOfYear(y) }} data-y={y} aria-hidden="true" />
          ))}
          {EXHIBITS.map((e) => {
            const place = places.find((p) => p.id === e.id)!
            const lit = isLit(e.year, year) || focusId === e.id
            const isKept = kept.has(e.id)
            const cls = ['node', e.kind === 'fiction' ? 'fic' : '', lit ? 'lit' : '', isKept ? 'kept' : '', tourStops.includes(e.id) ? 'tour' : '', counts && most > 0 && (counts[e.id] ?? 0) < most / 2 ? 'faded' : '']
            return (
              <button
                key={e.id}
                type="button"
                className={cls.filter(Boolean).join(' ')}
                data-id={e.id}
                style={{ left: place.x, top: LANE_TOP + place.lane * LANE_HEIGHT }}
                onClick={() => onOpen(e.id)}
                onFocus={() => {
                  onFocusStop(e.id)
                  onYear(e.year)
                }}
                onBlur={() => onFocusStop(null)}
              >
                <span className="orb">
                  <Emblem id={e.id} />
                  <span className="when">{e.year}</span>
                </span>{' '}
                <small>{e[lang].title}</small>{' '}
                <Badge kind={e.kind} short />
                {counts ? (
                  <span className="kept-by">
                    {counts[e.id] === 1 ? t('keptByOne') : t('keptByMany', { n: counts[e.id] ?? 0 })}
                  </span>
                ) : null}
                {isKept ? (
                  <>
                    {' '}
                    <span className="badge kept">{t('keptWord')}</span>
                  </>
                ) : null}
              </button>
            )
          })}
          <div className="dark" aria-hidden="true" />
          <div className="lamp" aria-hidden="true" />
        </div>
      </div>
      <p className="legend">
        <span>
          <i className="dot" aria-hidden="true" />
          {t('legendReal')}
        </span>
        <span>
          <i className="dot f" aria-hidden="true" />
          {t('legendFiction')}
        </span>
      </p>
    </section>
  )
}
