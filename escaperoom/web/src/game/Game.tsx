'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { prefersMoreContrast, watchMoreContrast } from '../design/prefs'
import { useI18n } from '../i18n/I18n'
import { SoundEngine } from '../sound/engine'
import { Confetti } from './Confetti'
import type { Content } from './content'
import { CONTENT } from './data'
import { Ending } from './Ending'
import { clearFlights, launch } from './flight'
import { PlayCard } from './PlayCard'
import { Bloom, Crack } from './Result'
import { Forge } from './Ai'
import { parseRoute, type Route } from './route'
import { Start } from './Start'
import { TopBar } from './TopBar'
import { EMPTY_GAME, aim, gaugeValues, nextCard, play, repair, sequence, unplay, type ChoiceSide, type Gauges, type Mode } from './state'
import { useDeltas } from './useDeltas'
import { STRINGS } from './strings'
import { useSavedGame } from './useSavedGame'
import { GaugeStrip, Icon, Rail, describeEffects } from './ui'

function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const read = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  return route
}

const prefersCalm = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const go = (hash: string) => {
  window.location.hash = hash
}

export function Game({ content = CONTENT }: { content?: Content }) {
  const { lang, setLang } = useI18n()
  const s = STRINGS[lang]
  const route = useRoute()
  const [game, setGame, kept] = useSavedGame(content)
  const [easy, setEasy] = useState(prefersMoreContrast)
  const [calm, setCalm] = useState(prefersCalm)
  useEffect(() => watchMoreContrast(() => setEasy(true)), [])
  // Off by default. Every sound repeats something already on screen.
  const [engine] = useState(() => new SoundEngine())
  const [sound, setSound] = useState(false)
  useEffect(() => () => engine.disable(), [engine])
  const toggleSound = () => {
    if (sound) {
      engine.disable()
      setSound(false)
      return
    }
    try {
      engine.enable()
      engine.play('on')
      setSound(true)
    } catch {
      setSaid(s.noSound)
    }
  }
  const [preview, setPreview] = useState<ChoiceSide | null>(null)
  const [said, setSaid] = useState('')

  const card = route.name === 'year' ? content.innovations.find((c) => c.year === route.year) : undefined
  const choice = card ? game.choices[card.id] : undefined
  const visit = sequence(content, game.mode).length
  const values = gaugeValues(content, game.choices, visit)
  const deltas = useDeltas(values)
  // The card chosen on this visit reveals its harm step by step.
  const [fresh, setFresh] = useState<string | null>(null)
  const ghost = useMemo<Gauges | null>(
    () => (card && preview && !choice ? gaugeValues(content, play(game, card.id, preview).choices, visit) : null),
    [content, card, preview, choice, game, visit],
  )

  // A departing card never follows the visitor to another year.
  const place = `${route.name}:${card?.id ?? ''}`
  useEffect(() => clearFlights, [place])

  // Moving to another screen moves the focus to its heading. The first render does not.
  const heading = useRef<HTMLHeadingElement>(null)
  const screen = `${route.name}:${card?.id ?? ''}:${choice?.side ?? ''}`
  const shown = useRef(screen)
  useEffect(() => {
    if (shown.current === screen) return
    shown.current = screen
    setPreview(null)
    heading.current?.focus({ preventScroll: true })
  }, [screen])

  const start = (mode: Mode) => {
    setGame({ mode, choices: {} })
    const first = sequence(content, mode)[0]!
    go(`#/year/${first.year}`)
  }
  const replay = () => {
    setGame(EMPTY_GAME)
    setFresh(null)
    go('#/')
  }
  const resume = () => {
    const open = nextCard(content, game)
    go(open ? `#/year/${open.year}` : '#/2046')
  }
  const choose = (side: ChoiceSide) => {
    if (!card) return
    const shownCard = document.querySelector<HTMLElement>('.play')
    if (shownCard) launch(shownCard, side, calm || easy)
    setGame(play(game, card.id, side))
    setFresh(card.id)
    engine.play(side === 'help' ? 'chime' : 'thud')
    const effects = side === 'help' ? card.effects.helpful : card.effects.harmful
    setSaid(`${side === 'help' ? s.helpedTitle : s.harmedTitle}. ${describeEffects(content, lang, s, effects)}.`)
  }
  const fix = (safeguard: string) => {
    if (!card) return
    setGame(repair(game, card.id, safeguard))
    engine.play('tick')
    const gauge = content.safeguards.find((g) => g.id === safeguard)!.gauge
    setSaid({ good: s.goodAim, elsewhere: s.elsewhere, missed: s.missed }[aim(card, gauge)])
  }
  const upcoming = nextCard(content, game, card?.id)
  const nextLabel = upcoming ? s.next : s.toEnd
  const next = () => {
    setFresh(null)
    go(upcoming ? `#/year/${upcoming.year}` : '#/2046')
  }
  const label = (side: ChoiceSide) =>
    `${side === 'help' ? s.help : s.harm}. ${describeEffects(content, lang, s, side === 'help' ? card!.effects.helpful : card!.effects.harmful)}.`
  const button = (side: ChoiceSide) => (
    <button
      type="button"
      className={`chunky ${side}`}
      data-side={side}
      aria-label={label(side)}
      onClick={() => choose(side)}
      onMouseEnter={() => setPreview(side)}
      onMouseLeave={() => setPreview(null)}
      onFocus={() => setPreview(side)}
      onBlur={() => setPreview(null)}
    >
      {side === 'harm' ? <Icon name="harm" /> : null}
      {side === 'help' ? s.help : s.harm}
      {side === 'help' ? <Icon name="help" /> : null}
    </button>
  )

  const options = [
    { label: s.easy, hint: s.easyHint, on: easy, toggle: () => setEasy(!easy) },
    { label: s.calm, hint: s.calmHint, on: calm, toggle: () => setCalm(!calm) },
    { label: s.sound, hint: s.soundHint, on: sound, toggle: toggleSound },
  ]

  // Arrows only move the focus to a side; they never commit.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const side = e.key === 'ArrowLeft' ? 'harm' : e.key === 'ArrowRight' ? 'help' : null
      if (!side || e.altKey || e.ctrlKey || e.metaKey) return
      const target = document.querySelector<HTMLButtonElement>(`button[data-side="${side}"]`)
      if (!target) return
      e.preventDefault()
      target.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div
      className={['game', card && 'with-gauges', choice?.side === 'help' && 'helped', choice?.side === 'harm' && 'harmed', easy && 'easy', calm && 'calm']
        .filter(Boolean)
        .join(' ')}
    >
      {card ? (
        <button type="button" className="skip" onClick={() => document.querySelector<HTMLButtonElement>('.choices button')?.focus()}>
          {s.skip}
        </button>
      ) : null}
      <TopBar s={s} lang={lang} setLang={setLang} options={options} atEnd={route.name === 'end'} atForge={route.name === 'forge'} />
      {content.placeholder ? <p className="provisional">{s.placeholder}</p> : null}
      {!kept ? <p className="note">{s.noSave}</p> : null}
      <p className="sr" role="status">
        {said}
      </p>

      {route.name === 'forge' ? (
        <Forge content={content} lang={lang} s={s} headingRef={heading} />
      ) : route.name === 'end' ? (
        <Ending content={content} lang={lang} s={s} choices={game.choices} visit={visit} headingRef={heading} onReplay={replay} />
      ) : !card ? (
        <Start content={content} lang={lang} s={s} choices={game.choices} headingRef={heading} onStart={start} onResume={resume} />
      ) : (
        <>
          <Rail content={content} lang={lang} s={s} choices={game.choices} current={card} />
          <GaugeStrip content={content} lang={lang} s={s} values={values} ghost={ghost} deltas={deltas} />
          <main>
            {!choice ? (
              <>
                <PlayCard key={card.id} card={card} lang={lang} s={s} easy={easy} calm={calm} headingRef={heading} onLean={setPreview} onChoose={choose} />
                <div className="choices">
                  {button('harm')}
                  {button('help')}
                </div>
              </>
            ) : choice.side === 'help' ? (
              <>
                {fresh === card.id && !calm && !easy ? <Confetti /> : null}
                <Bloom key={card.id} content={content} card={card} lang={lang} s={s} easy={easy} headingRef={heading} />
                <div className="choices">
                  <button type="button" className="chunky" onClick={() => choose('harm')}>
                    {s.other}
                  </button>
                  <button type="button" className="chunky help" onClick={next}>
                    {nextLabel}
                  </button>
                </div>
              </>
            ) : (
              <>
                <Crack
                  key={card.id}
                  content={content}
                  card={card}
                  lang={lang}
                  s={s}
                  easy={easy}
                  headingRef={heading}
                  choice={choice}
                  fresh={fresh === card.id}
                  onRepair={fix}
                />
                <div className="choices">
                  <button type="button" className="chunky" onClick={() => {
                    clearFlights()
                    setGame(unplay(game, card.id))
                  }}>
                    {s.change}
                  </button>
                  <button type="button" className="chunky" onClick={next}>
                    {nextLabel}
                  </button>
                </div>
              </>
            )}
          </main>
        </>
      )}
    </div>
  )
}
